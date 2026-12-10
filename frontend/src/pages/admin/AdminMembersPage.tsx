import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  Edit2,
  Loader2,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { Modal } from '../../components/Modal';
import { TrackBadge } from '../../components/TrackBadge';
import { extractApiError } from '../../services/apiClient';
import { adminService } from '../../services/adminService';
import type {
  AdminMember,
  AdminMemberCreate,
  AdminMemberUpdate,
  MemberTrack,
  UserRole,
} from '../../types';

type TrackFilter = 'ALL' | MemberTrack;

interface MemberFormState {
  email: string;
  password: string;
  role: UserRole;
  is_active: boolean;
  full_name: string;
  student_id: string;
  major: string;
  cohort: string;
  phone: string;
  track: MemberTrack;
  cpa: string;
}

const initialFormState: MemberFormState = {
  email: '',
  password: '',
  role: 'member',
  is_active: true,
  full_name: '',
  student_id: '',
  major: '',
  cohort: '',
  phone: '',
  track: 'Unassigned',
  cpa: '',
};

export function AdminMembersPage() {
  const [members, setMembers] = useState<AdminMember[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [trackFilter, setTrackFilter] = useState<TrackFilter>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<AdminMember | null>(null);
  const [form, setForm] = useState<MemberFormState>(initialFormState);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [gradesMember, setGradesMember] = useState<AdminMember | null>(null);
  const [deletingMember, setDeletingMember] = useState<AdminMember | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.listMembers({
        track: trackFilter === 'ALL' ? undefined : trackFilter,
        search: appliedSearch || undefined,
        page: 1,
        page_size: 100,
      });
      setMembers(res.data);
      setTotal(res.meta.total);
    } catch (err) {
      setError(extractApiError(err, 'Không thể tải danh sách thành viên.'));
    } finally {
      setLoading(false);
    }
  }, [trackFilter, appliedSearch]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setAppliedSearch(searchInput.trim());
  };

  const openCreateModal = () => {
    setEditingMember(null);
    setForm(initialFormState);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (member: AdminMember) => {
    setEditingMember(member);
    setForm({
      email: member.email,
      password: '',
      role: member.role,
      is_active: member.is_active,
      full_name: member.profile?.full_name || '',
      student_id: member.profile?.student_id || '',
      major: member.profile?.major || '',
      cohort: member.profile?.cohort || '',
      phone: member.profile?.phone || '',
      track: member.profile?.track || 'Unassigned',
      cpa:
        member.profile?.cpa !== null && member.profile?.cpa !== undefined
          ? String(member.profile.cpa)
          : '',
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const parsedCpa = form.cpa.trim() === '' ? null : Number(form.cpa);
      if (editingMember) {
        const payload: AdminMemberUpdate = {
          email: form.email.trim(),
          role: form.role,
          is_active: form.is_active,
          full_name: form.full_name.trim(),
          student_id: form.student_id.trim() || null,
          major: form.major.trim() || null,
          cohort: form.cohort.trim() || null,
          phone: form.phone.trim() || null,
          track: form.track,
          cpa: parsedCpa,
        };
        if (form.password.trim()) {
          payload.password = form.password.trim();
        }
        await adminService.updateMember(editingMember.id, payload);
      } else {
        const payload: AdminMemberCreate = {
          email: form.email.trim(),
          password: form.password,
          role: form.role,
          is_active: form.is_active,
          full_name: form.full_name.trim(),
          student_id: form.student_id.trim() || null,
          major: form.major.trim() || null,
          cohort: form.cohort.trim() || null,
          phone: form.phone.trim() || null,
          track: form.track,
          cpa: parsedCpa,
        };
        await adminService.createMember(payload);
      }
      setFormOpen(false);
      await loadMembers();
    } catch (err) {
      setFormError(extractApiError(err, 'Không thể lưu thông tin thành viên.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingMember) return;
    setDeleting(true);
    try {
      await adminService.deleteMember(deletingMember.id);
      setDeletingMember(null);
      await loadMembers();
    } catch (err) {
      setError(extractApiError(err, 'Không thể xóa tài khoản.'));
      setDeletingMember(null);
    } finally {
      setDeleting(false);
    }
  };

  const analogCount = members.filter((m) => m.profile?.track === 'Analog').length;
  const digitalCount = members.filter((m) => m.profile?.track === 'Digital').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-lab-950">Tổng quan &amp; Quản lý Thành viên</h1>
          <p className="mt-1 text-sm text-slate-500">
            Cấp phát tài khoản nội bộ, phân hướng nghiên cứu Analog/Digital và theo dõi học lực.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-lab-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-lab-900"
        >
          <Plus className="h-4 w-4" />
          Cấp tài khoản mới
        </button>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Tổng số thành viên
            </span>
            <Users className="h-5 w-5 text-lab-700" />
          </div>
          <p className="mt-2 text-3xl font-bold text-lab-950">{total}</p>
        </div>
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-5 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-800">
            Hướng Analog (trong kết quả)
          </span>
          <p className="mt-2 text-3xl font-bold text-amber-900">{analogCount}</p>
        </div>
        <div className="rounded-2xl border border-blue-200/80 bg-blue-50/40 p-5 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-800">
            Hướng Digital (trong kết quả)
          </span>
          <p className="mt-2 text-3xl font-bold text-blue-900">{digitalCount}</p>
        </div>
      </div>

      {/* Filter Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: 'ALL', label: 'Tất cả' },
              { key: 'Analog', label: 'Analog' },
              { key: 'Digital', label: 'Digital' },
              { key: 'Unassigned', label: 'Chưa phân hướng' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setTrackFilter(tab.key)}
              className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                trackFilter === tab.key
                  ? 'bg-lab-800 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="flex w-full gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm tên, MSSV, email..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-lab-600 focus:outline-none focus:ring-2 focus:ring-lab-600/20"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Tìm
          </button>
        </form>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Members Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <LoadingSpinner />
        ) : members.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">
            Không tìm thấy thành viên nào phù hợp bộ lọc.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3.5">Thành viên</th>
                  <th className="px-4 py-3.5">MSSV / Khóa</th>
                  <th className="px-4 py-3.5">Hướng</th>
                  <th className="px-4 py-3.5">CPA</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5">Điểm môn</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">
                        {m.profile?.full_name || '(Chưa cập nhật)'}
                      </p>
                      <p className="text-xs text-slate-500">{m.email}</p>
                      {m.role === 'admin' && (
                        <span className="mt-1 inline-block rounded bg-lab-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-lab-800">
                          Admin
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-mono text-xs font-semibold text-slate-800">
                        {m.profile?.student_id || '—'}
                      </p>
                      <p className="text-xs text-slate-500">{m.profile?.cohort || '—'}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <TrackBadge track={m.profile?.track} />
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-800">
                      {m.profile?.cpa !== null && m.profile?.cpa !== undefined
                        ? m.profile.cpa.toFixed(2)
                        : '—'}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          m.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {m.is_active ? 'Hoạt động' : 'Đã khóa'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => setGradesMember(m)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-lab-800 hover:bg-lab-50"
                      >
                        <BookOpenCheck className="h-3.5 w-3.5" />
                        {m.subject_grades.length} môn
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(m)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-lab-700"
                          title="Chỉnh sửa"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingMember(m)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                          title="Xóa tài khoản"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Member Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingMember ? 'Chỉnh sửa thành viên' : 'Cấp tài khoản thành viên mới'}
        subtitle={
          editingMember
            ? 'Cập nhật thông tin hồ sơ, hướng nghiên cứu, trạng thái hoặc reset mật khẩu.'
            : 'Tạo tài khoản đăng nhập cùng hồ sơ ban đầu cho thành viên Lab.'
        }
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {editingMember ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu *'}
              </label>
              <input
                type="password"
                required={!editingMember}
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Tối thiểu 6 ký tự"
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Họ và tên *</label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">MSSV</label>
              <input
                type="text"
                value={form.student_id}
                onChange={(e) => setForm({ ...form, student_id: e.target.value })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Hướng nghiên cứu</label>
              <select
                value={form.track}
                onChange={(e) => setForm({ ...form, track: e.target.value as MemberTrack })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="Unassigned">Unassigned (Chưa phân hướng)</option>
                <option value="Analog">Analog</option>
                <option value="Digital">Digital</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Vai trò</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="member">Member (Thành viên)</option>
                <option value="admin">Admin (Quản trị viên)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Khóa (Cohort)</label>
              <input
                type="text"
                value={form.cohort}
                onChange={(e) => setForm({ ...form, cohort: e.target.value })}
                placeholder="VD: K67"
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Chuyên ngành</label>
              <input
                type="text"
                value={form.major}
                onChange={(e) => setForm({ ...form, major: e.target.value })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Số điện thoại</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">CPA (0 - 4.0)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="4"
                value={form.cpa}
                onChange={(e) => setForm({ ...form, cpa: e.target.value })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 pt-1 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-lab-700"
            />
            Tài khoản đang hoạt động (cho phép đăng nhập)
          </label>

          {formError && (
            <p className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{formError}</p>
          )}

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
              className="inline-flex items-center gap-2 rounded-xl bg-lab-800 px-5 py-2 text-sm font-semibold text-white hover:bg-lab-900 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingMember ? 'Cập nhật' : 'Tạo tài khoản'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Member Subject Grades Modal */}
      <Modal
        open={Boolean(gradesMember)}
        onClose={() => setGradesMember(null)}
        title={`Bảng điểm chuyên ngành — ${gradesMember?.profile?.full_name || gradesMember?.email}`}
        subtitle={`MSSV: ${gradesMember?.profile?.student_id || '—'} • CPA: ${
          gradesMember?.profile?.cpa !== null && gradesMember?.profile?.cpa !== undefined
            ? gradesMember.profile.cpa.toFixed(2)
            : '—'
        }`}
        maxWidthClass="max-w-2xl"
      >
        {gradesMember && gradesMember.subject_grades.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Thành viên này chưa nhập điểm môn chuyên ngành nào.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                  <th className="px-3 py-2.5">Mã môn</th>
                  <th className="px-3 py-2.5">Tên môn</th>
                  <th className="px-3 py-2.5">Học kỳ</th>
                  <th className="px-3 py-2.5">Điểm số</th>
                  <th className="px-3 py-2.5">Điểm chữ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {gradesMember?.subject_grades.map((g) => (
                  <tr key={g.id}>
                    <td className="px-3 py-2.5 font-mono font-semibold text-lab-900">
                      {g.subject_code}
                    </td>
                    <td className="px-3 py-2.5 text-slate-800">{g.subject_name}</td>
                    <td className="px-3 py-2.5 text-slate-600">{g.semester}</td>
                    <td className="px-3 py-2.5 font-semibold">{g.grade_point.toFixed(2)}</td>
                    <td className="px-3 py-2.5 font-semibold text-lab-800">{g.grade_letter}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingMember)}
        onClose={() => setDeletingMember(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Xóa tài khoản thành viên"
        description={`Bạn có chắc chắn muốn xóa tài khoản "${
          deletingMember?.profile?.full_name || deletingMember?.email
        }"? Toàn bộ hồ sơ, điểm chuyên ngành và lịch sử check-in của người này cũng sẽ bị xóa.`}
      />
    </div>
  );
}
