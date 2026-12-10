import type { CourseStatus } from '../types';

export function TrackBadge({ track }: { track: string | null | undefined }) {
  const value = track || 'Unassigned';
  const styles: Record<string, string> = {
    Analog: 'bg-amber-50 text-amber-800 border-amber-200',
    Digital: 'bg-blue-50 text-blue-800 border-blue-200',
    General: 'bg-teal-50 text-teal-800 border-teal-200',
    Unassigned: 'bg-slate-100 text-slate-600 border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        styles[value] || styles.Unassigned
      }`}
    >
      {value}
    </span>
  );
}

export function CourseStatusBadge({ status }: { status: CourseStatus }) {
  const config: Record<CourseStatus, { label: string; cls: string }> = {
    upcoming: { label: 'Sắp diễn ra', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
    ongoing: { label: 'Đang diễn ra', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    completed: { label: 'Đã hoàn thành', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  };
  const item = config[status];
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${item.cls}`}>
      {item.label}
    </span>
  );
}
