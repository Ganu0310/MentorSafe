import api from './api';
import type {
  ApiResponse,
  EmergencyContact,
  CreateContactPayload,
} from '@/types';

export const contactsService = {
  getContacts: async (): Promise<EmergencyContact[]> => {
    const { data } = await api.get<ApiResponse<EmergencyContact[]>>('/contacts');
    return data.data;
  },

  addContact: async (payload: CreateContactPayload): Promise<EmergencyContact> => {
    const { data } = await api.post<ApiResponse<EmergencyContact>>('/contacts', payload);
    return data.data;
  },

  updateContact: async (id: string, payload: Partial<CreateContactPayload>): Promise<EmergencyContact> => {
    const { data } = await api.patch<ApiResponse<EmergencyContact>>(`/contacts/${id}`, payload);
    return data.data;
  },

  deleteContact: async (id: string): Promise<void> => {
    await api.delete(`/contacts/${id}`);
  },
};
