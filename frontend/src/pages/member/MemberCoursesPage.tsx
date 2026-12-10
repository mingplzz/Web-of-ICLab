import { useEffect, useState } from 'react';
import { AlertCircle, BookOpen, Calendar, User } from 'lucide-react';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { CourseStatusBadge, TrackBadge } from '../../components/TrackBadge';
import { extractApiError } from '../../services/apiClient';
import { memberService } from '../../services/memberService';
import type { MemberCourse } from '../../types';

export function MemberCoursesPage() {
  const [courses, setCourses] = useState<MemberCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    memberService
      .getCourses()
      .then((data) => {
        if (active) setCourses(data);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Không thể tải danh sách khóa học.'));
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
        <h1 className="text-2xl font-bold text-lab-950">Khóa học Training của tôi</h1>
        <p className="mt-1 text-sm text-slate-500">
          Danh sách các khóa đào tạo nội bộ bạn đã được Ban quản lý Lab ghi danh.
        </p>
      </div>

      {loading && <LoadingSpinner />}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && courses.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-600">
            Bạn chưa được ghi danh vào khóa training nào.
          </p>
        </div>
      )}

      {!loading && !error && courses.length > 0 && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {courses.map((course) => (
            <div
              key={course.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <TrackBadge track={course.track} />
                  <CourseStatusBadge status={course.status} />
                </div>
                <h3 className="mt-3 text-lg font-bold text-lab-950">{course.title}</h3>
                {course.description && (
                  <p className="mt-2 whitespace-pre-line text-sm text-slate-600">
                    {course.description}
                  </p>
                )}
              </div>

              <div className="mt-5 space-y-1.5 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
                {course.instructor && (
                  <div className="flex items-center gap-2">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    <span>Giảng viên / Mentor: {course.instructor}</span>
                  </div>
                )}
                {(course.start_date || course.end_date) && (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      Thời gian: {course.start_date || '—'} → {course.end_date || '—'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
