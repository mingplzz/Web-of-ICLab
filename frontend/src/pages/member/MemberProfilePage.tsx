import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit2,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { Modal } from '../../components/Modal';
import { TrackBadge } from '../../components/TrackBadge';
import { useAuth } from '../../hooks/useAuth';
import { extractApiError } from '../../services/apiClient';
import { memberService } from '../../services/memberService';
import type { MemberProfile, SubjectGrade, SubjectGradePayload } from '../../types';

const emptyGradeForm: SubjectGradePayload = {
  subject_code: '',
  subject_name: '',
  grade_point: 3.5,
  grade_letter: 'A',
  semester: '',
};

export function MemberProfilePage() {
  const { updateStoredUser } = useAuth();
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [grades, setGrades] = useState<SubjectGrade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Profile form fields
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [major, setMajor] = useState('');
  const [cohort, setCohort] = useState('');
  const [phone, setPhone] = useState('');
  const [cpa, setCpa] = useState('');

  // Grade modal state
  const [gradeModalOpen, setGradeModalOpen] = useState(false);
  const [editingGrade, setEditingGrade] = useState<SubjectGrade | null>(null);
  const [gradeForm, setGradeForm] = useState<SubjectGradePayload>(emptyGradeForm);
  const [savingGrade, setSavingGrade] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);

  // Delete grade confirm state
  const [deletingGrade, setDeletingGrade] = useState<SubjectGrade | null>(null);
  const [deletingLoading, setDeletingLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prof, gradeList] = await Promise.all([
        memberService.getProfile(),
        memberService.getGrades(),
      ]);
      setProfile(prof);
      setGrades(gradeList);
      setFullName(prof.full_name || '');
      setStudentId(prof.student_id || '');
      setMajor(prof.major || '');
      setCohort(prof.cohort || '');
      setPhone(prof.phone || '');
      setCpa(prof.cpa !== null && prof.cpa !== undefined ? String(prof.cpa) : '');
    } catch (err) {
      setError(extractApiError(err, 'Không thể tải thông tin hồ sơ.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setError(null);
    setProfileMsg(null);
    try {
      const parsedCpa = cpa.trim() === '' ? null : Number(cpa);
      const updated = await memberService.updateProfile({
        full_name: fullName.trim(),
        student_id: studentId.trim() || null,
        major: major.trim() || null,
        cohort: cohort.trim() || null,
        phone: phone.trim() || null,
        cpa: parsedCpa,
      });
      setProfile(updated);
      updateStoredUser({
        full_name: updated.full_name,
        student_id: updated.student_id,
      });
      setProfileMsg('Cập nhật hồ sơ cá nhân thành công.');
    } catch (err) {
      setError(extractApiError(err, 'Cập nhật hồ sơ thất bại.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const openAddGrade = () => {
    setEditingGrade(null);
    setGradeForm(emptyGradeForm);
    setGradeError(null);
    setGradeModalOpen(true);
  };

  const openEditGrade = (grade: SubjectGrade) => {
    setEditingGrade(grade);
    setGradeForm({
      subject_code: grade.subject_code,
      subject_name: grade.subject_name,
      grade_point: grade.grade_point,
      grade_letter: grade.grade_letter,
      semester: grade.semester,
    });
    setGradeError(null);
    setGradeModalOpen(true);
  };

  const handleSaveGrade = async (e: FormEvent) => {
    e.preventDefault();
    setSavingGrade(true);
    setGradeError(null);
    try {
      if (editingGrade) {
        await memberService.updateGrade(editingGrade.id, gradeForm);
      } else {
        await memberService.createGrade(gradeForm);
      }
      setGradeModalOpen(false);
      const updatedGrades = await memberService.getGrades();
      setGrades(updatedGrades);
    } catch (err) {
      setGradeError(extractApiError(err, 'Không thể lưu điểm môn học.'));
    } finally {
      setSavingGrade(false);
    }
  };

  const handleDeleteGrade = async () => {
    if (!deletingGrade) return;
    setDeletingLoading(true);
    try {
      await memberService.deleteGrade(deletingGrade.id);
      setGrades((prev) => prev.filter((g) => g.id !== deletingGrade.id));
      setDeletingGrade(null);
    } catch (err) {
      setError(extractApiError(err, 'Không thể xóa điểm môn học.'));
    } finally {
      setDeletingLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-lab-950">Hồ sơ &amp; Điểm chuyên ngành</h1>
          <p className="mt-1 text-sm text-slate-500">
            Cập nhật thông tin sinh viên và bảng điểm các học phần chuyên ngành Thiết kế Vi mạch.
          </p>
        </div>
        {profile && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Hướng nghiên cứu:</span>
            <TrackBadge track={profile.track} />
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Profile Form */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-lg font-semibold text-slate-900">Thông tin cá nhân</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700">Họ và tên *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-lab-600 focus:outline-none focus:ring-2 focus:ring-lab-600/20"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">MSSV</label>
            <input
              type="text"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="VD: 20221234"
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-lab-600 focus:outline-none focus:ring-2 focus:ring-lab-600/20"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Chuyên ngành</label>
            <input
              type="text"
              value={major}
              onChange={(e) => setMajor(e.target.value)}
              placeholder="VD: Kỹ thuật Điện tử - Viễn thông"
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-lab-600 focus:outline-none focus:ring-2 focus:ring-lab-600/20"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Khóa (Cohort)</label>
            <input
              type="text"
              value={cohort}
              onChange={(e) => setCohort(e.target.value)}
              placeholder="VD: K67"
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-lab-600 focus:outline-none focus:ring-2 focus:ring-lab-600/20"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Số điện thoại</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="09xxxxxxxx"
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-lab-600 focus:outline-none focus:ring-2 focus:ring-lab-600/20"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">CPA (thang 4.0)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="4"
              value={cpa}
              onChange={(e) => setCpa(e.target.value)}
              placeholder="3.50"
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-lab-600 focus:outline-none focus:ring-2 focus:ring-lab-600/20"
            />
          </div>
        </div>

        {profileMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{profileMsg}</span>
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 rounded-xl bg-lab-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-lab-900 disabled:opacity-50"
          >
            {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Lưu thay đổi
          </button>
        </div>
      </form>

      {/* Subject Grades Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Điểm các môn chuyên ngành</h2>
            <p className="text-xs text-slate-500">Tổng số môn đã nhập: {grades.length}</p>
          </div>
          <button
            type="button"
            onClick={openAddGrade}
            className="inline-flex items-center gap-1.5 rounded-xl bg-lab-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-lab-800"
          >
            <Plus className="h-4 w-4" />
            Thêm môn học
          </button>
        </div>

        {grades.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Chưa có điểm môn chuyên ngành nào. Hãy bấm &ldquo;Thêm môn học&rdquo; để cập nhật.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Mã môn</th>
                  <th className="px-4 py-3">Tên môn học</th>
                  <th className="px-4 py-3">Học kỳ</th>
                  <th className="px-4 py-3">Điểm số</th>
                  <th className="px-4 py-3">Điểm chữ</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {grades.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-semibold text-lab-900">
                      {g.subject_code}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">{g.subject_name}</td>
                    <td className="px-4 py-3 text-slate-600">{g.semester}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {g.grade_point.toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-md bg-lab-50 px-2 py-0.5 font-semibold text-lab-800">
                        {g.grade_letter}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditGrade(g)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-lab-700"
                          title="Chỉnh sửa"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingGrade(g)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                          title="Xóa"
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

      {/* Add/Edit Grade Modal */}
      <Modal
        open={gradeModalOpen}
        onClose={() => setGradeModalOpen(false)}
        title={editingGrade ? 'Cập nhật điểm môn học' : 'Thêm điểm môn chuyên ngành'}
      >
        <form onSubmit={handleSaveGrade} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700">Mã môn *</label>
              <input
                type="text"
                required
                value={gradeForm.subject_code}
                onChange={(e) => setGradeForm({ ...gradeForm, subject_code: e.target.value })}
                placeholder="VD: ET4230"
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Học kỳ *</label>
              <input
                type="text"
                required
                value={gradeForm.semester}
                onChange={(e) => setGradeForm({ ...gradeForm, semester: e.target.value })}
                placeholder="VD: 2025.1"
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Tên môn học *</label>
            <input
              type="text"
              required
              value={gradeForm.subject_name}
              onChange={(e) => setGradeForm({ ...gradeForm, subject_name: e.target.value })}
              placeholder="VD: Thiết kế Vi mạch Tương tự"
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700">Điểm hệ 4.0 *</label>
              <input
                type="number"
                required
                step="0.1"
                min="0"
                max="4"
                value={gradeForm.grade_point}
                onChange={(e) =>
                  setGradeForm({ ...gradeForm, grade_point: Number(e.target.value) })
                }
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Điểm chữ *</label>
              <input
                type="text"
                required
                value={gradeForm.grade_letter}
                onChange={(e) => setGradeForm({ ...gradeForm, grade_letter: e.target.value })}
                placeholder="A+, A, B+..."
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {gradeError && (
            <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{gradeError}</p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setGradeModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={savingGrade}
              className="inline-flex items-center gap-2 rounded-xl bg-lab-800 px-4 py-2 text-sm font-semibold text-white hover:bg-lab-900 disabled:opacity-50"
            >
              {savingGrade && <Loader2 className="h-4 w-4 animate-spin" />}
              Lưu điểm
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingGrade)}
        onClose={() => setDeletingGrade(null)}
        onConfirm={handleDeleteGrade}
        loading={deletingLoading}
        title="Xóa điểm môn học"
        description={`Bạn có chắc muốn xóa môn "${deletingGrade?.subject_name}" (${deletingGrade?.subject_code}) không?`}
      />
    </div>
  );
}
