import api from './api';
import type {
  ApiResponse,
  ResponderProfile,
  NearbyAlert,
  AvailabilityStatus,
  LocationPayload,
} from '@/types';

export const responderService = {
  getProfile: async (): Promise<ResponderProfile> => {
    const { data } = await api.get<ApiResponse<ResponderProfile>>('/responders/me');
    return data.data;
  },

  updateProfile: async (payload: Partial<ResponderProfile>): Promise<ResponderProfile> => {
    const { data } = await api.patch<ApiResponse<ResponderProfile>>('/responders/me', payload);
    return data.data;
  },

  updateLocation: async (location: LocationPayload): Promise<void> => {
    await api.patch('/responders/me/location', { latitude: location.latitude, longitude: location.longitude });
  },

  setAvailability: async (status: AvailabilityStatus): Promise<void> => {
    await api.patch('/responders/me/availability', { status });
  },

  getNearbyAlerts: async (): Promise<NearbyAlert[]> => {
    const { data } = await api.get<ApiResponse<NearbyAlert[]>>('/responders/nearby-alerts');
    return data.data;
  },

  acceptAlert: async (alertId: string): Promise<void> => {
    await api.post(`/alerts/${alertId}/accept`);
  },

  declineAlert: async (alertId: string): Promise<void> => {
    await api.post(`/alerts/${alertId}/decline`);
  },

  updateAlertStatus: async (alertId: string, status: string, note?: string): Promise<void> => {
    await api.patch(`/alerts/${alertId}/status`, { status, note });
  },
};
