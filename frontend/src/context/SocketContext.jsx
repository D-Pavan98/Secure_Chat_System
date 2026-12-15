import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const { user, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated && user) {
      // httpOnly cookies can't be read in JS; Socket.IO will send cookies automatically.
      // We also pass a localStorage token as a fallback (e.g. non-cookie environments).
      const tokenFallback = localStorage.getItem('token') || undefined;

      // Parse the configured socket URL and dynamically set its hostname to the current window hostname
      // This ensures that when the app is accessed via a LAN IP, the socket correctly connects to that IP
      const socketUrl = import.meta.env.VITE_SOCKET_URL ? new URL(import.meta.env.VITE_SOCKET_URL) : new URL('http://localhost:5000');
      socketUrl.hostname = window.location.hostname;

      const newSocket = io(socketUrl.toString(), {
        withCredentials: true,
        auth: tokenFallback ? { token: tokenFallback } : undefined,
        transports: ['websocket'],
      });

      newSocket.on('connect', () => {
        console.log('Socket connected');
        setIsConnected(true);
      });

      newSocket.on('disconnect', () => {
        console.log('Socket disconnected');
        setIsConnected(false);
      });

      setSocket(newSocket);

      return () => {
        newSocket.close();
      };
    } else {
      if (socket) {
        socket.close();
        setSocket(null);
        setIsConnected(false);
      }
    }
  }, [isAuthenticated, user]);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};
