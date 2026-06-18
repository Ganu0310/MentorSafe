import { use } from 'react';
import { AlertContext } from '@/stores/AlertContext';

export const useAlerts = () => {
  const context = use(AlertContext);
  if (context === undefined) {
    throw new Error('useAlerts must be used within an AlertProvider');
  }
  return context;
};
