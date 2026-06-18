import api from './api';
import type { ApiResponse, InAppNotification, PaginatedResponse } from '@/types';

export const notificationsService = {
  getNotifications: async (params?: {
    page?: number;
    limit?: number;
    isRead?: boolean;
  }): Promise<PaginatedResponse<InAppNotification>> => {
    const { data } = await api.get<ApiResponse<PaginatedResponse<InAppNotification>>>('/notifications', {
      params,
    });
    return data.data;
  },

  markAsRead: async (id: string): Promise<InAppNotification> => {
    const { data } = await api.patch<ApiResponse<InAppNotification>>(`/notifications/${id}/read`);
    return data.data;
  },

  markAllAsRead: async (): Promise<void> => {
    await api.post<ApiResponse<object>>('/notifications/read-all');
  },
};
