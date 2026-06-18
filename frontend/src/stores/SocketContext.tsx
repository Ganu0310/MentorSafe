import React, { createContext, useEffect, useState } from 'react';
import { Socket } from 'socket.io-client';
import { connectSocket, disconnectSocket } from '@/services/socket';
import { useAuth } from '@/hooks/useAuth';

interface SocketContextValue {
  socket: Socket | null;
  isConnected: boolean;
}

export const SocketContext = createContext<SocketContextValue | undefined>(undefined);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (isLoading || !isAuthenticated) {
      if (socket) {
        disconnectSocket();
        setSocket(null);
        setIsConnected(false);
      }
      return;
    }

    const sk = connectSocket();
    setSocket(sk);
    setIsConnected(sk.connected);

    const onConnect = () => {
      setIsConnected(true);
    };

    const onDisconnect = () => {
      setIsConnected(false);
    };

    sk.on('connect', onConnect);
    sk.on('disconnect', onDisconnect);

    // If socket is already connected when we set up the listeners
    if (sk.connected) {
      setIsConnected(true);
    }

    return () => {
      sk.off('connect', onConnect);
      sk.off('disconnect', onDisconnect);
      // We don't disconnect immediately here in case of fast re-renders,
      // but let's disconnect to clean up properly.
      disconnectSocket();
      setSocket(null);
      setIsConnected(false);
    };
  }, [isAuthenticated, isLoading]);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};
