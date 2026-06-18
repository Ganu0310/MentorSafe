import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import type { UserRole } from '@/types';

interface ProtectedRouteProps {
  children: React.ReactNode;
  roles?: UserRole[];
}

const roleRedirects: Record<UserRole, string> = {
  USER: '/dashboard',
  RESPONDER: '/responder',
  SUPPORT_ADMIN: '/admin',
  SUPER_ADMIN: '/admin',
};

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, roles }) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-3 border-navy-200 border-t-navy-600 rounded-full animate-spin" />
          <p className="text-sm text-charcoal-500">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && user && !roles.includes(user.role)) {
    // Redirect to appropriate dashboard based on role
    return <Navigate to={roleRedirects[user.role] || '/dashboard'} replace />;
  }

  return <>{children}</>;
};
