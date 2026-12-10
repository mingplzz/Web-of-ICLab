import { apiClient } from './apiClient';
import type { APIResponse, LabEvent } from '../types';

export const publicService = {
  async getPublicEvents(): Promise<LabEvent[]> {
    const res = await apiClient.get<APIResponse<LabEvent[]>>('/public/events');
    return res.data.data;
  },
};
