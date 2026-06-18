import api from './api';
import type {
  ApiResponse,
  Alert,
  CreateSOSPayload,
  SOSResponse,
  LocationPayload,
  PaginatedResponse,
} from '@/types';

export const alertsService = {
  triggerSOS: async (payload: CreateSOSPayload): Promise<SOSResponse> => {
    const { data } = await api.post<ApiResponse<SOSResponse>>('/alerts/sos', payload);
    return data.data;
  },

  getActiveAlert: async (): Promise<Alert | null> => {
    const { data } = await api.get<ApiResponse<Alert | null>>('/alerts/active');
    return data.data;
  },

  updateLocation: async (alertId: string, location: LocationPayload): Promise<void> => {
    await api.patch(`/alerts/${alertId}/location`, { location });
  },

  cancelAlert: async (alertId: string, reason: string): Promise<void> => {
    await api.patch(`/alerts/${alertId}/cancel`, { reason });
  },

  closeAlert: async (alertId: string, reason: string): Promise<void> => {
    await api.post(`/alerts/${alertId}/close`, { reason });
  },

  getAlertHistory: async (page = 1, limit = 10): Promise<PaginatedResponse<Alert>> => {
    const { data } = await api.get<ApiResponse<PaginatedResponse<Alert>>>('/alerts/history', {
      params: { page, limit },
    });
    return data.data;
  },

  uploadEvidence: async (alertId: string, file: File): Promise<any> => {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await api.post<ApiResponse<any>>(`/alerts/${alertId}/evidence`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  },

  getEvidence: async (alertId: string): Promise<any[]> => {
    const { data } = await api.get<ApiResponse<any[]>>(`/alerts/${alertId}/evidence`);
    return data.data;
  },
};
