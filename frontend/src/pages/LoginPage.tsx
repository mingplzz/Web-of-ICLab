import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  Mail,
  Server,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/authService';
import { extractApiError } from '../services/apiClient';

type BackendStatus = 'checking' | 'waking' | 'ready' | 'offline';

export function LoginPage() {
  const { isAuthenticated, user, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [slowLogin, setSlowLogin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [backendStatus, setBackendStatus] = useState<BackendStatus>('checking');

  useEffect(() => {
    let active = true;
    const coldStartTimer = window.setTimeout(() => {
      if (active) setBackendStatus((prev) => (prev === 'checking' ? 'waking' : prev));
    }, 1500);

    authService
      .checkHealth()
      .then(() => {
        if (active) setBackendStatus('ready');
      })
      .catch(() => {
        if (active) setBackendStatus('offline');
      })
      .finally(() => {
        window.clearTimeout(coldStartTimer);
      });

    return () => {
      active = false;
      window.clearTimeout(coldStartTimer);
    };
  }, []);

  if (isAuthenticated && user) {
    const dest = user.role === 'admin' ? '/admin/members' : '/member/checkins';
    return <Navigate to={dest} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    setSlowLogin(false);

    const slowTimer = window.setTimeout(() => {
      setSlowLogin(true);
    }, 2500);

    try {
      const res = await login({ email: email.trim(), password });
      const target = res.role === 'admin' ? '/admin/members' : '/member/checkins';
      navigate(target, { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.'));
    } finally {
      window.clearTimeout(slowTimer);
      setSubmitting(false);
      setSlowLogin(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-lab-950 via-lab-900 to-lab-800 flex flex-col justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        {/* Branding */}
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-sky-300 shadow-lg ring-1 ring-white/20 backdrop-blur">
            <Cpu className="h-8 w-8" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">
            IC Design Lab Portal
          </h1>
          <p className="mt-1.5 text-sm text-sky-200/80">
            Hệ thống Quản lý Nội bộ Phòng Thí nghiệm Thiết kế Vi mạch
          </p>
        </div>

        {/* Main Card */}
        <div className="rounded-2xl bg-white p-7 shadow-2xl ring-1 ring-slate-900/5 sm:p-8">
          {/* Render Cold Start Status */}
          {backendStatus === 'waking' && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-amber-600" />
              <div>
                <p className="font-semibold">Backend trên Render đang khởi động (Cold Start)</p>
                <p className="mt-0.5 text-amber-800/90">
                  Máy chủ có thể mất 20–50 giây để đánh thức sau thời gian ngủ đông. Bạn vẫn có thể
                  nhập thông tin đăng nhập ngay.
                </p>
              </div>
            </div>
          )}

          {backendStatus === 'ready' && (
            <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              Kết nối máy chủ Backend sẵn sàng
            </div>
          )}

          {backendStatus === 'offline' && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              <Server className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <p>
                Chưa kết nối được tới máy chủ Backend. Nếu hệ thống triển khai trên Render, hãy
                thử đăng nhập hoặc tải lại sau ít phút.
              </p>
            </div>
          )}

          <h2 className="text-lg font-semibold text-slate-900">Đăng nhập thành viên</h2>
          <p className="mt-1 text-xs text-slate-500">
            Sử dụng tài khoản nội bộ do Ban quản lý Lab cấp phát.
          </p>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                Email
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="member@iclab.edu.vn"
                  className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-lab-600 focus:outline-none focus:ring-2 focus:ring-lab-600/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                Mật khẩu
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-lab-600 focus:outline-none focus:ring-2 focus:ring-lab-600/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Hiện/ẩn mật khẩu"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {slowLogin && (
              <p className="text-xs text-amber-700">
                Đang chờ Backend trên Render phản hồi (cold start)... Vui lòng giữ nguyên trang.
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-lab-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-lab-900 focus:outline-none focus:ring-2 focus:ring-lab-600 focus:ring-offset-2 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang đăng nhập...
                </>
              ) : (
                'Đăng nhập'
              )}
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-3 font-medium text-slate-400">Hoặc</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/guest')}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-lab-700 bg-lab-50 px-4 py-2.5 text-sm font-semibold text-lab-900 transition hover:bg-lab-100"
          >
            <Globe className="h-4 w-4 text-lab-700" />
            Vào với tư cách Khách (Xem hoạt động Lab)
          </button>
        </div>

        <p className="mt-6 text-center text-xs text-sky-200/60">
          © {new Date().getFullYear()} IC Design Lab • Analog &amp; Digital Research Group
        </p>
      </div>
    </div>
  );
}
