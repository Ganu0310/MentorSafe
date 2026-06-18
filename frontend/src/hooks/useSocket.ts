import { use } from 'react';
import { SocketContext } from '@/stores/SocketContext';

export const useSocket = () => {
  const context = use(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
