import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  Calendar,
  Edit2,
  Loader2,
  Plus,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { Modal } from '../../components/Modal';
import { CourseStatusBadge, TrackBadge } from '../../components/TrackBadge';
import { extractApiError } from '../../services/apiClient';
import { adminService } from '../../services/adminService';
import type {
  AdminMember,
  Course,
  CourseDetail,
  CoursePayload,
  CourseStatus,
  CourseTrack,
} from '../../types';

const emptyCourse: CoursePayload = {
  title: '',
  description: '',
  track: 'General',
  instructor: '',
  start_date: '',
  end_date: '',
  status: 'upcoming',
};

export function AdminCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Course form modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [form, setForm] = useState<CoursePayload>(emptyCourse);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Delete course
  const [deletingCourse, setDeletingCourse] = useState<Course | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Manage members modal
  const [courseDetail, setCourseDetail] = useState<CourseDetail | null>(null);
  const [allMembers, setAllMembers] = useState<AdminMember[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [selectedToAdd, setSelectedToAdd] = useState<string[]>([]);
  const [enrolling, setEnrolling] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.listCourses({ page: 1, page_size: 100 });
      setCourses(res.data);
    } catch (err) {
      setError(extractApiError(err, 'Không thể tải danh sách khóa học.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const openCreate = () => {
    setEditingCourse(null);
    setForm(emptyCourse);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (course: Course) => {
    setEditingCourse(course);
    setForm({
      title: course.title,
      description: course.description || '',
      track: course.track,
      instructor: course.instructor || '',
      start_date: course.start_date || '',
      end_date: course.end_date || '',
      status: course.status,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleSaveCourse = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const payload: CoursePayload = {
        title: form.title.trim(),
        description: form.description?.trim() || null,
        track: form.track,
        instructor: form.instructor?.trim() || null,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        status: form.status,
      };
      if (editingCourse) {
        await adminService.updateCourse(editingCourse.id, payload);
      } else {
        await adminService.createCourse(payload);
      }
      setFormOpen(false);
      await loadCourses();
    } catch (err) {
      setFormError(extractApiError(err, 'Không thể lưu khóa học.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCourse = async () => {
    if (!deletingCourse) return;
    setDeleting(true);
    try {
      await adminService.deleteCourse(deletingCourse.id);
      setDeletingCourse(null);
      await loadCourses();
    } catch (err) {
      setError(extractApiError(err, 'Không thể xóa khóa học.'));
      setDeletingCourse(null);
    } finally {
      setDeleting(false);
    }
  };

  const openManageMembers = async (courseId: string) => {
    setLoadingDetail(true);
    setSelectedToAdd([]);
    setMemberSearch('');
    try {
      const [detail, membersRes] = await Promise.all([
        adminService.getCourse(courseId),
        adminService.listMembers({ page: 1, page_size: 100 }),
      ]);
      setCourseDetail(detail);
      setAllMembers(membersRes.data);
    } catch (err) {
      setError(extractApiError(err, 'Không thể tải danh sách học viên khóa học.'));
    } finally {
      setLoadingDetail(false);
    }
  };

  const toggleSelectMember = (userId: string) => {
    setSelectedToAdd((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
  };

  const handleEnrollSelected = async () => {
    if (!courseDetail || selectedToAdd.length === 0) return;
    setEnrolling(true);
    try {
      const updated = await adminService.enrollCourseMembers(courseDetail.id, selectedToAdd);
      setCourseDetail(updated);
      setSelectedToAdd([]);
      await loadCourses();
    } catch (err) {
      setError(extractApiError(err, 'Không thể thêm thành viên vào khóa học.'));
    } finally {
      setEnrolling(false);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!courseDetail) return;
    try {
      await adminService.removeCourseMember(courseDetail.id, userId);
      const updated = await adminService.getCourse(courseDetail.id);
      setCourseDetail(updated);
      await loadCourses();
    } catch (err) {
      setError(extractApiError(err, 'Không thể bớt thành viên khỏi khóa học.'));
    }
  };

  const enrolledIds = new Set(courseDetail?.members.map((m) => m.user_id) || []);
  const availableMembers = allMembers.filter((m) => {
    if (enrolledIds.has(m.id)) return false;
    if (!memberSearch.trim()) return true;
    const q = memberSearch.toLowerCase();
    return (
      (m.profile?.full_name || '').toLowerCase().includes(q) ||
      (m.profile?.student_id || '').toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-lab-950">Quản lý Khóa học Training</h1>
          <p className="mt-1 text-sm text-slate-500">
            Tổ chức các lớp đào tạo nội bộ Analog/Digital/General và phân công học viên.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-lab-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-lab-900"
        >
          <Plus className="h-4 w-4" />
          Tạo khóa học mới
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : courses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center text-sm text-slate-500">
          Chưa có khóa học training nào.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {courses.map((course) => (
            <div
              key={course.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <TrackBadge track={course.track} />
                    <CourseStatusBadge status={course.status} />
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(course)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-lab-700"
                      title="Sửa khóa học"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingCourse(course)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      title="Xóa khóa học"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <h3 className="mt-3 text-lg font-bold text-lab-950">{course.title}</h3>
                {course.description && (
                  <p className="mt-1.5 line-clamp-3 text-sm text-slate-600">{course.description}</p>
                )}

                <div className="mt-4 space-y-1 text-xs text-slate-500">
                  {course.instructor && <p>Giảng viên: {course.instructor}</p>}
                  {(course.start_date || course.end_date) && (
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      {course.start_date || '—'} → {course.end_date || '—'}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <Users className="h-4 w-4 text-lab-700" />
                  {course.enrolled_count} học viên
                </span>
                <button
                  type="button"
                  onClick={() => openManageMembers(course.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-lab-50 px-3 py-1.5 text-xs font-semibold text-lab-800 transition hover:bg-lab-100"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Quản lý học viên
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Course Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingCourse ? 'Chỉnh sửa khóa học' : 'Tạo khóa học Training mới'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveCourse} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Tên khóa học *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="VD: Thiết kế RTL với SystemVerilog"
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700">Hướng đào tạo</label>
              <select
                value={form.track}
                onChange={(e) => setForm({ ...form, track: e.target.value as CourseTrack })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="General">General</option>
                <option value="Analog">Analog</option>
                <option value="Digital">Digital</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Trạng thái</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as CourseStatus })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="upcoming">Sắp diễn ra (upcoming)</option>
                <option value="ongoing">Đang diễn ra (ongoing)</option>
                <option value="completed">Đã hoàn thành (completed)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Giảng viên / Mentor</label>
            <input
              type="text"
              value={form.instructor || ''}
              onChange={(e) => setForm({ ...form, instructor: e.target.value })}
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700">Ngày bắt đầu</label>
              <input
                type="date"
                value={form.start_date || ''}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Ngày kết thúc</label>
              <input
                type="date"
                value={form.end_date || ''}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Mô tả nội dung</label>
            <textarea
              rows={3}
              value={form.description || ''}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {formError && <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{formError}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-lab-800 px-4 py-2 text-sm font-semibold text-white hover:bg-lab-900 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Lưu khóa học
            </button>
          </div>
        </form>
      </Modal>

      {/* Manage Course Members Modal */}
      <Modal
        open={Boolean(courseDetail) || loadingDetail}
        onClose={() => setCourseDetail(null)}
        title={`Học viên khóa: ${courseDetail?.title || ''}`}
        subtitle="Chọn nhanh thành viên để thêm vào hoặc bớt khỏi khóa training."
        maxWidthClass="max-w-2xl"
      >
        {loadingDetail ? (
          <LoadingSpinner />
        ) : (
          courseDetail && (
            <div className="space-y-6">
              {/* Enrolled List */}
              <div>
                <h4 className="text-sm font-semibold text-slate-900">
                  Đã ghi danh ({courseDetail.members.length})
                </h4>
                {courseDetail.members.length === 0 ? (
                  <p className="mt-2 text-xs italic text-slate-500">
                    Chưa có thành viên nào trong khóa học này.
                  </p>
                ) : (
                  <div className="mt-2 max-h-48 space-y-2 overflow-y-auto pr-1">
                    {courseDetail.members.map((m) => (
                      <div
                        key={m.user_id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <div>
                            <p className="text-sm font-medium text-slate-900">
                              {m.full_name || m.email}
                            </p>
                            <p className="text-xs text-slate-500">
                              {m.student_id || m.email}
                            </p>
                          </div>
                          <TrackBadge track={m.track} />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(m.user_id)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          <UserMinus className="h-3.5 w-3.5" />
                          Bớt
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add Members */}
              <div className="border-t border-slate-200 pt-4">
                <h4 className="text-sm font-semibold text-slate-900">Thêm thành viên vào khóa</h4>
                <input
                  type="text"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Lọc theo tên, MSSV hoặc email..."
                  className="mt-2 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="mt-2 max-h-52 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 p-2">
                  {availableMembers.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">
                      Không còn thành viên nào để thêm.
                    </p>
                  ) : (
                    availableMembers.map((m) => (
                      <label
                        key={m.id}
                        className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 hover:bg-slate-50"
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={selectedToAdd.includes(m.id)}
                            onChange={() => toggleSelectMember(m.id)}
                            className="h-4 w-4 rounded border-slate-300 text-lab-700"
                          />
                          <div>
                            <p className="text-sm font-medium text-slate-800">
                              {m.profile?.full_name || m.email}
                            </p>
                            <p className="text-xs text-slate-500">
                              {m.profile?.student_id || m.email}
                            </p>
                          </div>
                        </div>
                        <TrackBadge track={m.profile?.track} />
                      </label>
                    ))
                  )}
                </div>

                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    disabled={selectedToAdd.length === 0 || enrolling}
                    onClick={handleEnrollSelected}
                    className="inline-flex items-center gap-2 rounded-xl bg-lab-800 px-4 py-2 text-sm font-semibold text-white hover:bg-lab-900 disabled:opacity-50"
                  >
                    {enrolling ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserPlus className="h-4 w-4" />
                    )}
                    Thêm {selectedToAdd.length > 0 ? `(${selectedToAdd.length}) ` : ''}thành viên
                  </button>
                </div>
              </div>
            </div>
          )
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingCourse)}
        onClose={() => setDeletingCourse(null)}
        onConfirm={handleDeleteCourse}
        loading={deleting}
        title="Xóa khóa học Training"
        description={`Bạn có chắc muốn xóa khóa "${deletingCourse?.title}" không?`}
      />
    </div>
  );
}
