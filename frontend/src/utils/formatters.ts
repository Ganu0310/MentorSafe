import type { AlertStatus, AlertSeverity } from '@/types';

/** Format ISO date to localized string */
export const formatDate = (dateStr: string, options?: Intl.DateTimeFormatOptions): string => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options,
  });
};

/** Format ISO date to time string */
export const formatTime = (dateStr: string): string => {
  const date = new Date(dateStr);
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

/** Format ISO date to relative time (e.g. "2 minutes ago") */
export const formatRelativeTime = (dateStr: string): string => {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return formatDate(dateStr);
};

/** Format seconds to mm:ss */
export const formatDuration = (seconds: number): string => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
};

/** Format distance in km */
export const formatDistance = (km: number): string => {
  if (km < 1) return `${Math.round(km * 1000)}m`;
  return `${km.toFixed(1)}km`;
};

/** Get status chip CSS class */
export const getStatusClass = (status: AlertStatus): string => {
  const map: Record<AlertStatus, string> = {
    ACTIVE: 'status-active',
    RESPONDER_ASSIGNED: 'status-assigned',
    ON_THE_WAY: 'status-on-the-way',
    REACHED: 'status-reached',
    ESCALATED: 'status-escalated',
    CLOSED: 'status-closed',
    CANCELLED: 'status-cancelled',
    FALSE_ALARM: 'status-cancelled',
  };
  return map[status] || 'status-closed';
};

/** Get severity badge CSS class */
export const getSeverityClass = (severity: AlertSeverity): string => {
  const map: Record<AlertSeverity, string> = {
    LOW: 'badge-gray',
    MEDIUM: 'badge-amber',
    HIGH: 'badge-red',
    CRITICAL: 'badge-red',
  };
  return map[severity] || 'badge-gray';
};

/** Truncate text */
export const truncate = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '…';
};

/** Get initials from name */
export const getInitials = (name: string): string => {
  return name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

/** Format phone number for display */
export const formatPhone = (phone: string): string => {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `${cleaned.slice(0, 5)} ${cleaned.slice(5)}`;
  }
  if (cleaned.length === 12 && cleaned.startsWith('91')) {
    return `+91 ${cleaned.slice(2, 7)} ${cleaned.slice(7)}`;
  }
  return phone;
};

/** Get current IST time string */
export const getISTTime = (): string => {
  return new Date().toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
};
