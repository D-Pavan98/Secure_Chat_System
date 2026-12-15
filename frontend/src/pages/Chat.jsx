import { useState, useEffect, useRef } from 'react';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import UserProfile from '../components/UserProfile';
import Settings from '../components/Settings';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';

const Chat = () => {
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { socket } = useSocket();
  const { user } = useAuth();
  useEffect(() => {
  if (!socket || !selectedConversation) return;

  socket.emit("joinConversation", {
    conversationId: selectedConversation._id,
  });

  return () => {
    socket.emit("leaveConversation", {
      conversationId: selectedConversation._id,
    });
  };
}, [socket, selectedConversation]);

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900 overflow-hidden">
      {/* Sidebar */}
      <div
        className={`${
          sidebarOpen ? 'w-80' : 'w-0'
        } transition-all duration-300 border-r border-gray-200 dark:border-gray-700 flex-shrink-0 overflow-hidden`}
      >
        <Sidebar
          selectedConversation={selectedConversation}
          onSelectConversation={setSelectedConversation}
          onOpenSettings={() => setShowSettings(true)}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        />
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {selectedConversation ? (
          <>
            <ChatWindow
              conversation={selectedConversation}
              onOpenProfile={() => setShowProfile(true)}
              onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
            />
            {showProfile && selectedConversation && (
  <div
    className="fixed inset-0 z-50 flex justify-end bg-black/30"
    onClick={() => setShowProfile(false)}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className="animate-slideIn"
    >
      <UserProfile
  user={selectedConversation.otherUser || selectedConversation}
  onClose={() => setShowProfile(false)}
/>
    </div>
  </div>
)}
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-white dark:bg-gray-800">
            <div className="text-center">
              <h2 className="text-2xl font-semibold text-gray-500 dark:text-gray-400 mb-2">
                Select a conversation
              </h2>
              <p className="text-gray-400 dark:text-gray-500">
                Choose a chat from the sidebar to start messaging
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <Settings onClose={() => setShowSettings(false)} />
      )}
    </div>
  );
};

export default Chat;
