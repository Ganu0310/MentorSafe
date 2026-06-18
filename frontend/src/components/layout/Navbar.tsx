import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { m, AnimatePresence } from 'framer-motion';
import { Menu, X, Shield, User, LogOut, LayoutDashboard, ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Button } from '@/components/ui/Button';
import { LANDING_NAV_LINKS, APP_NAME } from '@/utils/constants';
import { getISTTime } from '@/utils/formatters';
import { useAuth } from '@/hooks/useAuth';

export const Navbar: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(getISTTime());
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(getISTTime()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getDashboardPath = (role?: string) => {
    if (role === 'RESPONDER') return '/responder';
    if (role === 'SUPPORT_ADMIN' || role === 'SUPER_ADMIN') return '/admin';
    return '/dashboard';
  };

  const getProfilePath = (role?: string) => {
    if (role === 'RESPONDER') return '/responder/settings';
    if (role === 'SUPPORT_ADMIN' || role === 'SUPER_ADMIN') return '/admin';
    return '/dashboard/profile';
  };

  return (
    <m.header
      initial={{ y: -20, x: '-50%', opacity: 0 }}
      animate={{ y: 0, x: '-50%', opacity: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className={cn(
        'fixed top-4 left-1/2 z-50 w-[95%] max-w-6xl transition-all duration-300',
        isScrolled
          ? 'bg-white/80 backdrop-blur-xl shadow-nav border border-white/50'
          : 'bg-white/50 backdrop-blur-md border border-white/30',
        'rounded-pill px-4 sm:px-6 py-3'
      )}
    >
      <nav className="flex items-center justify-between" aria-label="Main navigation">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 bg-navy-900 rounded-lg flex items-center justify-center group-hover:bg-navy-800 transition-colors">
            <Shield className="w-4.5 h-4.5 text-white" />
          </div>
          <span className="text-lg font-bold text-charcoal-900 tracking-tight">{APP_NAME}</span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden lg:flex items-center gap-0.5 xl:gap-1">
          {LANDING_NAV_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="px-2 xl:px-3.5 py-2 text-xs xl:text-sm font-medium text-charcoal-600 hover:text-charcoal-900 rounded-pill hover:bg-surface-100 transition-all duration-200"
            >
              {link.label}
            </a>
          ))}

          <div className="w-px h-5 bg-charcoal-200 mx-1.5 xl:mx-2" />

          {isAuthenticated && user ? (
            <div className="flex items-center gap-1 xl:gap-2 relative" ref={dropdownRef}>
              <Link
                to={getDashboardPath(user.role)}
                className="px-2 xl:px-3.5 py-2 text-xs xl:text-sm font-medium text-charcoal-600 hover:text-charcoal-900 rounded-pill hover:bg-surface-100 transition-all duration-200"
              >
                Dashboard
              </Link>

              <button
                type="button"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="flex items-center gap-1 px-1.5 py-1 rounded-pill hover:bg-surface-100 transition-all focus:outline-none"
                aria-label="User menu"
                aria-expanded={isDropdownOpen}
              >
                <div className="w-7 h-7 bg-navy-600 rounded-full flex items-center justify-center shadow-sm">
                  <span className="text-[11px] font-semibold text-white">
                    {user.fullName?.charAt(0).toUpperCase() || 'U'}
                  </span>
                </div>
                <ChevronDown className={cn("w-3.5 h-3.5 text-charcoal-500 transition-transform", isDropdownOpen && "rotate-180")} />
              </button>

              <AnimatePresence>
                {isDropdownOpen && (
                  <m.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-lg border border-surface-200 py-1.5 z-50 origin-top-right"
                  >
                    <div className="px-3.5 py-2 border-b border-surface-200">
                      <p className="text-xs text-charcoal-400">Signed in as</p>
                      <p className="text-sm font-semibold text-charcoal-900 truncate">{user.fullName}</p>
                      <p className="text-xs text-charcoal-500 truncate">{user.email}</p>
                    </div>

                    <div className="py-1">
                      <button
                        type="button"
                        onClick={() => {
                          navigate(getDashboardPath(user.role));
                          setIsDropdownOpen(false);
                        }}
                        className="flex items-center gap-2 w-full px-3.5 py-2 text-sm text-charcoal-700 hover:bg-surface-100 transition-colors text-left"
                      >
                        <LayoutDashboard className="w-4 h-4 text-charcoal-400" />
                        <span>Dashboard</span>
                      </button>

                      {user.role !== 'SUPPORT_ADMIN' && user.role !== 'SUPER_ADMIN' && (
                        <button
                          type="button"
                          onClick={() => {
                            navigate(getProfilePath(user.role));
                            setIsDropdownOpen(false);
                          }}
                          className="flex items-center gap-2 w-full px-3.5 py-2 text-sm text-charcoal-700 hover:bg-surface-100 transition-colors text-left"
                        >
                          <User className="w-4 h-4 text-charcoal-400" />
                          <span>My Profile</span>
                        </button>
                      )}
                    </div>

                    <div className="border-t border-surface-200 pt-1 mt-1">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex items-center gap-2 w-full px-3.5 py-2 text-sm text-emergency-600 hover:bg-emergency-50 transition-colors text-left font-medium"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Logout</span>
                      </button>
                    </div>
                  </m.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="px-2 xl:px-3.5 py-2 text-xs xl:text-sm font-medium text-charcoal-600 hover:text-charcoal-900 rounded-pill hover:bg-surface-100 transition-all duration-200"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-2 xl:px-3.5 py-2 text-xs xl:text-sm font-medium text-charcoal-600 hover:text-charcoal-900 rounded-pill hover:bg-surface-100 transition-all duration-200"
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Right section */}
        <div className="hidden lg:flex items-center gap-3">
          <span className="text-xs text-charcoal-400 font-medium tabular-nums">
            {currentTime} IST
          </span>
        </div>

        {/* Mobile hamburger */}
        <button
          type="button"
          className="lg:hidden p-2 rounded-lg text-charcoal-600 hover:bg-surface-100 transition-colors"
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          aria-label={isMobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={isMobileOpen}
        >
          {isMobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {isMobileOpen && (
          <m.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden overflow-hidden"
          >
            <div className="pt-4 pb-2 border-t border-surface-200 mt-3 flex flex-col gap-1">
              {LANDING_NAV_LINKS.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  className="px-4 py-2.5 text-sm font-medium text-charcoal-600 hover:text-charcoal-900 hover:bg-surface-100 rounded-button transition-all"
                  onClick={() => setIsMobileOpen(false)}
                >
                  {link.label}
                </a>
              ))}
              <div className="h-px bg-surface-200 my-2" />
              {isAuthenticated && user ? (
                <div className="flex flex-col gap-2 px-4 pb-2">
                  <div className="flex items-center gap-3 py-2 border-b border-surface-200 mb-2">
                    <div className="w-9 h-9 bg-navy-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-semibold text-navy-700">
                        {user.fullName?.charAt(0).toUpperCase() || 'U'}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-charcoal-900 truncate">{user.fullName}</p>
                      <p className="text-xs text-charcoal-500 truncate">{user.email}</p>
                    </div>
                  </div>

                  <Button 
                    variant="secondary" 
                    size="sm" 
                    fullWidth 
                    leftIcon={<LayoutDashboard className="w-4 h-4" />}
                    onClick={() => { navigate(getDashboardPath(user.role)); setIsMobileOpen(false); }}
                  >
                    Dashboard
                  </Button>

                  {user.role !== 'SUPPORT_ADMIN' && user.role !== 'SUPER_ADMIN' && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      fullWidth 
                      leftIcon={<User className="w-4 h-4" />}
                      onClick={() => { navigate(getProfilePath(user.role)); setIsMobileOpen(false); }}
                    >
                      My Profile
                    </Button>
                  )}

                  <Button 
                    variant="ghost" 
                    size="sm" 
                    fullWidth 
                    leftIcon={<LogOut className="w-4 h-4 text-emergency-600" />}
                    className="!text-emergency-600 hover:!bg-emergency-50 mt-1"
                    onClick={() => { handleLogout(); setIsMobileOpen(false); }}
                  >
                    Logout
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2 px-4 pb-2">
                  <Button variant="secondary" size="sm" fullWidth onClick={() => { navigate('/login'); setIsMobileOpen(false); }}>
                    Login
                  </Button>
                  <Button variant="primary" size="sm" fullWidth onClick={() => { navigate('/register'); setIsMobileOpen(false); }}>
                    Get Started
                  </Button>
                </div>
              )}
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </m.header>
  );
};
