import { useState, useEffect, useRef } from 'react';
import { FiSend, FiSmile, FiPaperclip, FiPhone, FiInfo, FiMenu, FiUserPlus } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';
import MessageBubble from './MessageBubble';
import { format, isToday, isYesterday, formatDistanceToNow } from 'date-fns';
import { encryptMessage, decryptMessage } from '../services/encryption';
import EmojiPicker from 'emoji-picker-react';

const ChatWindow = ({ conversation, onOpenProfile, onToggleSidebar }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUser, setTypingUser] = useState(null);
  const [secureMode, setSecureMode] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [uploading, setUploading] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const currentConversationIdRef = useRef(null);
  const { user } = useAuth();
  const { socket } = useSocket();

  const getMessageId = (msg) => msg?._id?.toString?.() || msg?._id || msg?.id || '';
  const getSenderId = (msg) =>
    (typeof msg?.senderId === 'string' ? msg.senderId : msg?.senderId?._id)?.toString?.() ||
    (typeof msg?.senderId === 'string' ? msg.senderId : msg?.senderId?._id) ||
    '';

  const normalizeIncomingMessage = (msg) => ({
    ...msg,
    decryptedText:
      msg?.isEncrypted && msg?.encryptedText ? decryptMessage(msg.encryptedText) : msg?.text,
  });

  const sortByCreatedAtAsc = (list) =>
    [...list].sort((a, b) => new Date(a?.createdAt || 0) - new Date(b?.createdAt || 0));

  const upsertMessage = (prev, incoming) => {
    const incomingId = getMessageId(incoming);
    if (!incomingId) return sortByCreatedAtAsc(prev);

    const idx = prev.findIndex((m) => getMessageId(m) === incomingId);
    if (idx >= 0) {
      const next = [...prev];
      next[idx] = { ...next[idx], ...incoming };
      return sortByCreatedAtAsc(next);
    }

    return sortByCreatedAtAsc([...prev, incoming]);
  };

  useEffect(() => {
  if (!conversation || !socket) return;

  const conversationId = conversation._id;

  if (currentConversationIdRef.current && currentConversationIdRef.current !== conversationId) {
    socket.emit('leaveConversation', { conversationId: currentConversationIdRef.current });
  }

  const joinCurrentConversation = () => {
    socket.emit('joinConversation', { conversationId });
  };

  if (socket.connected) {
    joinCurrentConversation();
  }
  socket.on('connect', joinCurrentConversation);

  currentConversationIdRef.current = conversationId;

  fetchMessages();
  markAsSeen();

  return () => {
    socket.off('connect', joinCurrentConversation);
  };
}, [conversation?._id, socket]);

  useEffect(() => {
    if (!socket) return;

    const onNewMessage = (message) => handleNewMessage(message);
    const onTyping = (data) => handleTyping(data);
    const onMessagesSeen = (data) => handleMessagesSeen(data);
    const onMessageDelivered = (data) => {
      setMessages((prev) =>
        sortByCreatedAtAsc(
          prev.map((msg) =>
            getMessageId(msg) === data.messageId?.toString?.() || getMessageId(msg) === data.messageId
              ? { ...msg, delivered: true }
              : msg
          )
        )
      );
    };

    socket.on('newMessage', onNewMessage);
    socket.on('typing', onTyping);
    socket.on('messagesSeen', onMessagesSeen);
    socket.on('messageDelivered', onMessageDelivered);

    return () => {
      socket.off('newMessage', onNewMessage);
      socket.off('typing', onTyping);
      socket.off('messagesSeen', onMessagesSeen);
      socket.off('messageDelivered', onMessageDelivered);
    };
  }, [socket, conversation?._id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchMessages = async () => {
    if (!conversation?._id) return;

    try {
      setLoading(true);
      const response = await api.get(`/chat/messages/${conversation._id}`);
      if (response.data.success) {
        const msgs = response.data.data.map(normalizeIncomingMessage);
        // De-dupe by _id and enforce stable ordering
        const map = new Map();
        for (const m of msgs) map.set(getMessageId(m), m);
        setMessages(sortByCreatedAtAsc([...map.values()]));
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsSeen = async () => {
    if (!conversation?._id) return;

    try {
      await api.put(`/chat/messages/seen/${conversation._id}`);
      if (socket) {
        socket.emit('messageSeen', { conversationId: conversation._id });
      }
    } catch (error) {
      console.error('Error marking messages as seen:', error);
    }
  };

  const handleNewMessage = (message) => {
  if (!conversation) return;

  const incomingConversationId =
    typeof message.conversationId === "object"
      ? message.conversationId._id
      : message.conversationId;

  if (incomingConversationId?.toString() !== conversation._id.toString()) return;

  setMessages((prev) => {
    // Normalize + decrypt for UI
    const normalized = normalizeIncomingMessage(message);

    // Remove matching temp message (supports encrypted + non-encrypted)
    const filtered = prev.filter((m) => {
      if (!m?.tempId) return true;

      const sameSender = getSenderId(m) && getSenderId(m) === getSenderId(normalized);
      if (!sameSender) return true;

      const tempPlain = m?.decryptedText || m?.text || '';
      const incomingPlain = normalized?.decryptedText || normalized?.text || '';

      // If plaintext matches, consider it the temp echo to replace
      if (tempPlain && incomingPlain && tempPlain === incomingPlain) return false;

      // Fallback match by ciphertext (secure mode)
      if (
        m?.isEncrypted &&
        normalized?.isEncrypted &&
        m?.encryptedText &&
        normalized?.encryptedText &&
        m.encryptedText === normalized.encryptedText
      ) {
        return false;
      }

      return true;
    });

    // Upsert by _id to prevent duplicates (socket echo / re-emits / etc.)
    return upsertMessage(filtered, normalized);
  });
};

  const handleTyping = (data) => {
    if (data.conversationId === conversation._id && data.senderId !== user._id) {
      setIsTyping(data.isTyping);
      setTypingUser(data.username);
    }
  };

  const handleMessagesSeen = (data) => {
  if (data.conversationId === conversation._id) {

    setMessages(prev =>
      prev.map(msg => {
        if (getSenderId(msg) === user._id?.toString?.() || getSenderId(msg) === user._id) {
          return { ...msg, seen: true };
        }
        return msg;
      })
    );

  }
};

  const handleSend = async (e, fileAttachment = null) => {
    if (e) e.preventDefault();
    if (!newMessage.trim() && !fileAttachment && !sending) return;

    const messageText = newMessage.trim();
    if (!fileAttachment) setNewMessage('');
    setSending(true);
    const tempId = Date.now().toString();

    // Build temp message to mirror what we send (important for secureMode replacement)
    const tempEncryptedText = secureMode ? encryptMessage(messageText) : '';
    const tempMessage = {
      _id: tempId,
      tempId,
      conversationId: conversation._id,
      senderId: { _id: user._id },
      text: secureMode ? '' : messageText,
      encryptedText: secureMode ? tempEncryptedText : '',
      isEncrypted: !!secureMode,
      decryptedText: messageText,
      fileUrl: fileAttachment ? fileAttachment.fileUrl : '',
      fileType: fileAttachment ? fileAttachment.fileType : '',
      createdAt: new Date().toISOString(),
      delivered: false,
      seen: false,
    };

    setMessages((prev) => upsertMessage(prev, tempMessage));

    try {
      let text = '';
      let encryptedText = '';
      let isEncrypted = false;

      if (secureMode) {
        encryptedText = encryptMessage(messageText);
        isEncrypted = true;
      } else {
        text = messageText;
      }

      const payload = {
        conversationId: conversation._id,
        text,
        encryptedText,
        isEncrypted,
        fileUrl: fileAttachment ? fileAttachment.fileUrl : '',
        fileType: fileAttachment ? fileAttachment.fileType : '',
      };

      // For direct chats we also send receiverId for backward compatibility
      if (!conversation.isGroup && conversation.otherUser?._id) {
        payload.receiverId = conversation.otherUser._id;
      }

      if (socket) {
  socket.emit('newMessage', payload);
}
else {
        // Fallback to REST API without refetching all messages
        const response = await api.post('/chat/messages', payload);
        if (response.data.success) {
          const msg = response.data.data;
          setMessages((prev) => upsertMessage(prev, normalizeIncomingMessage(msg)));
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSending(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    e.target.value = '';

    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      alert('Only images (JPG, PNG, GIF, WEBP) and PDFs are allowed.');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await api.post('/chat/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        const { fileUrl, fileType } = response.data.data;
        await handleSend(null, { fileUrl, fileType });
      }
    } catch (error) {
      console.error('Error uploading file:', error);
      alert(error.response?.data?.message || 'Error uploading file');
    } finally {
      setUploading(false);
    }
  };

  const handleTypingIndicator = () => {
    if (socket && conversation) {
      socket.emit('typing', {
        conversationId: conversation._id,
        isTyping: true,
      });

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('typing', {
          conversationId: conversation._id,
          isTyping: false,
        });
        typingTimeoutRef.current = null;
      }, 2000);
    }
  };

  const scrollToBottom = () => {
  setTimeout(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, 100);
};

  const formatMessageDate = (dateString) => {
    if (!dateString) return '';
    try {
      const dateObj = new Date(dateString);
      if (!dateObj || isNaN(dateObj.getTime())) return 'Unknown Date';

      if (isToday(dateObj)) return 'Today';
      if (isYesterday(dateObj)) return 'Yesterday';
      return format(dateObj, 'MMMM d, yyyy');
    } catch (error) {
      console.error('Error formatting date:', error, dateString);
      return 'Unknown Date';
    }
  };

  const groupedMessages = messages.reduce((groups, message) => {
    const date = formatMessageDate(message.createdAt);
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(message);
    return groups;
  }, {});

  return (
    <div className="flex-1 flex flex-col bg-white dark:bg-gray-800 h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
        <div className="flex items-center space-x-3 flex-1 min-w-0">
          <button
            onClick={onToggleSidebar}
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            <FiMenu className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-telegram-blue flex items-center justify-center text-white font-semibold">
              {(conversation.isGroup
                ? conversation.groupName?.charAt(0)
                : conversation.otherUser?.username?.charAt(0)
              )?.toUpperCase() || 'U'}
            </div>
            {!conversation.isGroup && conversation.otherUser?.isOnline && (
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-800"></div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold text-gray-900 dark:text-white truncate">
              {conversation.isGroup
                ? conversation.groupName || 'Group'
                : conversation.otherUser?.username || 'Unknown'}
            </h2>
            {!conversation.isGroup && (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {conversation.otherUser?.isOnline
                  ? 'Online'
                  : `Last seen ${formatDistanceToNow(new Date(conversation.otherUser?.lastSeen || Date.now()), { addSuffix: true })}`}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center space-x-2">
          {conversation.isGroup && (
            <button
              type="button"
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              onClick={async () => {
                try {
                  const response = await api.get(`/chat/conversations/${conversation._id}/invite-link`);
                  if (response.data.success && response.data.data?.inviteLink) {
                    await navigator.clipboard.writeText(response.data.data.inviteLink);
                    // Simple feedback via console to avoid extra UI for now
                    console.log('Invite link copied to clipboard');
                  }
                } catch (error) {
                  console.error('Error generating invite link:', error);
                }
              }}
            >
              <FiUserPlus className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            </button>
          )}
          <button className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
            <FiPhone className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
          <button
            onClick={onOpenProfile}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            <FiInfo className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-telegram-blue"></div>
          </div>
        ) : Object.keys(groupedMessages).length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          Object.entries(groupedMessages).map(([date, dateMessages]) => (
            <div key={date}>
              <div className="text-center mb-4">
                <span className="px-3 py-1 bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-sm rounded-full">
                  {date}
                </span>
              </div>
              {dateMessages.map((message) => (
                <MessageBubble
                  key={message._id}
                  message={message}
                  isOwn={getSenderId(message) === user._id?.toString?.() || getSenderId(message) === user._id}
                />
              ))}
            </div>
          ))
        )}
        {isTyping && (
          <div className="flex items-center space-x-2 text-gray-500 dark:text-gray-400 text-sm">
            <span>{typingUser} is typing...</span>
            <div className="flex space-x-1">
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Secure Mode Toggle */}
      <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-700">
        <label className="flex items-center space-x-2 text-sm">
          <input
            type="checkbox"
            checked={secureMode}
            onChange={(e) => setSecureMode(e.target.checked)}
            className="rounded text-telegram-blue focus:ring-telegram-blue"
          />
          <span className="text-gray-600 dark:text-gray-400">🔒 Enable Secure Mode</span>
        </label>
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-2">
          <button
            type="button"
            className="relative p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400"
            onClick={() => setShowEmojiPicker((prev) => !prev)}
          >
            <FiSmile className="w-5 h-5" />
            {showEmojiPicker && (
              <div className="absolute bottom-12 left-0 z-20 shadow-lg rounded-lg overflow-hidden bg-white dark:bg-gray-800">
                <EmojiPicker
                  theme="dark"
                  onEmojiClick={(emojiObject) => {
                    setNewMessage((prev) => `${prev}${emojiObject.emoji}`);
                  }}
                />
              </div>
            )}
          </button>
          <label className={`p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400 cursor-pointer flex items-center justify-center ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
            <input
              type="file"
              className="hidden"
              style={{ display: 'none' }}
              accept="image/*,application/pdf"
              onChange={handleFileUpload}
            />
            {uploading ? (
              <div className="w-5 h-5 border-2 border-telegram-blue border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <FiPaperclip className="w-5 h-5" />
            )}
          </label>
          <input
            type="text"
            value={newMessage}
            onChange={(e) => {
              setNewMessage(e.target.value);
              handleTypingIndicator();
            }}
            placeholder="Type a message..."
            className="flex-1 px-4 py-2 bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-telegram-blue text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || sending}
            className="p-2 bg-telegram-blue text-white rounded-lg hover:bg-telegram-blue-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <FiSend className="w-5 h-5" />
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatWindow;
