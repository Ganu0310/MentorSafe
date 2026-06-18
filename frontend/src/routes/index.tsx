import React, { Suspense, lazy } from 'react';
import { createBrowserRouter, RouterProvider, Outlet } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { SocketProvider } from '@/stores/SocketContext';
import { AlertProvider } from '@/stores/AlertContext';

// ===== LAZY LOADED PAGES =====
// Public
const LandingPage = lazy(() => import('@/pages/public/LandingPage'));
const NotFoundPage = lazy(() => import('@/pages/public/NotFoundPage'));

// Auth
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'));

// User
const DashboardPage = lazy(() => import('@/pages/user/DashboardPage'));
const SafetyProfilePage = lazy(() => import('@/pages/user/SafetyProfilePage'));
const EmergencyContactsPage = lazy(() => import('@/pages/user/EmergencyContactsPage'));
const SOSRoomPage = lazy(() => import('@/pages/user/SOSRoomPage'));
const SafeZonesPage = lazy(() => import('@/pages/user/SafeZonesPage'));
const AlertHistoryPage = lazy(() => import('@/pages/user/AlertHistoryPage'));
const SettingsPage = lazy(() => import('@/pages/user/SettingsPage'));
const SafeWalkPage = lazy(() => import('@/pages/user/SafeWalkPage'));
const SafetyTimerPage = lazy(() => import('@/pages/user/SafetyTimerPage'));
const FakeCallPage = lazy(() => import('@/pages/user/FakeCallPage'));

// Responder
const ResponderDashboardPage = lazy(() => import('@/pages/responder/ResponderDashboardPage'));
const ActiveResponsePage = lazy(() => import('@/pages/responder/ActiveResponsePage'));
const ResponseHistoryPage = lazy(() => import('@/pages/responder/ResponseHistoryPage'));
const ResponderSettingsPage = lazy(() => import('@/pages/responder/ResponderSettingsPage'));

// Admin
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'));
const IncidentMapPage = lazy(() => import('@/pages/admin/IncidentMapPage'));
const AlertsTablePage = lazy(() => import('@/pages/admin/AlertsTablePage'));
const IncidentDetailsPage = lazy(() => import('@/pages/admin/IncidentDetailsPage'));
const VerificationQueuePage = lazy(() => import('@/pages/admin/VerificationQueuePage'));
const UserManagementPage = lazy(() => import('@/pages/admin/UserManagementPage'));
const ResourcesPage = lazy(() => import('@/pages/admin/ResourcesPage'));
const ReportsPage = lazy(() => import('@/pages/admin/ReportsPage'));
const AuditLogsPage = lazy(() => import('@/pages/admin/AuditLogsPage'));

// Loading fallback
const PageLoader = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="flex flex-col items-center gap-4">
      <div className="w-8 h-8 border-3 border-navy-200 border-t-navy-600 rounded-full animate-spin" />
      <p className="text-sm text-charcoal-400">Loading page...</p>
    </div>
  </div>
);

// Authenticated layout to wrap pages in Socket & Alert providers inside the active React Router Context
const AuthenticatedLayout: React.FC = () => {
  return (
    <SocketProvider>
      <AlertProvider>
        <DashboardLayout />
      </AlertProvider>
    </SocketProvider>
  );
};

const router = createBrowserRouter([
  // ===== PUBLIC ROUTES =====
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      {
        index: true,
        element: <Suspense fallback={<PageLoader />}><LandingPage /></Suspense>,
      },
    ],
  },

  // ===== AUTH ROUTES =====
  {
    path: '/login',
    element: <Suspense fallback={<PageLoader />}><LoginPage /></Suspense>,
  },
  {
    path: '/register',
    element: <Suspense fallback={<PageLoader />}><RegisterPage /></Suspense>,
  },

  // ===== USER ROUTES =====
  {
    path: '/dashboard',
    element: (
      <ProtectedRoute roles={['USER']}>
        <AuthenticatedLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Suspense fallback={<PageLoader />}><DashboardPage /></Suspense> },
      { path: 'profile', element: <Suspense fallback={<PageLoader />}><SafetyProfilePage /></Suspense> },
      { path: 'contacts', element: <Suspense fallback={<PageLoader />}><EmergencyContactsPage /></Suspense> },
      { path: 'sos', element: <Suspense fallback={<PageLoader />}><SOSRoomPage /></Suspense> },
      { path: 'safe-zones', element: <Suspense fallback={<PageLoader />}><SafeZonesPage /></Suspense> },
      { path: 'history', element: <Suspense fallback={<PageLoader />}><AlertHistoryPage /></Suspense> },
      { path: 'settings', element: <Suspense fallback={<PageLoader />}><SettingsPage /></Suspense> },
      { path: 'safe-walk', element: <Suspense fallback={<PageLoader />}><SafeWalkPage /></Suspense> },
      { path: 'safety-timer', element: <Suspense fallback={<PageLoader />}><SafetyTimerPage /></Suspense> },
      { path: 'fake-call', element: <Suspense fallback={<PageLoader />}><FakeCallPage /></Suspense> },
    ],
  },

  // ===== RESPONDER ROUTES =====
  {
    path: '/responder',
    element: (
      <ProtectedRoute roles={['RESPONDER']}>
        <AuthenticatedLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Suspense fallback={<PageLoader />}><ResponderDashboardPage /></Suspense> },
      { path: 'active', element: <Suspense fallback={<PageLoader />}><ActiveResponsePage /></Suspense> },
      { path: 'history', element: <Suspense fallback={<PageLoader />}><ResponseHistoryPage /></Suspense> },
      { path: 'settings', element: <Suspense fallback={<PageLoader />}><ResponderSettingsPage /></Suspense> },
    ],
  },

  // ===== ADMIN ROUTES =====
  {
    path: '/admin',
    element: (
      <ProtectedRoute roles={['SUPPORT_ADMIN', 'SUPER_ADMIN']}>
        <AuthenticatedLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Suspense fallback={<PageLoader />}><AdminDashboardPage /></Suspense> },
      { path: 'map', element: <Suspense fallback={<PageLoader />}><IncidentMapPage /></Suspense> },
      { path: 'alerts', element: <Suspense fallback={<PageLoader />}><AlertsTablePage /></Suspense> },
      { path: 'alerts/:id', element: <Suspense fallback={<PageLoader />}><IncidentDetailsPage /></Suspense> },
      { path: 'verification', element: <Suspense fallback={<PageLoader />}><VerificationQueuePage /></Suspense> },
      { path: 'users', element: <Suspense fallback={<PageLoader />}><UserManagementPage /></Suspense> },
      { path: 'resources', element: <Suspense fallback={<PageLoader />}><ResourcesPage /></Suspense> },
      { path: 'reports', element: <Suspense fallback={<PageLoader />}><ReportsPage /></Suspense> },
      { path: 'audit', element: <Suspense fallback={<PageLoader />}><AuditLogsPage /></Suspense> },
    ],
  },

  // ===== 404 =====
  {
    path: '*',
    element: <Suspense fallback={<PageLoader />}><NotFoundPage /></Suspense>,
  },
]);

export const AppRouter: React.FC = () => {
  return <RouterProvider router={router} />;
};
