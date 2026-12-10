import { apiClient } from './apiClient';
import type { APIResponse, LoginRequest, LoginResponse } from '../types';

export const authService = {
  async checkHealth(): Promise<{ status: string; database: string }> {
    const res = await apiClient.get<APIResponse<{ status: string; database: string }>>('/health');
    return res.data.data;
  },

  async login(payload: LoginRequest): Promise<LoginResponse> {
    const res = await apiClient.post<APIResponse<LoginResponse>>('/auth/login', payload);
    return res.data.data;
  },
};
