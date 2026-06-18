import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { m, AnimatePresence } from 'framer-motion';
import {
  Shield, LogOut, Menu, X, ChevronLeft,
  LayoutDashboard, User, Users, Map, Clock, Settings,
  Radio, AlertTriangle, UserCheck, ShieldCheck, BarChart3, FileText,
  Navigation, Phone
} from 'lucide-react';
import { cn } from '@/utils/cn';
import { useAuth } from '@/hooks/useAuth';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { APP_NAME, USER_SIDEBAR_LINKS, RESPONDER_SIDEBAR_LINKS, ADMIN_SIDEBAR_LINKS } from '@/utils/constants';
import type { UserRole } from '@/types';
import { NotificationCenter } from '@/components/dashboard/NotificationCenter';

const iconMap: Record<string, React.FC<{ className?: string }>> = {
  LayoutDashboard, User, Users, Map, Clock, Settings,
  Radio, AlertTriangle, UserCheck, ShieldCheck, BarChart3, FileText,
  Navigation, Phone
};

const linksByRole: Record<string, typeof USER_SIDEBAR_LINKS> = {
  USER: USER_SIDEBAR_LINKS,
  RESPONDER: RESPONDER_SIDEBAR_LINKS,
  SUPPORT_ADMIN: ADMIN_SIDEBAR_LINKS,
  SUPER_ADMIN: ADMIN_SIDEBAR_LINKS,
};

export const DashboardLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(!isMobile);
  const [collapsed, setCollapsed] = useState(false);

  const links = linksByRole[user?.role || 'USER'] || USER_SIDEBAR_LINKS;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isActive = (path: string) => {
    if (path === '/dashboard' || path === '/responder' || path === '/admin') {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-surface-50 flex">
      {/* Mobile overlay */}
      <AnimatePresence>
        {isMobile && sidebarOpen && (
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-charcoal-900/30 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed lg:sticky top-0 left-0 h-screen z-50 lg:z-auto',
          'bg-white border-r border-surface-200 flex flex-col',
          'transition-all duration-300 ease-in-out',
          isMobile
            ? sidebarOpen ? 'translate-x-0 w-64' : '-translate-x-full w-64'
            : collapsed ? 'w-[72px]' : 'w-64'
        )}
      >
        {/* Sidebar Header */}
        <div className={cn(
          'flex items-center h-16 border-b border-surface-200 px-4',
          collapsed && !isMobile ? 'justify-center' : 'justify-between'
        )}>
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 bg-navy-900 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-navy-800 transition-colors">
              <Shield className="w-4 h-4 text-white" />
            </div>
            {(!collapsed || isMobile) && (
              <span className="text-lg font-bold text-charcoal-900 tracking-tight">{APP_NAME}</span>
            )}
          </Link>
          {isMobile ? (
            <button type="button" onClick={() => setSidebarOpen(false)} className="p-1.5 rounded-lg text-charcoal-400 hover:bg-surface-100">
              <X className="w-5 h-5" />
            </button>
          ) : (
            <button type="button" onClick={() => setCollapsed(!collapsed)} className="p-1.5 rounded-lg text-charcoal-400 hover:bg-surface-100 hidden lg:block">
              <ChevronLeft className={cn('w-4 h-4 transition-transform', collapsed && 'rotate-180')} />
            </button>
          )}
        </div>

        {/* Nav Links */}
        <nav className="flex-1 overflow-y-auto py-4 px-3" aria-label="Dashboard navigation">
          <ul className="space-y-1">
            {links.map((link) => {
              const Icon = iconMap[link.icon] || LayoutDashboard;
              const active = isActive(link.path);
              return (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    onClick={() => isMobile && setSidebarOpen(false)}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2.5 rounded-button text-sm font-medium transition-all duration-200',
                      active
                        ? 'bg-navy-50 text-navy-700'
                        : 'text-charcoal-600 hover:bg-surface-100 hover:text-charcoal-800'
                    )}
                    aria-current={active ? 'page' : undefined}
                    title={collapsed && !isMobile ? link.label : undefined}
                  >
                    <Icon className={cn('w-5 h-5 flex-shrink-0', active ? 'text-navy-600' : 'text-charcoal-400')} />
                    {(!collapsed || isMobile) && <span>{link.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* User section */}
        <div className="border-t border-surface-200 p-3">
          <div className={cn(
            'flex items-center gap-3 px-3 py-2',
            collapsed && !isMobile && 'justify-center px-0'
          )}>
            <div className="w-8 h-8 bg-navy-100 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-semibold text-navy-700">
                {user?.fullName?.charAt(0).toUpperCase() || 'U'}
              </span>
            </div>
            {(!collapsed || isMobile) && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-charcoal-800 truncate">{user?.fullName || 'User'}</p>
                <p className="text-xs text-charcoal-400 truncate">{user?.email}</p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className={cn(
              'flex items-center gap-3 w-full px-3 py-2 mt-1 rounded-button text-sm font-medium',
              'text-charcoal-500 hover:bg-emergency-50 hover:text-emergency-600 transition-all',
              collapsed && !isMobile && 'justify-center px-0'
            )}
            title={collapsed ? 'Logout' : undefined}
          >
            <LogOut className="w-4.5 h-4.5 flex-shrink-0" />
            {(!collapsed || isMobile) && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="h-16 bg-white border-b border-surface-200 flex items-center px-4 sm:px-6 sticky top-0 z-30">
          <button
            type="button"
            className="lg:hidden p-2 -ml-2 rounded-lg text-charcoal-500 hover:bg-surface-100 transition-colors mr-3"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-4">
            <NotificationCenter />
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
