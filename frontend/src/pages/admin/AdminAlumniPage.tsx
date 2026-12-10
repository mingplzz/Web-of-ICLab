import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { AlertCircle, Edit2, Loader2, Plus, Search, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { Modal } from '../../components/Modal';
import { TrackBadge } from '../../components/TrackBadge';
import { extractApiError } from '../../services/apiClient';
import { adminService } from '../../services/adminService';
import type { Alumni, AlumniPayload, AlumniTrack } from '../../types';

interface AlumniFormState {
  full_name: string;
  student_id: string;
  cohort: string;
  track: AlumniTrack;
  graduation_year: string;
  current_company: string;
  position: string;
  contact_info: string;
  note: string;
}

const emptyAlumniForm: AlumniFormState = {
  full_name: '',
  student_id: '',
  cohort: '',
  track: 'Analog',
  graduation_year: '',
  current_company: '',
  position: '',
  contact_info: '',
  note: '',
};

export function AdminAlumniPage() {
  const [alumniList, setAlumniList] = useState<Alumni[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [trackFilter, setTrackFilter] = useState<'ALL' | AlumniTrack>('ALL');
  const [cohortFilter, setCohortFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  // Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Alumni | null>(null);
  const [form, setForm] = useState<AlumniFormState>(emptyAlumniForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deletingAlumni, setDeletingAlumni] = useState<Alumni | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAlumni = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.listAlumni({
        track: trackFilter === 'ALL' ? undefined : trackFilter,
        cohort: cohortFilter.trim() || undefined,
        search: appliedSearch || undefined,
        page: 1,
        page_size: 100,
      });
      setAlumniList(res.data);
    } catch (err) {
      setError(extractApiError(err, 'Không thể tải danh sách cựu sinh viên.'));
    } finally {
      setLoading(false);
    }
  }, [trackFilter, cohortFilter, appliedSearch]);

  useEffect(() => {
    loadAlumni();
  }, [loadAlumni]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyAlumniForm);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (item: Alumni) => {
    setEditing(item);
    setForm({
      full_name: item.full_name,
      student_id: item.student_id || '',
      cohort: item.cohort || '',
      track: item.track,
      graduation_year: item.graduation_year ? String(item.graduation_year) : '',
      current_company: item.current_company || '',
      position: item.position || '',
      contact_info: item.contact_info || '',
      note: item.note || '',
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const payload: AlumniPayload = {
        full_name: form.full_name.trim(),
        student_id: form.student_id.trim() || null,
        cohort: form.cohort.trim() || null,
        track: form.track,
        graduation_year: form.graduation_year.trim() ? Number(form.graduation_year) : null,
        current_company: form.current_company.trim() || null,
        position: form.position.trim() || null,
        contact_info: form.contact_info.trim() || null,
        note: form.note.trim() || null,
      };
      if (editing) {
        await adminService.updateAlumni(editing.id, payload);
      } else {
        await adminService.createAlumni(payload);
      }
      setFormOpen(false);
      await loadAlumni();
    } catch (err) {
      setFormError(extractApiError(err, 'Không thể lưu thông tin cựu sinh viên.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingAlumni) return;
    setDeleting(true);
    try {
      await adminService.deleteAlumni(deletingAlumni.id);
      setDeletingAlumni(null);
      await loadAlumni();
    } catch (err) {
      setError(extractApiError(err, 'Không thể xóa cựu sinh viên.'));
      setDeletingAlumni(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-lab-950">Danh sách Cựu sinh viên (Alumni)</h1>
          <p className="mt-1 text-sm text-slate-500">
            Lưu trữ mạng lưới cựu sinh viên Lab theo hướng Analog/Digital, khóa và công ty hiện tại.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-lab-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-lab-900"
        >
          <Plus className="h-4 w-4" />
          Thêm cựu sinh viên
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          {(['ALL', 'Analog', 'Digital'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTrackFilter(t)}
              className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                trackFilter === t
                  ? 'bg-lab-800 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t === 'ALL' ? 'Tất cả' : t}
            </button>
          ))}
          <input
            type="text"
            value={cohortFilter}
            onChange={(e) => setCohortFilter(e.target.value)}
            placeholder="Lọc khóa (VD: K64)..."
            className="w-36 rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAppliedSearch(searchInput.trim());
          }}
          className="flex w-full gap-2 sm:w-auto"
        >
          <div className="relative flex-1 sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm tên, MSSV, công ty..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm"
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

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <LoadingSpinner />
        ) : alumniList.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">
            Chưa có dữ liệu cựu sinh viên phù hợp.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3.5">Họ tên &amp; MSSV</th>
                  <th className="px-4 py-3.5">Khóa / TN</th>
                  <th className="px-4 py-3.5">Hướng</th>
                  <th className="px-4 py-3.5">Công ty &amp; Vị trí</th>
                  <th className="px-4 py-3.5">Liên hệ</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alumniList.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{item.full_name}</p>
                      <p className="font-mono text-xs text-slate-500">{item.student_id || '—'}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-800">{item.cohort || '—'}</p>
                      <p className="text-xs text-slate-500">
                        {item.graduation_year ? `TN ${item.graduation_year}` : '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <TrackBadge track={item.track} />
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-800">{item.current_company || '—'}</p>
                      <p className="text-xs text-slate-500">{item.position || '—'}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {item.contact_info || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-lab-700"
                          title="Chỉnh sửa"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingAlumni(item)}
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

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Cập nhật cựu sinh viên' : 'Thêm cựu sinh viên mới'}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
              <label className="block text-sm font-medium text-slate-700">Hướng nghiên cứu *</label>
              <select
                value={form.track}
                onChange={(e) => setForm({ ...form, track: e.target.value as AlumniTrack })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="Analog">Analog</option>
                <option value="Digital">Digital</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Khóa (Cohort)</label>
              <input
                type="text"
                value={form.cohort}
                onChange={(e) => setForm({ ...form, cohort: e.target.value })}
                placeholder="VD: K63"
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Năm tốt nghiệp</label>
              <input
                type="number"
                min="1950"
                max="2100"
                value={form.graduation_year}
                onChange={(e) => setForm({ ...form, graduation_year: e.target.value })}
                placeholder="2024"
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Công ty hiện tại</label>
              <input
                type="text"
                value={form.current_company}
                onChange={(e) => setForm({ ...form, current_company: e.target.value })}
                placeholder="VD: Marvell, Renesas, Synopsys..."
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Vị trí công việc</label>
              <input
                type="text"
                value={form.position}
                onChange={(e) => setForm({ ...form, position: e.target.value })}
                placeholder="VD: Analog IC Design Engineer"
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Thông tin liên hệ</label>
              <input
                type="text"
                value={form.contact_info}
                onChange={(e) => setForm({ ...form, contact_info: e.target.value })}
                placeholder="Email / LinkedIn / SĐT"
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Ghi chú</label>
            <textarea
              rows={2}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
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
              Lưu thông tin
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingAlumni)}
        onClose={() => setDeletingAlumni(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Xóa cựu sinh viên"
        description={`Bạn có chắc muốn xóa "${deletingAlumni?.full_name}" khỏi danh sách cựu sinh viên?`}
      />
    </div>
  );
}
