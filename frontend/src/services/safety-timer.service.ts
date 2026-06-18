import api from './api';
import type { ApiResponse } from '@/types';

export interface StartSafetyTimerPayload {
  durationMs: number;
  pin: string;
}

export interface ExtendSafetyTimerPayload {
  additionalMs: number;
  pin: string;
}

export const safetyTimerService = {
  startSafetyTimer: async (payload: StartSafetyTimerPayload): Promise<any> => {
    const { data } = await api.post<ApiResponse<any>>('/safety-timer', payload);
    return data.data;
  },

  stopSafetyTimer: async (pin: string): Promise<any> => {
    const { data } = await api.post<ApiResponse<any>>('/safety-timer/active/stop', { pin });
    return data.data;
  },

  extendSafetyTimer: async (payload: ExtendSafetyTimerPayload): Promise<any> => {
    const { data } = await api.post<ApiResponse<any>>('/safety-timer/active/extend', payload);
    return data.data;
  },

  getActiveSafetyTimer: async (): Promise<any> => {
    const { data } = await api.get<ApiResponse<any>>('/safety-timer/active');
    return data.data;
  },
};
