import api from './api';
import type { ApiResponse } from '@/types';

export interface StartSafeWalkPayload {
  destinationName: string;
  latitude: number;
  longitude: number;
  etaMinutes: number;
  sharedContactIds: string[];
}

export interface SafeWalkLocationPayload {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

export const safeWalkService = {
  startSafeWalk: async (payload: StartSafeWalkPayload): Promise<any> => {
    const { data } = await api.post<ApiResponse<any>>('/safe-walk', payload);
    return data.data;
  },

  updateLocation: async (payload: SafeWalkLocationPayload): Promise<any> => {
    const { data } = await api.patch<ApiResponse<any>>('/safe-walk/active/location', payload);
    return data.data;
  },

  completeSafeWalk: async (): Promise<any> => {
    const { data } = await api.post<ApiResponse<any>>('/safe-walk/active/complete');
    return data.data;
  },

  cancelSafeWalk: async (): Promise<any> => {
    const { data } = await api.post<ApiResponse<any>>('/safe-walk/active/cancel');
    return data.data;
  },

  escalateSafeWalk: async (currentCoords?: { latitude: number; longitude: number }): Promise<any> => {
    const { data } = await api.post<ApiResponse<any>>('/safe-walk/active/escalate', { currentCoords });
    return data.data;
  },

  getActiveSafeWalk: async (): Promise<any> => {
    const { data } = await api.get<ApiResponse<any>>('/safe-walk/active');
    return data.data;
  },
};
