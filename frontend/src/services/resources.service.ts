import api from './api';
import type { ApiResponse, SafetyResource, PaginatedResponse } from '@/types';

export const resourcesService = {
  getResources: async (params?: Record<string, string | number>): Promise<PaginatedResponse<SafetyResource>> => {
    const { data } = await api.get<ApiResponse<PaginatedResponse<SafetyResource>>>('/safety-resources', { params });
    return data.data;
  },

  getNearbyResources: async (lat: number, lng: number, radiusKm = 10): Promise<SafetyResource[]> => {
    const { data } = await api.get<ApiResponse<SafetyResource[]>>('/safety-resources/nearby', {
      params: { lat, lng, radius: radiusKm },
    });
    return data.data;
  },

  getResource: async (id: string): Promise<SafetyResource> => {
    const { data } = await api.get<ApiResponse<SafetyResource>>(`/safety-resources/${id}`);
    return data.data;
  },

  createResource: async (payload: Partial<SafetyResource>): Promise<SafetyResource> => {
    const { data } = await api.post<ApiResponse<SafetyResource>>('/safety-resources/admin', payload);
    return data.data;
  },

  updateResource: async (id: string, payload: Partial<SafetyResource>): Promise<SafetyResource> => {
    const { data } = await api.patch<ApiResponse<SafetyResource>>(`/safety-resources/admin/${id}`, payload);
    return data.data;
  },

  deleteResource: async (id: string): Promise<void> => {
    await api.delete(`/safety-resources/admin/${id}`);
  },
};
