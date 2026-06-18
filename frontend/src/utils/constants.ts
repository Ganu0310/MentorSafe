// ===== APP CONSTANTS =====
export const APP_NAME = 'MentorSafe';
export const APP_TAGLINE = 'Women Safety & Emergency Assistance Platform';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
export const APP_ENV = import.meta.env.VITE_APP_ENV || 'development';
export const IS_DEV = APP_ENV === 'development';

// ===== AUTH =====
export const ACCESS_TOKEN_KEY = 'ms_access_token';
export const REFRESH_TOKEN_KEY = 'ms_refresh_token';
export const USER_KEY = 'ms_user';

// ===== LOCATION =====
export const LOCATION_UPDATE_INTERVAL = 10_000; // 10 seconds
export const DEFAULT_MAP_CENTER: [number, number] = [19.9975, 73.7898]; // Nashik, India
export const DEFAULT_MAP_ZOOM = 13;
export const NEARBY_RADIUS_KM = 10;

// ===== SOS =====
export const SOS_HOLD_DURATION = 3000; // 3 seconds hold-to-trigger
export const SOS_COUNTDOWN_SECONDS = 3;

// ===== ALERT STATUSES =====
export const ALERT_STATUS_CONFIG = {
  ACTIVE: { label: 'Active', color: 'emergency', icon: 'AlertTriangle' },
  RESPONDER_ASSIGNED: { label: 'Responder Assigned', color: 'navy', icon: 'UserCheck' },
  ON_THE_WAY: { label: 'On the Way', color: 'warning', icon: 'Navigation' },
  REACHED: { label: 'Reached', color: 'success', icon: 'MapPin' },
  ESCALATED: { label: 'Escalated', color: 'orange', icon: 'AlertOctagon' },
  CLOSED: { label: 'Closed', color: 'charcoal', icon: 'CheckCircle' },
  CANCELLED: { label: 'Cancelled', color: 'charcoal', icon: 'XCircle' },
  FALSE_ALARM: { label: 'False Alarm', color: 'charcoal', icon: 'XCircle' },
} as const;

export const SEVERITY_CONFIG = {
  LOW: { label: 'Low', color: 'bg-charcoal-100 text-charcoal-600' },
  MEDIUM: { label: 'Medium', color: 'bg-warning-100 text-warning-700' },
  HIGH: { label: 'High', color: 'bg-orange-100 text-orange-700' },
  CRITICAL: { label: 'Critical', color: 'bg-emergency-100 text-emergency-700' },
} as const;

// ===== RESOURCE TYPES =====
export const RESOURCE_TYPE_CONFIG = {
  POLICE_STATION: { label: 'Police Station', icon: 'Shield' },
  HOSPITAL: { label: 'Hospital', icon: 'Hospital' },
  NGO: { label: 'NGO', icon: 'Heart' },
  ONE_STOP_CENTER: { label: 'One Stop Center', icon: 'Building' },
  HELPLINE: { label: 'Helpline', icon: 'Phone' },
  CAMPUS_SECURITY: { label: 'Campus Security', icon: 'GraduationCap' },
  SAFE_ZONE: { label: 'Safe Zone', icon: 'ShieldCheck' },
} as const;

// ===== RESPONDER TYPES =====
export const RESPONDER_TYPE_LABELS: Record<string, string> = {
  VOLUNTEER: 'Volunteer',
  NGO: 'NGO Worker',
  CAMPUS_SECURITY: 'Campus Security',
  CORPORATE_SECURITY: 'Corporate Security',
  COMMUNITY_TEAM: 'Community Team',
};

// ===== NAV LINKS =====
export const LANDING_NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Safety Network', href: '#safety-network' },
  { label: 'Resources', href: '#resources' },
];

export const USER_SIDEBAR_LINKS = [
  { label: 'Dashboard', path: '/dashboard', icon: 'LayoutDashboard' },
  { label: 'Safe Journey', path: '/dashboard/safe-walk', icon: 'Navigation' },
  { label: 'Safety Timer', path: '/dashboard/safety-timer', icon: 'Clock' },
  { label: 'Fake Call', path: '/dashboard/fake-call', icon: 'Phone' },
  { label: 'Safety Profile', path: '/dashboard/profile', icon: 'User' },
  { label: 'Emergency Contacts', path: '/dashboard/contacts', icon: 'Users' },
  { label: 'Safe Zones', path: '/dashboard/safe-zones', icon: 'Map' },
  { label: 'Alert History', path: '/dashboard/history', icon: 'Clock' },
  { label: 'Settings', path: '/dashboard/settings', icon: 'Settings' },
];

export const RESPONDER_SIDEBAR_LINKS = [
  { label: 'Dashboard', path: '/responder', icon: 'LayoutDashboard' },
  { label: 'Active Response', path: '/responder/active', icon: 'Radio' },
  { label: 'Response History', path: '/responder/history', icon: 'Clock' },
  { label: 'Settings', path: '/responder/settings', icon: 'Settings' },
];

export const ADMIN_SIDEBAR_LINKS = [
  { label: 'Overview', path: '/admin', icon: 'LayoutDashboard' },
  { label: 'Incident Map', path: '/admin/map', icon: 'Map' },
  { label: 'Alerts', path: '/admin/alerts', icon: 'AlertTriangle' },
  { label: 'Verification Queue', path: '/admin/verification', icon: 'UserCheck' },
  { label: 'User Management', path: '/admin/users', icon: 'Users' },
  { label: 'Safety Resources', path: '/admin/resources', icon: 'ShieldCheck' },
  { label: 'Reports', path: '/admin/reports', icon: 'BarChart3' },
  { label: 'Audit Logs', path: '/admin/audit', icon: 'FileText' },
];

// ===== EMERGENCY INFO =====
export const EMERGENCY_NUMBERS = {
  POLICE: '100',
  WOMEN_HELPLINE: '181',
  EMERGENCY: '112',
  AMBULANCE: '108',
};

export const EMERGENCY_DISCLAIMER =
  'MentorSafe is a safety coordination platform. In life-threatening emergencies, always call official emergency numbers (112, 100, 181). This platform does not replace official emergency services.';
