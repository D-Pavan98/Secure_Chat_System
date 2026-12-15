import { useState, useEffect } from 'react';
import { FiSearch, FiSettings, FiMessageSquare } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';
import { formatDistanceToNow } from 'date-fns';

const Sidebar = ({
  selectedConversation,
  onSelectConversation,
  onOpenSettings,
  sidebarOpen,
  onToggleSidebar,
}) => {
  const [conversations, setConversations] = useState([]);
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { socket } = useSocket();

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (socket) {
      const onNewMessage = () => {
        fetchConversations();
      };

      socket.on('newMessage', onNewMessage);

      return () => {
        socket.off('newMessage', onNewMessage);
      };
    }
  }, [socket]);

  const fetchInitialData = async () => {
    setLoading(true);
    await Promise.all([fetchConversations(), fetchUsers()]);
    setLoading(false);
  };

  const fetchConversations = async () => {
    try {
      const response = await api.get('/chat/conversations');
      if (response.data.success) {
        setConversations(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching conversations:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users');
      if (response.data.success) {
        setUsers(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const handleUserClick = async (otherUser) => {
    try {
      const response = await api.get(`/chat/conversation/${otherUser._id}`);
      if (response.data.success) {
        const conversation = response.data.data;

        setConversations((prev) => {
          const exists = prev.find((c) => c._id === conversation._id);
          if (exists) {
            const updated = prev.map((c) =>
              c._id === conversation._id ? conversation : c
            );
            return [conversation, ...updated.filter((c) => c._id !== conversation._id)];
          }
          return [conversation, ...prev];
        });

        onSelectConversation(conversation);
      }
    } catch (error) {
      console.error('Error creating/fetching conversation:', error);
    }
  };

  const filteredConversations = conversations.filter((conv) =>
    conv.otherUser?.username?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getLastMessagePreview = (lastMessage) => {
    if (!lastMessage) return 'No messages yet';
    if (lastMessage.isEncrypted && lastMessage.encryptedText) {
      return '🔒 Encrypted message';
    }
    return lastMessage.text || 'No messages yet';
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-800">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-telegram-blue dark:text-telegram-blue-light">
            Intelligent Chat
          </h1>
          <button
            onClick={onOpenSettings}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            <FiSettings className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-telegram-blue text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
          />
        </div>
      </div>

      {/* Conversations & Users List */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-telegram-blue"></div>
          </div>
        ) : (
          <>
            {filteredConversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-24 text-gray-500 dark:text-gray-400">
                <FiMessageSquare className="w-10 h-10 mb-1 opacity-50" />
                <p className="text-sm">No conversations yet</p>
                <p className="text-xs text-gray-400 dark:text-gray-500">
                  Start a chat by selecting a user below
                </p>
              </div>
            ) : (
              filteredConversations.map((conv) => (
                <div
                  key={conv._id}
                  onClick={() => onSelectConversation(conv)}
                  className={`p-4 border-b border-gray-100 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                    selectedConversation?._id === conv._id
                      ? 'bg-telegram-blue bg-opacity-10 dark:bg-telegram-blue dark:bg-opacity-20'
                      : ''
                  }`}
                >
                  <div className="flex items-start space-x-3">
                    {/* Avatar */}
                    <div className="relative flex-shrink-0">
                      <div className="w-12 h-12 rounded-full bg-telegram-blue flex items-center justify-center text-white font-semibold">
                        {conv.otherUser?.username?.charAt(0).toUpperCase() || 'U'}
                      </div>
                      {conv.otherUser?.isOnline && (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-800"></div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                          {conv.otherUser?.username || 'Unknown'}
                        </h3>
                        {conv.lastMessage && (
                          <span className="text-xs text-gray-500 dark:text-gray-400 flex-shrink-0 ml-2">
                            {formatDistanceToNow(new Date(conv.lastMessage.createdAt), {
                              addSuffix: true,
                            })}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
                          {getLastMessagePreview(conv.lastMessage)}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="ml-2 px-2 py-0.5 bg-telegram-blue text-white text-xs rounded-full flex-shrink-0">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}

            {/* Users list to start new chats */}
            <div className="mt-2 border-t border-gray-200 dark:border-gray-700 pt-2">
              <p className="px-4 mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                People
              </p>
              {users
                .filter((u) =>
                  u.username.toLowerCase().includes(searchQuery.toLowerCase())
                )
                .map((u) => (
                  <div
                    key={u._id}
                    onClick={() => handleUserClick(u)}
                    className="px-4 py-2 flex items-center space-x-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <div className="relative flex-shrink-0">
                      <div className="w-9 h-9 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center text-gray-800 dark:text-white text-sm font-semibold">
                        {u.username?.charAt(0).toUpperCase() || 'U'}
                      </div>
                      {u.isOnline && (
                        <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-white dark:border-gray-800"></div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {u.username}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {u.email}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </>
        )}
      </div>

      {/* User Profile Footer */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-telegram-blue flex items-center justify-center text-white font-semibold">
            {user?.username?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-gray-900 dark:text-white truncate">
              {user?.username || 'User'}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
              {user?.email || ''}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
