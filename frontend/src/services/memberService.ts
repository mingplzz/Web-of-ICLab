import { apiClient } from './apiClient';
import type {
  APIResponse,
  Checkin,
  MemberCourse,
  MemberProfile,
  MemberProfileSelfUpdate,
  SubjectGrade,
  SubjectGradePayload,
} from '../types';

export const memberService = {
  async getProfile(): Promise<MemberProfile> {
    const res = await apiClient.get<APIResponse<MemberProfile>>('/me/profile');
    return res.data.data;
  },

  async updateProfile(payload: MemberProfileSelfUpdate): Promise<MemberProfile> {
    const res = await apiClient.put<APIResponse<MemberProfile>>('/me/profile', payload);
    return res.data.data;
  },

  async getGrades(): Promise<SubjectGrade[]> {
    const res = await apiClient.get<APIResponse<SubjectGrade[]>>('/me/grades');
    return res.data.data;
  },

  async createGrade(payload: SubjectGradePayload): Promise<SubjectGrade> {
    const res = await apiClient.post<APIResponse<SubjectGrade>>('/me/grades', payload);
    return res.data.data;
  },

  async updateGrade(gradeId: string, payload: Partial<SubjectGradePayload>): Promise<SubjectGrade> {
    const res = await apiClient.put<APIResponse<SubjectGrade>>(`/me/grades/${gradeId}`, payload);
    return res.data.data;
  },

  async deleteGrade(gradeId: string): Promise<void> {
    await apiClient.delete(`/me/grades/${gradeId}`);
  },

  async getCheckins(params?: { from_date?: string; to_date?: string }): Promise<Checkin[]> {
    const res = await apiClient.get<APIResponse<Checkin[]>>('/me/checkins', { params });
    return res.data.data;
  },

  async createCheckin(photoFile: File, note?: string): Promise<Checkin> {
    const formData = new FormData();
    formData.append('photo', photoFile);
    if (note && note.trim()) {
      formData.append('note', note.trim());
    }
    const res = await apiClient.post<APIResponse<Checkin>>('/me/checkins', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },

  async getCourses(): Promise<MemberCourse[]> {
    const res = await apiClient.get<APIResponse<MemberCourse[]>>('/me/courses');
    return res.data.data;
  },
};
