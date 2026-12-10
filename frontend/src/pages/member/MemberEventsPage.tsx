import { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { EventGallery } from '../../components/EventGallery';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { extractApiError } from '../../services/apiClient';
import { publicService } from '../../services/publicService';
import type { LabEvent } from '../../types';

export function MemberEventsPage() {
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
        if (active) setError(extractApiError(err, 'Không thể tải danh sách sự kiện.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-lab-950">Hoạt động &amp; Sự kiện Lab</h1>
        <p className="mt-1 text-sm text-slate-500">
          Khoảnh khắc và sự kiện chung của IC Design Lab. Bấm vào ảnh để phóng to.
        </p>
      </div>

      {loading && <LoadingSpinner />}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && <EventGallery events={events} />}
    </div>
  );
}
