import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './hooks/useAuth';
import { AdminLayout } from './layouts/AdminLayout';
import { MemberLayout } from './layouts/MemberLayout';
import { GuestEventsPage } from './pages/GuestEventsPage';
import { LoginPage } from './pages/LoginPage';
import { AdminAlumniPage } from './pages/admin/AdminAlumniPage';
import { AdminCheckinsPage } from './pages/admin/AdminCheckinsPage';
import { AdminCoursesPage } from './pages/admin/AdminCoursesPage';
import { AdminEventsPage } from './pages/admin/AdminEventsPage';
import { AdminMembersPage } from './pages/admin/AdminMembersPage';
import { MemberCheckinPage } from './pages/member/MemberCheckinPage';
import { MemberCoursesPage } from './pages/member/MemberCoursesPage';
import { MemberEventsPage } from './pages/member/MemberEventsPage';
import { MemberProfilePage } from './pages/member/MemberProfilePage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/guest" element={<GuestEventsPage />} />

          {/* Member Mode */}
          <Route element={<ProtectedRoute allowedRoles={['member', 'admin']} />}>
            <Route path="/member" element={<MemberLayout />}>
              <Route index element={<Navigate to="/member/checkins" replace />} />
              <Route path="checkins" element={<MemberCheckinPage />} />
              <Route path="profile" element={<MemberProfilePage />} />
              <Route path="courses" element={<MemberCoursesPage />} />
              <Route path="events" element={<MemberEventsPage />} />
            </Route>
          </Route>

          {/* Admin Mode */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/members" replace />} />
              <Route path="members" element={<AdminMembersPage />} />
              <Route path="checkins" element={<AdminCheckinsPage />} />
              <Route path="courses" element={<AdminCoursesPage />} />
              <Route path="events" element={<AdminEventsPage />} />
              <Route path="alumni" element={<AdminAlumniPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
