import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Calendar, Clock, Filter, RotateCcw } from 'lucide-react';
import { ImageLightbox, type LightboxImage } from '../../components/ImageLightbox';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { TrackBadge } from '../../components/TrackBadge';
import { extractApiError } from '../../services/apiClient';
import { adminService } from '../../services/adminService';
import type { AdminCheckin, AdminMember, MemberTrack } from '../../types';

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function AdminCheckinsPage() {
  const [checkins, setCheckins] = useState<AdminCheckin[]>([]);
  const [members, setMembers] = useState<AdminMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [checkinDate, setCheckinDate] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [track, setTrack] = useState<'' | MemberTrack>('');

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    adminService
      .listMembers({ page: 1, page_size: 100 })
      .then((res) => setMembers(res.data))
      .catch(() => {});
  }, []);

  const loadCheckins = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.listCheckins({
        checkin_date: checkinDate || undefined,
        user_id: selectedUserId || undefined,
        track: track || undefined,
        page: 1,
        page_size: 60,
      });
      setCheckins(res.data);
    } catch (err) {
      setError(extractApiError(err, 'Không thể tải danh sách điểm danh.'));
    } finally {
      setLoading(false);
    }
  }, [checkinDate, selectedUserId, track]);

  useEffect(() => {
    loadCheckins();
  }, [loadCheckins]);

  const resetFilters = () => {
    setCheckinDate('');
    setSelectedUserId('');
    setTrack('');
  };

  const lightboxImages: LightboxImage[] = checkins.map((c) => ({
    url: c.photo_url,
    caption: `${c.member_full_name || c.member_email || 'Thành viên'}${
      c.note ? ` — ${c.note}` : ''
    }`,
    meta: formatTime(c.checkin_time),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-lab-950">Theo dõi Điểm danh Lab</h1>
        <p className="mt-1 text-sm text-slate-500">
          Kiểm tra ảnh check-in hằng ngày theo ngày, thành viên hoặc hướng nghiên cứu.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Calendar className="h-3.5 w-3.5" />
            Ngày điểm danh
          </label>
          <input
            type="date"
            value={checkinDate}
            onChange={(e) => setCheckinDate(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Filter className="h-3.5 w-3.5" />
            Thành viên
          </label>
          <select
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Tất cả thành viên</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.profile?.full_name || m.email}
                {m.profile?.student_id ? ` (${m.profile.student_id})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Hướng nghiên cứu</label>
          <select
            value={track}
            onChange={(e) => setTrack(e.target.value as '' | MemberTrack)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Tất cả hướng</option>
            <option value="Analog">Analog</option>
            <option value="Digital">Digital</option>
            <option value="Unassigned">Unassigned</option>
          </select>
        </div>

        <div className="flex items-end">
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="h-4 w-4" />
            Xóa bộ lọc
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : checkins.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center text-sm text-slate-500">
          Không có bản ghi điểm danh nào phù hợp bộ lọc.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {checkins.map((item, idx) => (
            <div
              key={item.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
            >
              <button
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className="block aspect-[4/3] w-full overflow-hidden bg-slate-100"
              >
                <img
                  src={item.photo_url}
                  alt={item.member_full_name || 'Check-in'}
                  loading="lazy"
                  className="h-full w-full object-cover transition hover:scale-105"
                />
              </button>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {item.member_full_name || item.member_email}
                    </p>
                    {item.member_student_id && (
                      <p className="font-mono text-xs text-slate-500">{item.member_student_id}</p>
                    )}
                  </div>
                  <TrackBadge track={item.member_track} />
                </div>

                <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-lab-800">
                  <Clock className="h-3.5 w-3.5" />
                  {formatTime(item.checkin_time)}
                </div>

                {item.note && <p className="mt-1.5 text-xs text-slate-600">{item.note}</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      <ImageLightbox
        images={lightboxImages}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}
