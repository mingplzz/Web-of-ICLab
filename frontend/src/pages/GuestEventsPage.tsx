import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Cpu, LogIn } from 'lucide-react';
import { EventGallery } from '../components/EventGallery';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { extractApiError } from '../services/apiClient';
import { publicService } from '../services/publicService';
import type { LabEvent } from '../types';

export function GuestEventsPage() {
  const [events, setEvents] = useState<LabEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    publicService
      .getPublicEvents()
      .then((data) => {
        if (active) setEvents(data);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Không thể tải danh sách hoạt động Lab.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-lab-800/20 bg-lab-950 text-white shadow">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lab-600/30 text-sky-300 ring-1 ring-sky-400/30">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-wide">IC DESIGN LAB</h1>
              <p className="text-xs text-sky-300/80">Chế độ Khách — Thư viện Hoạt động</p>
            </div>
          </div>

          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-lab-950 shadow-sm transition hover:bg-sky-50"
          >
            <LogIn className="h-4 w-4" />
            Đăng nhập
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 rounded-2xl bg-gradient-to-r from-lab-900 to-lab-700 p-6 text-white shadow-md sm:p-8">
          <h2 className="text-2xl font-bold">Hoạt động &amp; Sự kiện IC Design Lab</h2>
          <p className="mt-2 max-w-2xl text-sm text-sky-100/90">
            Cập nhật các mốc hoạt động nghiên cứu, seminar chuyên đề, bảo vệ đồ án và giao lưu của
            nhóm nghiên cứu Thiết kế Vi mạch (Analog &amp; Digital). Bấm vào bất kỳ hình ảnh nào để
            xem phóng to.
          </p>
        </div>

        {loading && <LoadingSpinner label="Đang tải thư viện sự kiện..." />}

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && <EventGallery events={events} />}
      </main>
    </div>
  );
}
