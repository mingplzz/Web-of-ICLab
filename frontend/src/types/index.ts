export type UserRole = 'admin' | 'member';
export type MemberTrack = 'Analog' | 'Digital' | 'Unassigned';
export type CourseTrack = 'Analog' | 'Digital' | 'General';
export type CourseStatus = 'upcoming' | 'ongoing' | 'completed';
export type AlumniTrack = 'Analog' | 'Digital';

export interface PaginationMeta {
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
}

export interface APIResponse<T> {
  success: boolean;
  data: T;
  message: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  meta: PaginationMeta;
  message: string;
}

export interface ErrorFieldDetail {
  field: string;
  message: string;
}

export interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ErrorFieldDetail[] | Record<string, unknown> | null;
  };
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  full_name: string | null;
  student_id: string | null;
  track: MemberTrack | null;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  role: UserRole;
  user: AuthUser;
}

export interface SubjectGrade {
  id: string;
  user_id: string;
  subject_name: string;
  subject_code: string;
  grade_point: number;
  grade_letter: string;
  semester: string;
}

export interface SubjectGradePayload {
  subject_name: string;
  subject_code: string;
  grade_point: number;
  grade_letter: string;
  semester: string;
}

export interface MemberProfile {
  user_id: string;
  email?: string | null;
  role?: UserRole | null;
  is_active?: boolean | null;
  full_name: string;
  student_id: string | null;
  major: string | null;
  cohort: string | null;
  phone: string | null;
  track: MemberTrack;
  cpa: number | null;
  updated_at: string;
}

export interface MemberProfileSelfUpdate {
  full_name?: string;
  student_id?: string | null;
  major?: string | null;
  cohort?: string | null;
  phone?: string | null;
  cpa?: number | null;
}

export interface AdminMember {
  id: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  profile: MemberProfile | null;
  subject_grades: SubjectGrade[];
}

export interface AdminMemberCreate {
  email: string;
  password: string;
  role: UserRole;
  is_active: boolean;
  full_name: string;
  student_id?: string | null;
  major?: string | null;
  cohort?: string | null;
  phone?: string | null;
  track: MemberTrack;
  cpa?: number | null;
}

export interface AdminMemberUpdate {
  email?: string;
  password?: string;
  role?: UserRole;
  is_active?: boolean;
  full_name?: string;
  student_id?: string | null;
  major?: string | null;
  cohort?: string | null;
  phone?: string | null;
  track?: MemberTrack;
  cpa?: number | null;
}

export interface Checkin {
  id: string;
  user_id: string;
  checkin_date: string;
  checkin_time: string;
  photo_url: string;
  note: string | null;
}

export interface AdminCheckin extends Checkin {
  member_email: string | null;
  member_full_name: string | null;
  member_student_id: string | null;
  member_track: MemberTrack | null;
}

export interface CourseMemberSummary {
  user_id: string;
  email: string;
  full_name: string | null;
  student_id: string | null;
  track: MemberTrack | null;
  enrolled_at: string;
}

export interface Course {
  id: string;
  title: string;
  description: string | null;
  track: CourseTrack;
  instructor: string | null;
  start_date: string | null;
  end_date: string | null;
  status: CourseStatus;
  enrolled_count: number;
}

export interface CourseDetail extends Course {
  members: CourseMemberSummary[];
}

export interface MemberCourse {
  id: string;
  title: string;
  description: string | null;
  track: CourseTrack;
  instructor: string | null;
  start_date: string | null;
  end_date: string | null;
  status: CourseStatus;
  enrolled_at: string;
}

export interface CoursePayload {
  title: string;
  description?: string | null;
  track: CourseTrack;
  instructor?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  status: CourseStatus;
}

export interface EventPhoto {
  id: string;
  event_id: string;
  image_url: string;
  caption: string | null;
  created_at: string;
}

export interface LabEvent {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  is_public: boolean;
  created_at: string;
  photos: EventPhoto[];
}

export interface EventPayload {
  title: string;
  description?: string | null;
  event_date: string;
  is_public: boolean;
}

export interface Alumni {
  id: string;
  full_name: string;
  student_id: string | null;
  cohort: string | null;
  track: AlumniTrack;
  graduation_year: number | null;
  current_company: string | null;
  position: string | null;
  contact_info: string | null;
  note: string | null;
}

export interface AlumniPayload {
  full_name: string;
  student_id?: string | null;
  cohort?: string | null;
  track: AlumniTrack;
  graduation_year?: number | null;
  current_company?: string | null;
  position?: string | null;
  contact_info?: string | null;
  note?: string | null;
}
