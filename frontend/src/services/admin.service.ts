import api from './api';
import type {
  ApiResponse,
  AdminDashboardSummary,
  Alert,
  ResponderProfile,
  User,
  SafetyResource,
  AuditLog,
  PaginatedResponse,
  AlertStatus,
} from '@/types';

export const adminService = {
  getDashboard: async (): Promise<AdminDashboardSummary> => {
    const { data } = await api.get<ApiResponse<AdminDashboardSummary>>('/admin/dashboard');
    return data.data;
  },

  getAlerts: async (params?: Record<string, string | number | undefined>): Promise<PaginatedResponse<Alert>> => {
    const { data } = await api.get<ApiResponse<PaginatedResponse<Alert>>>('/admin/alerts', { params });
    return data.data;
  },

  getPendingResponders: async (): Promise<ResponderProfile[]> => {
    const { data } = await api.get<ApiResponse<ResponderProfile[]>>('/admin/responders/pending');
    return data.data;
  },

  verifyResponder: async (id: string, action: 'approve' | 'reject' | 'suspend', reason?: string): Promise<void> => {
    await api.patch(`/admin/responders/${id}/verify`, { action, reason });
  },

  getUsers: async (params?: Record<string, string | number>): Promise<PaginatedResponse<User>> => {
    const { data } = await api.get<ApiResponse<PaginatedResponse<User>>>('/admin/users', { params });
    return data.data;
  },

  updateUserStatus: async (id: string, status: 'ACTIVE' | 'SUSPENDED'): Promise<void> => {
    await api.patch(`/admin/users/${id}/status`, { status });
  },

  getReports: async (params?: Record<string, string>): Promise<ApiResponse<unknown>> => {
    const { data } = await api.get<ApiResponse<unknown>>('/admin/reports', { params });
    return data;
  },

  getAuditLogs: async (params?: Record<string, string | number>): Promise<PaginatedResponse<AuditLog>> => {
    const { data } = await api.get<ApiResponse<PaginatedResponse<AuditLog>>>('/admin/audit-logs', { params });
    return data.data;
  },

  getActiveIncidents: async (): Promise<Alert[]> => {
    const { data } = await api.get<ApiResponse<Alert[]>>('/admin/incidents/active');
    return data.data;
  },

  getIncidentDetails: async (id: string): Promise<Alert & { locationTrail: any[] }> => {
    const { data } = await api.get<ApiResponse<Alert & { locationTrail: any[] }>>(`/admin/incidents/${id}`);
    return data.data;
  },

  assignIncidentResponder: async (id: string, responderId: string): Promise<Alert> => {
    const { data } = await api.patch<ApiResponse<Alert>>(`/admin/incidents/${id}/assign-responder`, { responderId });
    return data.data;
  },

  updateIncidentStatus: async (id: string, status: AlertStatus, note?: string): Promise<Alert> => {
    const { data } = await api.patch<ApiResponse<Alert>>(`/admin/incidents/${id}/status`, { status, note });
    return data.data;
  },

  closeIncident: async (id: string, reason: string): Promise<Alert> => {
    const { data } = await api.post<ApiResponse<Alert>>(`/admin/incidents/${id}/close`, { reason });
    return data.data;
  },

  getVerifiedResponders: async (): Promise<ResponderProfile[]> => {
    const { data } = await api.get<ApiResponse<ResponderProfile[]>>('/admin/responders/verified');
    return data.data;
  },
};
