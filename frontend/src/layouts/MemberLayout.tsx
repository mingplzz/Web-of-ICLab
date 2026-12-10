import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  Camera,
  Cpu,
  LogOut,
  Menu,
  Shield,
  UserCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { TrackBadge } from '../components/TrackBadge';

const memberNavItems = [
  { to: '/member/checkins', label: 'Điểm danh hằng ngày', icon: Camera },
  { to: '/member/profile', label: 'Hồ sơ & Điểm số', icon: UserCircle },
  { to: '/member/courses', label: 'Khóa học của tôi', icon: BookOpen },
  { to: '/member/events', label: 'Hoạt động Lab', icon: CalendarDays },
];

export function MemberLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-lab-950 text-white">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lab-600/30 text-sky-300 ring-1 ring-sky-400/30">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-wide text-white">IC DESIGN LAB</p>
            <p className="text-xs text-sky-300/80">Cổng Thành viên</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="border-b border-white/10 px-5 py-4">
        <p className="truncate text-sm font-semibold text-white">
          {user?.full_name || user?.email}
        </p>
        <p className="mt-0.5 truncate text-xs text-slate-400">{user?.email}</p>
        <div className="mt-2.5 flex items-center gap-2">
          <TrackBadge track={user?.track} />
          {user?.student_id && (
            <span className="text-xs font-mono text-slate-300">{user.student_id}</span>
          )}
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {memberNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-lab-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </NavLink>
          );
        })}

        {user?.role === 'admin' && (
          <button
            type="button"
            onClick={() => navigate('/admin/members')}
            className="mt-4 flex w-full items-center gap-3 rounded-xl border border-sky-400/20 bg-sky-500/10 px-3.5 py-2.5 text-sm font-medium text-sky-200 transition hover:bg-sky-500/20"
          >
            <Shield className="h-4 w-4 shrink-0" />
            Chuyển sang Quản trị
          </button>
        )}
      </nav>

      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-red-500/15 hover:text-red-200"
        >
          <LogOut className="h-4 w-4" />
          Đăng xuất
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:fixed lg:inset-y-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <div className="h-full w-64" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Mở menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold text-lab-950">IC DESIGN LAB</span>
          <div className="w-9" />
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
