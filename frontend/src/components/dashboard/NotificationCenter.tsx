import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { m, AnimatePresence } from 'framer-motion';
import { Bell, Check, Shield, Info, AlertTriangle, MessageSquare, ShieldAlert, BadgeInfo } from 'lucide-react';
import { notificationsService } from '@/services/notifications.service';
import { useSocket } from '@/hooks/useSocket';
import { useAuth } from '@/hooks/useAuth';
import type { InAppNotification } from '@/types';
import { formatRelativeTime } from '@/utils/formatters';

export const NotificationCenter: React.FC = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fetch notifications on mount
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const data = await notificationsService.getNotifications({ page: 1, limit: 20 });
        setNotifications(data.items);
        const unread = data.items.filter((n) => !n.isRead).length;
        setUnreadCount(unread);
      } catch (error) {
        console.error('[NotificationCenter] Error fetching notifications:', error);
      }
    };

    if (user) {
      fetchNotifications();
    }
  }, [user]);

  // Socket listener for new notifications
  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (notification: InAppNotification) => {
      console.log('[NotificationCenter] Received notification:', notification);
      setNotifications((prev) => [notification, ...prev.slice(0, 19)]);
      setUnreadCount((prev) => prev + 1);

      // Play soft notification sound if allowed
      try {
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-500.wav');
        audio.volume = 0.3;
        audio.play().catch(() => {});
      } catch (err) {
        // Audio playback failed
      }
    };

    socket.on('notification:received', handleNewNotification);

    return () => {
      socket.off('notification:received', handleNewNotification);
    };
  }, [socket]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationsService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error('[NotificationCenter] Error marking notification as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationsService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('[NotificationCenter] Error marking all notifications as read:', error);
    }
  };

  const handleNotificationClick = async (notification: InAppNotification) => {
    if (!notification.isRead) {
      await handleMarkAsRead(notification._id);
    }
    setIsOpen(false);

    if (notification.alertId) {
      if (user?.role === 'SUPPORT_ADMIN' || user?.role === 'SUPER_ADMIN') {
        navigate(`/admin/alerts/${notification.alertId}`);
      } else if (user?.role === 'RESPONDER') {
        navigate('/responder/active');
      } else {
        navigate('/dashboard/sos');
      }
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'ALERT_TRIGGERED':
      case 'TIMER_EXPIRED':
        return <ShieldAlert className="w-5 h-5 text-emergency-500" />;
      case 'ALERT_ASSIGNED':
        return <Shield className="w-5 h-5 text-indigo-500" />;
      case 'STATUS_UPDATED':
        return <Info className="w-5 h-5 text-amber-500" />;
      case 'ALERT_CLOSED':
      case 'SAFE_WALK_COMPLETED':
        return <Check className="w-5 h-5 text-green-500" />;
      case 'SAFE_WALK_STARTED':
        return <Shield className="w-5 h-5 text-teal-500" />;
      case 'TIMER_WARNING':
        return <AlertTriangle className="w-5 h-5 text-amber-600" />;
      default:
        return <MessageSquare className="w-5 h-5 text-charcoal-400" />;
    }
  };

  const getBgColor = (type: string) => {
    switch (type) {
      case 'ALERT_TRIGGERED':
      case 'TIMER_EXPIRED':
        return 'bg-emergency-50 border border-emergency-100';
      case 'ALERT_ASSIGNED':
        return 'bg-indigo-50 border border-indigo-100';
      case 'STATUS_UPDATED':
        return 'bg-amber-50 border border-amber-100';
      case 'ALERT_CLOSED':
      case 'SAFE_WALK_COMPLETED':
        return 'bg-green-50 border border-green-100';
      case 'SAFE_WALK_STARTED':
        return 'bg-teal-50 border border-teal-100';
      case 'TIMER_WARNING':
        return 'bg-amber-50 border border-amber-100';
      default:
        return 'bg-surface-50 border border-surface-200';
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-full text-charcoal-500 hover:bg-surface-100 transition-colors focus:outline-none focus:ring-2 focus:ring-navy-500 focus:ring-offset-2"
        aria-label="View notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 inline-flex items-center justify-center px-1.5 py-0.5 text-2xs font-bold leading-none text-white transform translate-x-1/3 -translate-y-1/3 bg-emergency-600 rounded-full min-w-[18px] h-[18px]">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      <AnimatePresence>
        {isOpen && (
          <m.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="absolute right-0 mt-2.5 w-80 sm:w-96 bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-surface-200 z-50 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4.5 py-3.5 border-b border-surface-200 bg-surface-50/50">
              <span className="font-semibold text-charcoal-800 text-sm flex items-center gap-1.5">
                <Bell className="w-4 h-4 text-navy-600" /> Notifications
              </span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllAsRead}
                  className="text-xs font-semibold text-navy-600 hover:text-navy-700 transition-colors focus:outline-none"
                >
                  Mark all as read
                </button>
              )}
            </div>

            {/* Notifications List */}
            <div className="max-h-[360px] overflow-y-auto divide-y divide-surface-100">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 px-4.5 text-center">
                  <div className="w-12 h-12 rounded-full bg-surface-100 flex items-center justify-center text-charcoal-400 mb-3 animate-pulse">
                    <Bell className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-semibold text-charcoal-700">All caught up!</p>
                  <p className="text-xs text-charcoal-400 mt-1">You have no new notifications.</p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <div
                    key={notification._id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`flex gap-3.5 p-4.5 cursor-pointer transition-all duration-200 relative hover:bg-surface-50/70 ${
                      !notification.isRead ? 'bg-navy-50/30' : ''
                    }`}
                  >
                    {/* Unread indicator dot */}
                    {!notification.isRead && (
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-navy-600 rounded-full" />
                    )}

                    {/* Icon Column */}
                    <div className="flex-shrink-0">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${getBgColor(notification.type)}`}>
                        {getIcon(notification.type)}
                      </div>
                    </div>

                    {/* Content Column */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-1.5">
                        <p className={`text-xs font-semibold truncate ${
                          !notification.isRead ? 'text-charcoal-900 font-bold' : 'text-charcoal-700'
                        }`}>
                          {notification.title}
                        </p>
                        <span className="text-[10px] text-charcoal-400 font-medium whitespace-nowrap pt-0.5 tabular-nums">
                          {formatRelativeTime(notification.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-charcoal-500 mt-1 leading-normal line-clamp-2">
                        {notification.message}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="px-4.5 py-2.5 border-t border-surface-200 bg-surface-50/30 text-center">
              <span className="text-xs text-charcoal-400 font-medium">
                Connected to secure alerts channel
              </span>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
};
