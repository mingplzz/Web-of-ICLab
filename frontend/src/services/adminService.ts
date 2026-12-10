import { apiClient } from './apiClient';
import type {
  APIResponse,
  AdminCheckin,
  AdminMember,
  AdminMemberCreate,
  AdminMemberUpdate,
  Alumni,
  AlumniPayload,
  AlumniTrack,
  Course,
  CourseDetail,
  CoursePayload,
  CourseStatus,
  CourseTrack,
  EventPayload,
  EventPhoto,
  LabEvent,
  MemberTrack,
  PaginatedResponse,
} from '../types';

export const adminService = {
  // Members
  async listMembers(params?: {
    track?: MemberTrack;
    search?: string;
    is_active?: boolean;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<AdminMember>> {
    const res = await apiClient.get<PaginatedResponse<AdminMember>>('/admin/members', { params });
    return res.data;
  },

  async createMember(payload: AdminMemberCreate): Promise<AdminMember> {
    const res = await apiClient.post<APIResponse<AdminMember>>('/admin/members', payload);
    return res.data.data;
  },

  async updateMember(userId: string, payload: AdminMemberUpdate): Promise<AdminMember> {
    const res = await apiClient.put<APIResponse<AdminMember>>(`/admin/members/${userId}`, payload);
    return res.data.data;
  },

  async deleteMember(userId: string): Promise<void> {
    await apiClient.delete(`/admin/members/${userId}`);
  },

  // Check-ins
  async listCheckins(params?: {
    checkin_date?: string;
    from_date?: string;
    to_date?: string;
    user_id?: string;
    track?: MemberTrack;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<AdminCheckin>> {
    const res = await apiClient.get<PaginatedResponse<AdminCheckin>>('/admin/checkins', { params });
    return res.data;
  },

  // Courses
  async listCourses(params?: {
    track?: CourseTrack;
    status?: CourseStatus;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Course>> {
    const res = await apiClient.get<PaginatedResponse<Course>>('/admin/courses', { params });
    return res.data;
  },

  async getCourse(courseId: string): Promise<CourseDetail> {
    const res = await apiClient.get<APIResponse<CourseDetail>>(`/admin/courses/${courseId}`);
    return res.data.data;
  },

  async createCourse(payload: CoursePayload): Promise<Course> {
    const res = await apiClient.post<APIResponse<Course>>('/admin/courses', payload);
    return res.data.data;
  },

  async updateCourse(courseId: string, payload: Partial<CoursePayload>): Promise<Course> {
    const res = await apiClient.put<APIResponse<Course>>(`/admin/courses/${courseId}`, payload);
    return res.data.data;
  },

  async deleteCourse(courseId: string): Promise<void> {
    await apiClient.delete(`/admin/courses/${courseId}`);
  },

  async enrollCourseMembers(courseId: string, userIds: string[]): Promise<CourseDetail> {
    const res = await apiClient.post<APIResponse<CourseDetail>>(
      `/admin/courses/${courseId}/members`,
      { user_ids: userIds },
    );
    return res.data.data;
  },

  async removeCourseMember(courseId: string, userId: string): Promise<void> {
    await apiClient.delete(`/admin/courses/${courseId}/members/${userId}`);
  },

  // Events & Photos
  async listEvents(params?: {
    is_public?: boolean;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<LabEvent>> {
    const res = await apiClient.get<PaginatedResponse<LabEvent>>('/admin/events', { params });
    return res.data;
  },

  async createEvent(payload: EventPayload): Promise<LabEvent> {
    const res = await apiClient.post<APIResponse<LabEvent>>('/admin/events', payload);
    return res.data.data;
  },

  async updateEvent(eventId: string, payload: Partial<EventPayload>): Promise<LabEvent> {
    const res = await apiClient.put<APIResponse<LabEvent>>(`/admin/events/${eventId}`, payload);
    return res.data.data;
  },

  async deleteEvent(eventId: string): Promise<void> {
    await apiClient.delete(`/admin/events/${eventId}`);
  },

  async uploadEventPhoto(eventId: string, photoFile: File, caption?: string): Promise<EventPhoto> {
    const formData = new FormData();
    formData.append('photo', photoFile);
    if (caption && caption.trim()) {
      formData.append('caption', caption.trim());
    }
    const res = await apiClient.post<APIResponse<EventPhoto>>(
      `/admin/events/${eventId}/photos`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return res.data.data;
  },

  async deleteEventPhoto(eventId: string, photoId: string): Promise<void> {
    await apiClient.delete(`/admin/events/${eventId}/photos/${photoId}`);
  },

  // Alumni
  async listAlumni(params?: {
    track?: AlumniTrack;
    cohort?: string;
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Alumni>> {
    const res = await apiClient.get<PaginatedResponse<Alumni>>('/admin/alumni', { params });
    return res.data;
  },

  async createAlumni(payload: AlumniPayload): Promise<Alumni> {
    const res = await apiClient.post<APIResponse<Alumni>>('/admin/alumni', payload);
    return res.data.data;
  },

  async updateAlumni(alumniId: string, payload: Partial<AlumniPayload>): Promise<Alumni> {
    const res = await apiClient.put<APIResponse<Alumni>>(`/admin/alumni/${alumniId}`, payload);
    return res.data.data;
  },

  async deleteAlumni(alumniId: string): Promise<void> {
    await apiClient.delete(`/admin/alumni/${alumniId}`);
  },
};
