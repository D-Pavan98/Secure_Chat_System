const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');

let io;

const getCookieValue = (cookieHeader, name) => {
  if (!cookieHeader) return null;
  const cookies = cookieHeader.split(';').map((c) => c.trim());
  const match = cookies.find((c) => c.startsWith(`${name}=`));
  if (!match) return null;
  return decodeURIComponent(match.split('=').slice(1).join('='));
};

const initializeSocket = (socketIO) => {
  io = socketIO;

  io.use(async (socket, next) => {
    try {
      const authHeaderToken = socket.handshake.headers.authorization?.startsWith('Bearer ')
        ? socket.handshake.headers.authorization.split(' ')[1]
        : null;
      const cookieToken = getCookieValue(socket.handshake.headers.cookie, 'token');
      const token = socket.handshake.auth.token || authHeaderToken || cookieToken;
      
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user._id.toString();
      socket.username = user.username;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', async (socket) => {
    console.log(`User connected: ${socket.username} (${socket.userId})`);

    // Update user online status
    await User.findByIdAndUpdate(socket.userId, {
      isOnline: true,
      lastSeen: new Date(),
    });

    // Join user's personal room
    socket.join(socket.userId);

    // Emit online status to all users
    io.emit('userOnline', { userId: socket.userId });

    // Allow client to join/leave conversation rooms
    socket.on('joinConversation', async ({ conversationId }) => {
      try {
        if (!conversationId) return;

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) return;

        const isParticipant = conversation.participants.some(
          (p) => p.toString() === socket.userId
        );
        if (!isParticipant) return;

        socket.join(conversationId.toString());
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('leaveConversation', ({ conversationId }) => {
      if (!conversationId) return;
      socket.leave(conversationId.toString());
    });

    // Handle typing indicator (per conversation)
    socket.on('typing', async (data) => {
      const { conversationId, isTyping } = data;
      if (!conversationId) return;

      io.to(conversationId.toString()).emit('typing', {
        conversationId,
        senderId: socket.userId,
        username: socket.username,
        isTyping,
      });
    });

    // Handle new message
    socket.on('newMessage', async (data) => {
      try {
        const { conversationId, receiverId, text, encryptedText, isEncrypted, fileUrl, fileType } = data;

        let conversation;

        // Ensure sender joins conversation room


        if (conversationId) {
          conversation = await Conversation.findById(conversationId);

          if (!conversation) {
            throw new Error('Conversation not found');
          }

          const isParticipant = conversation.participants.some(
            (p) => p.toString() === socket.userId
          );
          if (!isParticipant) {
            throw new Error('Not a member of this conversation');
          }
        } else {
          // One-to-one conversation based on receiverId
          if (!receiverId) {
            throw new Error('receiverId is required when conversationId is not provided');
          }

          conversation = await Conversation.findOne({
            isGroup: false,
            participants: { $all: [socket.userId, receiverId] },
          });

          if (!conversation) {
            conversation = await Conversation.create({
              participants: [socket.userId, receiverId],
              isGroup: false,
              unreadCount: new Map(),
            });
          }
        }

        const message = await Message.create({
          conversationId: conversation._id,
          senderId: socket.userId,
          receiverId: receiverId || null,
          text: text || '',
          encryptedText: encryptedText || '',
          isEncrypted: isEncrypted || false,
          fileUrl: fileUrl || '',
          fileType: fileType || '',
          delivered: false,
          seen: false,
        });

        // Update conversation
        conversation.lastMessage = message._id;
        conversation.updatedAt = new Date();

        conversation.participants.forEach((participantId) => {
  const idStr = participantId.toString();

  if (idStr !== socket.userId) {

    const room = io.sockets.adapter.rooms.get(conversation._id.toString());

          const receiverInRoom =
            room && [...room].some((socketId) => {
              const s = io.sockets.sockets.get(socketId);
              return s && s.userId === idStr;
            });

          // Even if they are online, if they don't have this chat open (not in room), increment unread
          if (!receiverInRoom) {
            const currentUnread = conversation.unreadCount.get(idStr) || 0;
            conversation.unreadCount.set(idStr, currentUnread + 1);
          }
        }
      });

        await conversation.save();

        // Populate message
        await message.populate('senderId', 'username profilePicture');
        await message.populate('receiverId', 'username profilePicture');

        // Mark as delivered if any participant sockets (other than sender) are online
        let anyReceiverOnline = false;
        conversation.participants.forEach((p) => {
          if (p.toString() !== socket.userId) {
            const receiverSockets = io.sockets.adapter.rooms.get(p.toString());
            if (receiverSockets && receiverSockets.size > 0) {
              anyReceiverOnline = true;
            }
          }
        });

        if (anyReceiverOnline && !message.delivered) {
          message.delivered = true;
          await message.save();
        }

        // Emit message to ALL connected devices of all participants via their personal user rooms
        const participantRooms = conversation.participants.map(p => p.toString());
        io.to(participantRooms).emit('newMessage', message);
        
        // Let the clients know their chat list needs to be updated instantly
        io.to(participantRooms).emit('chatListUpdate', {
           conversationId: conversation._id,
           lastMessage: message,
           unreadCount: conversation.unreadCount
        });

        // Notify delivered (optional UI tick)
        if (message.delivered) {
          io.to(participantRooms).emit('messageDelivered', {
            messageId: message._id,
          });
        }
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    // Handle message seen
    socket.on('messageSeen', async (data) => {
  try {
    const { conversationId } = data;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) return;

    await Message.updateMany(
      {
        conversationId,
        senderId: { $ne: socket.userId },
        seen: false,
      },
      { seen: true }
    );

    conversation.unreadCount.set(socket.userId, 0);
    await conversation.save();

    const participantRooms = conversation.participants.map(p => p.toString());

    io.to(participantRooms).emit('messagesSeen', {
      conversationId,
      userId: socket.userId,
    });

  } catch (error) {
    socket.emit('error', { message: error.message });
  }
});

    // Handle disconnect
    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${socket.username} (${socket.userId})`);

      // Update user offline status
      await User.findByIdAndUpdate(socket.userId, {
        isOnline: false,
        lastSeen: new Date(),
      });

      // Emit offline status
      io.emit('userOffline', { userId: socket.userId });
    });
  });
};

module.exports = initializeSocket;
