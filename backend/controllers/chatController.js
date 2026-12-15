const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const User = require('../models/User');

const formatConversationForUser = (conv, currentUserId) => {
  const unreadCount = conv.unreadCount?.get?.(currentUserId.toString()) || 0;

  if (conv.isGroup) {
    return {
      _id: conv._id,
      isGroup: true,
      status: conv.status || 'active',
      requestedBy: conv.requestedBy || null,
      groupName: conv.groupName,
      groupAvatar: conv.groupAvatar,
      groupAdmin: conv.groupAdmin,
      participants: conv.participants,
      lastMessage: conv.lastMessage,
      unreadCount,
      updatedAt: conv.updatedAt,
    };
  }

  const otherUser = conv.participants?.find(
    (member) => member._id.toString() !== currentUserId.toString()
  );

  return {
    _id: conv._id,
    isGroup: false,
    status: conv.status || 'active',
    requestedBy: conv.requestedBy || null,
    otherUser,
    lastMessage: conv.lastMessage,
    unreadCount,
    updatedAt: conv.updatedAt,
  };
};

// @desc    Get or create one-to-one conversation
// @route   GET /api/chat/conversation/:userId
// @access  Private
exports.getOrCreateConversation = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user._id;

    if (userId === currentUserId.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot create conversation with yourself',
      });
    }

    // Check if one-to-one conversation exists
    let conversation = await Conversation.findOne({
      isGroup: false,
      participants: { $all: [currentUserId, userId] },
    })
      .populate('participants', 'username profilePicture isOnline lastSeen')
      .populate('lastMessage');

    if (!conversation) {
      // Create new conversation as a message request (pending) until receiver accepts
      conversation = await Conversation.create({
        participants: [currentUserId, userId],
        isGroup: false,
        unreadCount: new Map(),
        status: 'pending',
        requestedBy: currentUserId,
      });

      await conversation.populate('participants', 'username profilePicture isOnline lastSeen');
    }

    res.status(200).json({
      success: true,
      data: formatConversationForUser(conversation, currentUserId),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get all conversations for current user
// @route   GET /api/chat/conversations
// @access  Private
exports.getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: { $in: [req.user._id] },
    })
      .populate('participants', 'username profilePicture isOnline lastSeen')
      .populate('lastMessage')
      .sort({ updatedAt: -1 });

    // Format conversations to include the other user's info or group info
    const formattedConversations = conversations.map((conv) =>
      formatConversationForUser(conv, req.user._id)
    );

    res.status(200).json({
      success: true,
      data: formattedConversations,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get messages for a conversation
// @route   GET /api/chat/messages/:conversationId
// @access  Private
exports.getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    // Verify user is part of conversation
    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }

    const isMember = conversation.participants.some(
      (m) => m.toString() === req.user._id.toString()
    );
    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this conversation',
      });
    }

    // Get messages for this conversation
    const messages = await Message.find({
      conversationId,
    })
      .populate('senderId', 'username profilePicture')
      .populate('receiverId', 'username profilePicture')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Mark messages as delivered (REST read path)
    await Message.updateMany(
      {
        conversationId,
        senderId: { $ne: req.user._id },
        status: 'sent',
      },
      { status: 'delivered', delivered: true }
    );

    res.status(200).json({
      success: true,
      data: messages.reverse(), // Reverse to show oldest first
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: messages.length,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Send message
// @route   POST /api/chat/messages
// @access  Private
exports.sendMessage = async (req, res) => {
  try {
    const { receiverId, conversationId, text, encryptedText, isEncrypted, fileUrl, fileType } = req.body;
    const senderId = req.user._id;

    if (!conversationId && !receiverId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide either conversationId or receiverId',
      });
    }

    if (!text && !encryptedText && !fileUrl) {
      return res.status(400).json({
        success: false,
        message: 'Please provide receiverId and message text or a file',
      });
    }

    let conversation;

    if (conversationId) {
      // Existing conversation (can be group or direct)
      conversation = await Conversation.findById(conversationId);

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: 'Conversation not found',
        });
      }

      const isParticipant = conversation.participants.some(
        (p) => p.toString() === senderId.toString()
      );
      if (!isParticipant) {
        return res.status(403).json({
          success: false,
          message: 'You are not a member of this conversation',
        });
      }
    } else {
      // One-to-one conversation based on receiverId
      conversation = await Conversation.findOne({
        isGroup: false,
        participants: { $all: [senderId, receiverId] },
      });

      if (!conversation) {
        conversation = await Conversation.create({
          participants: [senderId, receiverId],
          isGroup: false,
          unreadCount: new Map(),
          status: 'pending',
          requestedBy: senderId,
        });
      }
    }

    // Enforce message requests
    if (!conversation.isGroup) {
      if (conversation.status === 'pending') {
        return res.status(403).json({
          success: false,
          message: 'Message request pending. The recipient must accept before you can chat.',
        });
      }
      if (conversation.status === 'blocked') {
        return res.status(403).json({
          success: false,
          message: 'This conversation is blocked.',
        });
      }
    }

    // Create message
    const message = await Message.create({
      senderId,
      receiverId: receiverId || null,
      conversationId: conversation._id,
      text: text || '',
      encryptedText: encryptedText || '',
      isEncrypted: isEncrypted || false,
      fileUrl: fileUrl || '',
      fileType: fileType || '',
      status: 'sent',
      delivered: false,
      seen: false,
    });

    // Update conversation
    conversation.lastMessage = message._id;
    conversation.updatedAt = new Date();

    // Increment unread count for all other participants
    conversation.participants.forEach((participantId) => {
      const idStr = participantId.toString();
      if (idStr !== senderId.toString()) {
        const currentUnread = conversation.unreadCount.get(idStr) || 0;
        conversation.unreadCount.set(idStr, currentUnread + 1);
      }
    });

    await conversation.save();

    // Populate message
    await message.populate('senderId', 'username profilePicture');
    await message.populate('receiverId', 'username profilePicture');
    await message.populate('conversationId');

    res.status(201).json({
      success: true,
      data: message,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Mark messages as seen
// @route   PUT /api/chat/messages/seen/:conversationId
// @access  Private
exports.markAsSeen = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user._id;

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }

    const isMember = conversation.participants.some(
      (m) => m.toString() === userId.toString()
    );
    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this conversation',
      });
    }

    // Mark messages as read for this user
    await Message.updateMany(
      {
        conversationId,
        senderId: { $ne: userId },
        status: { $ne: 'read' },
      },
      { status: 'read', seen: true, delivered: true }
    );

    // Reset unread count
    conversation.unreadCount.set(userId.toString(), 0);
    await conversation.save();

    res.status(200).json({
      success: true,
      message: 'Messages marked as seen',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Accept a message request (pending -> active)
// @route   PUT /api/chat/conversations/:conversationId/accept
// @access  Private
exports.acceptMessageRequest = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user._id;

    const conversation = await Conversation.findById(conversationId)
      .populate('participants', 'username profilePicture isOnline lastSeen')
      .populate('lastMessage');

    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    const isMember = conversation.participants.some((m) => m._id.toString() === userId.toString());
    if (!isMember) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    // Only the non-requester can accept
    if (!conversation.requestedBy || conversation.requestedBy.toString() === userId.toString()) {
      return res.status(400).json({ success: false, message: 'Invalid accept operation' });
    }

    conversation.status = 'active';
    await conversation.save();

    res.status(200).json({ success: true, data: formatConversationForUser(conversation, userId) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Decline a message request (pending -> blocked)
// @route   PUT /api/chat/conversations/:conversationId/decline
// @access  Private
exports.declineMessageRequest = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user._id;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    const isMember = conversation.participants.some((m) => m.toString() === userId.toString());
    if (!isMember) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (!conversation.requestedBy || conversation.requestedBy.toString() === userId.toString()) {
      return res.status(400).json({ success: false, message: 'Invalid decline operation' });
    }

    conversation.status = 'blocked';
    await conversation.save();

    res.status(200).json({ success: true, message: 'Message request declined' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Generate invite link for group
// @route   GET /api/chat/conversations/:conversationId/invite-link
// @access  Private
exports.generateInviteLink = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user._id;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.isGroup) {
      return res.status(404).json({ success: false, message: 'Group conversation not found' });
    }

    const isMember = conversation.participants.some((m) => m.toString() === userId.toString());
    if (!isMember) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    // In a real app we might generate a secure unique token, but here we just construct the URL
    const baseUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const inviteLink = `${baseUrl}/join/${conversation._id}`;

    res.status(200).json({ success: true, data: { inviteLink } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Upload a file attachment
// @route   POST /api/chat/upload
// @access  Private
exports.uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }
    
    // Return relative URL so frontend proxy can resolve it for all network users
    const fileUrl = `/uploads/${req.file.filename}`;
    
    let fileType = '';
    if (req.file.mimetype === 'application/pdf') {
      fileType = 'pdf';
    } else if (req.file.mimetype.startsWith('image/')) {
      fileType = 'image';
    }

    res.status(200).json({
      success: true,
      data: {
        fileUrl,
        fileType
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

