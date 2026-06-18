// ===== USER TYPES =====
export type UserRole = 'USER' | 'RESPONDER' | 'SUPPORT_ADMIN' | 'SUPER_ADMIN';
export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'DELETED';

export interface UserProfile {
  dateOfBirth?: string;
  gender?: string;
  bloodGroup?: string;
  medicalNotesEncrypted?: string;
  medicalNotes?: string;
  defaultCity?: string;
  defaultArea?: string;
  avatarUrl?: string;
}

export interface UserConsent {
  shareLocationDuringEmergency: boolean;
  notifyTrustedContacts: boolean;
  allowResponderContact: boolean;
}

export interface User {
  _id: string;
  fullName: string;
  email?: string;
  phone?: string;
  role: UserRole;
  status: UserStatus;
  profile: UserProfile;
  consent: UserConsent;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ===== AUTH TYPES =====
export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;
  email?: string;
  phone?: string;
  password: string;
  role: 'USER' | 'RESPONDER';
  responderType?: ResponderType;
  organizationName?: string;
  serviceCity?: string;
  codeOfConductAccepted?: boolean;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  accessTokenExpiresIn: string;
}

// ===== EMERGENCY CONTACT TYPES =====
export type NotificationChannel = 'SMS' | 'EMAIL' | 'WHATSAPP';

export interface EmergencyContact {
  _id: string;
  userId: string;
  name: string;
  relation: string;
  phone: string;
  email?: string;
  priority: number;
  isVerified: boolean;
  notificationChannels: NotificationChannel[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateContactPayload {
  name: string;
  relation: string;
  phone: string;
  email?: string;
  priority?: number;
  notificationChannels?: NotificationChannel[];
}

// ===== ALERT TYPES =====
export type AlertStatus =
  | 'ACTIVE'
  | 'RESPONDER_ASSIGNED'
  | 'ON_THE_WAY'
  | 'REACHED'
  | 'ESCALATED'
  | 'CLOSED'
  | 'CANCELLED'
  | 'FALSE_ALARM';

export type AlertSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type TriggerMode = 'INSTANT' | 'HOLD' | 'TEST';

export interface GeoPoint {
  type: 'Point';
  coordinates: [number, number]; // [longitude, latitude]
}

export interface LocationPayload {
  latitude: number;
  longitude: number;
  accuracy?: number;
  capturedAt: string;
}

export interface Alert {
  _id: string;
  userId: string;
  status: AlertStatus;
  severity: AlertSeverity;
  triggerMode: TriggerMode;
  initialLocation: GeoPoint;
  latestLocation: GeoPoint;
  addressText?: string;
  assignedResponderId?: string;
  acceptedAt?: string;
  closedAt?: string;
  closedBy?: string;
  cancellationReason?: string;
  closureReason?: string;
  escalationNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSOSPayload {
  triggerMode: TriggerMode;
  location: LocationPayload;
  addressText?: string;
  severity: AlertSeverity;
}

export interface SOSResponse {
  alertId: string;
  status: AlertStatus;
  createdAt: string;
  nearbyRespondersNotified: number;
  trustedContactsQueued: number;
}

// ===== RESPONDER TYPES =====
export type VerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED';
export type AvailabilityStatus = 'AVAILABLE' | 'BUSY' | 'OFFLINE';
export type ResponderType =
  | 'VOLUNTEER'
  | 'NGO'
  | 'CAMPUS_SECURITY'
  | 'CORPORATE_SECURITY'
  | 'COMMUNITY_TEAM';

export interface ResponderProfile {
  _id: string;
  userId: string;
  verificationStatus: VerificationStatus;
  responderType: ResponderType;
  organizationName?: string;
  serviceCity?: string;
  availabilityStatus: AvailabilityStatus;
  currentLocation: GeoPoint;
  verificationReviewedBy?: string;
  verificationReviewedAt?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NearbyAlert {
  alertId?: string;
  _id?: string;
  severity: AlertSeverity;
  distanceKm?: number;
  createdAt: string;
  location: { latitude: number; longitude: number };
}

// ===== SAFETY RESOURCE TYPES =====
export type ResourceType =
  | 'POLICE_STATION'
  | 'HOSPITAL'
  | 'NGO'
  | 'ONE_STOP_CENTER'
  | 'HELPLINE'
  | 'CAMPUS_SECURITY'
  | 'SAFE_ZONE';

export type ResourceVerificationStatus = 'UNVERIFIED' | 'VERIFIED' | 'NEEDS_REVIEW';

export interface SafetyResource {
  _id: string;
  name: string;
  resourceType: ResourceType;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  location: GeoPoint;
  sourceUrl: string;
  sourcePublisher: string;
  sourceTitle?: string;
  licenseOrTerms?: string;
  verificationStatus: ResourceVerificationStatus;
  lastVerifiedAt?: string;
  verifiedBy?: string;
  imageUrl?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ===== ADMIN TYPES =====
export interface AdminDashboardSummary {
  activeAlerts: number;
  alertsToday: number;
  averageResponseTime?: number; // seconds
  averageResponseTimeMs?: number;
  verifiedResponders: number;
  pendingVerifications?: number;
  pendingResponders?: number;
  resourcesNeedingReview: number;
  notificationFailureCount?: number;
  notificationFailures?: number;
}

export interface AuditLog {
  _id: string;
  actorId: string;
  actorName?: string;
  action: string;
  target: string;
  targetId?: string;
  timestamp: string;
  ipAddress?: string;
  deviceMeta?: string;
  result: 'SUCCESS' | 'FAILURE';
}

// ===== API RESPONSE TYPES =====
export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T;
}

export interface ApiError {
  success: false;
  message: string;
  errors?: Array<{ field: string; message: string }>;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages?: number;
  pages?: number;
}

// ===== SOCKET EVENT TYPES =====
export interface SocketAlertCreated {
  alertId: string;
  severity: AlertSeverity;
  distanceKm: number;
  createdAt: string;
  location: { latitude: number; longitude: number };
}

export interface SocketAlertStatusUpdated {
  alertId: string;
  status: AlertStatus;
  updatedBy: string;
  updatedAt: string;
}

export interface SocketLocationUpdated {
  alertId: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  capturedAt: string;
}

// ===== INCIDENT TIMELINE =====
export interface TimelineEvent {
  id: string;
  type: 'alert_created' | 'responder_assigned' | 'status_update' | 'location_update' | 'contact_notified' | 'alert_closed' | 'alert_cancelled';
  title: string;
  description?: string;
  timestamp: string;
  actor?: string;
}

// ===== IN-APP NOTIFICATION TYPES =====
export type NotificationType =
  | 'ALERT_TRIGGERED'
  | 'ALERT_ASSIGNED'
  | 'STATUS_UPDATED'
  | 'ALERT_CLOSED'
  | 'TEST_ALERT'
  | 'SAFE_WALK_STARTED'
  | 'SAFE_WALK_COMPLETED'
  | 'TIMER_WARNING'
  | 'TIMER_EXPIRED';

export interface InAppNotification {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  alertId?: string;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

