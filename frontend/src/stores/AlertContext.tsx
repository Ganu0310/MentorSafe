import React, { createContext, useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Alert, NearbyAlert, TimelineEvent, AlertStatus, AlertSeverity } from '@/types';
import { alertsService } from '@/services/alerts.service';
import { responderService } from '@/services/responder.service';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useToast } from '@/components/ui/Toast';

interface AlertContextValue {
  activeAlert: Alert | null;
  timeline: TimelineEvent[];
  nearbyAlerts: NearbyAlert[];
  isTriggering: boolean;
  triggerSOS: (severity?: AlertSeverity) => Promise<void>;
  cancelActiveAlert: (reason: string) => Promise<void>;
  closeActiveAlert: (reason: string) => Promise<void>;
  acceptAlert: (alertId: string) => Promise<void>;
  declineAlert: (alertId: string) => Promise<void>;
  updateAlertStatus: (status: AlertStatus, note?: string) => Promise<void>;
  fetchActiveAlert: () => Promise<void>;
  setNearbyAlerts: React.Dispatch<React.SetStateAction<NearbyAlert[]>>;
}

export const AlertContext = createContext<AlertContextValue | undefined>(undefined);

export const AlertProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const { socket, isConnected } = useSocket();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [activeAlert, setActiveAlert] = useState<Alert | null>(null);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [nearbyAlerts, setNearbyAlerts] = useState<NearbyAlert[]>([]);
  const [isTriggering, setIsTriggering] = useState(false);

  const geo = useGeolocation({ enableHighAccuracy: true });
  const lastLocationUpdateRef = useRef<number>(0);

  // Helper to build timeline events based on Alert fields
  const buildTimeline = useCallback((alert: Alert): TimelineEvent[] => {
    const events: TimelineEvent[] = [
      {
        id: 'alert_created',
        type: 'alert_created',
        title: 'SOS Alert triggered',
        description: alert.addressText || `${alert.initialLocation.coordinates[1].toFixed(6)}, ${alert.initialLocation.coordinates[0].toFixed(6)}`,
        timestamp: alert.createdAt,
      },
      {
        id: 'contact_notified',
        type: 'contact_notified',
        title: 'Trusted contacts notified',
        description: 'Emergency contacts notified via configured channels.',
        timestamp: alert.createdAt,
      }
    ];

    if (alert.assignedResponderId) {
      const responderName = typeof alert.assignedResponderId === 'object'
        ? (alert.assignedResponderId as any).fullName
        : 'A responder';
      events.push({
        id: 'responder_assigned',
        type: 'responder_assigned',
        title: 'Responder assigned',
        description: `${responderName} is responding to your alert.`,
        timestamp: alert.acceptedAt || alert.updatedAt,
      });
    }

    if (alert.status === 'ON_THE_WAY') {
      events.push({
        id: 'status_on_the_way',
        type: 'status_update',
        title: 'Responder is on the way',
        timestamp: alert.updatedAt,
      });
    } else if (alert.status === 'REACHED') {
      events.push({
        id: 'status_on_the_way',
        type: 'status_update',
        title: 'Responder is on the way',
        timestamp: alert.acceptedAt || alert.updatedAt,
      }, {
        id: 'status_reached',
        type: 'status_update',
        title: 'Responder has reached your location',
        timestamp: alert.updatedAt,
      });
    } else if (alert.status === 'ESCALATED') {
      events.push({
        id: 'status_escalated',
        type: 'status_update',
        title: 'Incident escalated',
        description: alert.escalationNotes,
        timestamp: alert.updatedAt,
      });
    }

    return events;
  }, []);

  const fetchActiveAlert = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const alert = await alertsService.getActiveAlert();
      if (alert) {
        setActiveAlert(alert);
        setTimeline(buildTimeline(alert));
      } else {
        setActiveAlert(null);
        setTimeline([]);
      }
    } catch (err) {
      console.error('Error fetching active alert:', err);
    }
  }, [isAuthenticated, buildTimeline]);

  // Fetch active alert on mount or when auth state changes
  useEffect(() => {
    if (isAuthenticated) {
      fetchActiveAlert();
      
      // Responders should load nearby alerts on mount
      if (user?.role === 'RESPONDER') {
        responderService.getNearbyAlerts()
          .then(setNearbyAlerts)
          .catch(err => console.error('Error getting nearby alerts:', err));
      }
    } else {
      setActiveAlert(null);
      setTimeline([]);
      setNearbyAlerts([]);
    }
  }, [isAuthenticated, user?.role, fetchActiveAlert]);

  // Subscribe to socket room for current active alert
  useEffect(() => {
    if (!socket || !activeAlert) return;

    const subscribe = () => {
      socket.emit('alert:subscribe', activeAlert._id, (ack: { success: boolean }) => {
        if (ack?.success) {
          console.log(`[Socket] Subscribed to room: alert:${activeAlert._id}`);
        } else {
          console.error(`[Socket] Failed to subscribe to room: alert:${activeAlert._id}`);
        }
      });
    };

    if (socket.connected) {
      subscribe();
    }

    socket.on('connect', subscribe);

    return () => {
      socket.off('connect', subscribe);
    };
  }, [socket, activeAlert?._id]);

  // Live Location Background Tracking (Victim User and Responders)
  useEffect(() => {
    const isUser = user?.role === 'USER';
    const isAlertActive = activeAlert && ['ACTIVE', 'RESPONDER_ASSIGNED', 'ON_THE_WAY', 'REACHED', 'ESCALATED'].includes(activeAlert.status);
    const isResponder = user?.role === 'RESPONDER';
    const shouldWatch = (isUser && isAlertActive) || isResponder;

    if (shouldWatch) {
      console.log(`[Location] Starting watchPosition for ${user?.role}...`);
      geo.startWatching();
    } else {
      geo.stopWatching();
    }

    return () => {
      geo.stopWatching();
    };
  }, [activeAlert?.status, user?.role]);

  // Handle geolocation position updates for Victim User and push to backend
  useEffect(() => {
    if (!activeAlert || user?.role !== 'USER') return;
    if (!geo.latitude || !geo.longitude) return;

    const now = Date.now();
    // Throttle backend updates to once every 10 seconds
    if (now - lastLocationUpdateRef.current < 10000) return;

    lastLocationUpdateRef.current = now;
    alertsService.updateLocation(activeAlert._id, {
      latitude: geo.latitude,
      longitude: geo.longitude,
      accuracy: geo.accuracy || undefined,
      capturedAt: new Date().toISOString(),
    }).catch(err => console.error('Failed to update live location:', err));
  }, [geo.latitude, geo.longitude, activeAlert?._id, user?.role, geo.accuracy]);

  // Handle geolocation position updates for Responders and push to backend, then fetch nearby alerts
  useEffect(() => {
    if (user?.role !== 'RESPONDER') return;
    if (!geo.latitude || !geo.longitude) return;

    const now = Date.now();
    // Throttle backend updates to once every 10 seconds
    if (now - lastLocationUpdateRef.current < 10000) return;

    lastLocationUpdateRef.current = now;
    responderService.updateLocation({
      latitude: geo.latitude,
      longitude: geo.longitude,
      accuracy: geo.accuracy || undefined,
      capturedAt: new Date().toISOString(),
    })
      .then(() => {
        responderService.getNearbyAlerts()
          .then(setNearbyAlerts)
          .catch(err => console.error('Error getting nearby alerts after location update:', err));
      })
      .catch(err => console.error('Failed to update responder location:', err));
  }, [geo.latitude, geo.longitude, user?.role, geo.accuracy]);

  // Bind Socket Event Listeners
  useEffect(() => {
    if (!socket) return;

    // 1. Listen for new active alerts (verified available responders only)
    const onAlertCreated = (payload: any) => {
      console.log('[Socket] alert:created received:', payload);
      if (user?.role === 'RESPONDER') {
        const distStr = payload.distanceKm != null ? `${payload.distanceKm.toFixed(1)} km` : 'nearby';
        addToast({
          type: 'error',
          title: '🚨 Emergency Alert Nearby!',
          description: `A critical safety alert was triggered ${distStr} away.`,
          duration: 10000,
        });
        setNearbyAlerts(prev => {
          // Prevent duplicates
          if (prev.some(a => (a.alertId || a._id) === (payload.alertId || payload._id))) return prev;
          return [payload, ...prev];
        });
      }
    };

    // 2. Listen for responder assignment
    const onAlertAssigned = (payload: any) => {
      console.log('[Socket] alert:assigned received:', payload);
      if (activeAlert && payload.alertId === activeAlert._id) {
        addToast({
          type: 'success',
          title: 'Responder Assigned',
          description: 'A verified responder has accepted your SOS alert.',
        });
        // Trigger background fetch to get populated responder info
        fetchActiveAlert();
      }
    };

    // 3. Listen for status changes
    const onAlertStatusUpdated = (payload: any) => {
      console.log('[Socket] alert:status_updated received:', payload);
      if (activeAlert && payload.alertId === activeAlert._id) {
        addToast({
          type: 'info',
          title: `Status: ${payload.status.replace(/_/g, ' ')}`,
          description: payload.note || `Alert status updated to ${payload.status.toLowerCase()}.`,
        });
        // Update local state and timeline immediately
        setActiveAlert(prev => prev ? { ...prev, status: payload.status, escalationNotes: payload.note } : null);
        setTimeline(prev => [
          ...prev,
          {
            id: `status_${payload.status}_${Date.now()}`,
            type: 'status_update',
            title: `Status: ${payload.status.replace(/_/g, ' ')}`,
            description: payload.note,
            timestamp: payload.updatedAt || new Date().toISOString(),
          }
        ]);
      }
    };

    // 4. Listen for location updates
    const onAlertLocationUpdated = (payload: any) => {
      console.log('[Socket] alert:location_updated received:', payload);
      if (activeAlert && payload.alertId === activeAlert._id) {
        setActiveAlert(prev => {
          if (!prev) return null;
          return {
            ...prev,
            latestLocation: {
              type: 'Point',
              coordinates: [payload.location.longitude, payload.location.latitude],
            },
          };
        });
        setTimeline(prev => {
          // Limit location updates in timeline to avoid bloating
          const locationEvents = prev.filter(e => e.type === 'location_update');
          if (locationEvents.length > 5) {
            // Keep first and last, remove middle
            const first = prev[0];
            const nonLocation = prev.filter(e => e.type !== 'location_update');
            return [
              ...nonLocation,
              {
                id: `loc_${payload.capturedAt}`,
                type: 'location_update',
                title: 'Live location updated',
                description: `Accuracy: ${payload.location.accuracy?.toFixed(1) || 'N/A'}m`,
                timestamp: payload.capturedAt,
              }
            ];
          }
          return [
            ...prev,
            {
              id: `loc_${payload.capturedAt}`,
              type: 'location_update',
              title: 'Live location updated',
              description: `Accuracy: ${payload.location.accuracy?.toFixed(1) || 'N/A'}m`,
              timestamp: payload.capturedAt,
            }
          ];
        });
      }
    };

    // 5. Listen for alert closure/cancellation
    const onAlertClosed = (payload: any) => {
      console.log('[Socket] alert:closed received:', payload);
      if (activeAlert && payload.alertId === activeAlert._id) {
        addToast({
          type: 'success',
          title: 'SOS Incident Closed',
          description: `The emergency incident was marked ${payload.status.toLowerCase()}.`,
        });
        setActiveAlert(null);
        setTimeline([]);
        if (user?.role === 'USER') {
          navigate('/dashboard');
        } else if (user?.role === 'RESPONDER') {
          navigate('/responder');
        }
      }
    };

    socket.on('alert:created', onAlertCreated);
    socket.on('alert:assigned', onAlertAssigned);
    socket.on('alert:status_updated', onAlertStatusUpdated);
    socket.on('alert:location_updated', onAlertLocationUpdated);
    socket.on('alert:closed', onAlertClosed);

    return () => {
      socket.off('alert:created', onAlertCreated);
      socket.off('alert:assigned', onAlertAssigned);
      socket.off('alert:status_updated', onAlertStatusUpdated);
      socket.off('alert:location_updated', onAlertLocationUpdated);
      socket.off('alert:closed', onAlertClosed);
    };
  }, [socket, activeAlert?._id, user?.role, fetchActiveAlert]);

  // Actions
  const triggerSOS = useCallback(async (severity: AlertSeverity = 'HIGH') => {
    setIsTriggering(true);
    try {
      // Get current location synchronously first
      await new Promise<void>((resolve, reject) => {
        geo.getCurrentPosition();
        // Give browser geolocation a short window to fetch coordinates
        let attempts = 0;
        const interval = setInterval(() => {
          if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
              () => {
                clearInterval(interval);
                resolve();
              },
              (err) => {
                clearInterval(interval);
                reject(err);
              },
              { enableHighAccuracy: true }
            );
          } else {
            clearInterval(interval);
            reject(new Error('Geolocation not supported'));
          }
        }, 100);
      });

      // Fetch location from navigator directly or from state if updated
      const coords = await new Promise<GeolocationCoordinates>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve(pos.coords),
          (err) => reject(err),
          { enableHighAccuracy: true }
        );
      });

      const response = await alertsService.triggerSOS({
        triggerMode: 'HOLD',
        severity,
        location: {
          latitude: coords.latitude,
          longitude: coords.longitude,
          accuracy: coords.accuracy,
          capturedAt: new Date().toISOString(),
        },
      });

      addToast({
        type: 'error',
        title: 'Emergency SOS Sent',
        description: `Alert created. ${response.nearbyRespondersNotified} nearby responders notified.`,
        duration: 8000,
      });

      // Refetch to sync active alert state and redirect
      await fetchActiveAlert();
      navigate('/dashboard/sos');
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'SOS Trigger Failed',
        description: err.message || 'Please enable location permissions and try again.',
      });
      throw err;
    } finally {
      setIsTriggering(false);
    }
  }, [geo, fetchActiveAlert, navigate, addToast]);

  const cancelActiveAlert = useCallback(async (reason: string) => {
    if (!activeAlert) return;
    try {
      await alertsService.cancelAlert(activeAlert._id, reason);
      addToast({
        type: 'info',
        title: 'Alert Cancelled',
        description: 'You have cancelled the SOS alert.',
      });
      setActiveAlert(null);
      setTimeline([]);
      navigate('/dashboard');
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Cancellation Failed',
        description: err.message || 'Unable to cancel alert.',
      });
    }
  }, [activeAlert, navigate, addToast]);

  const closeActiveAlert = useCallback(async (reason: string) => {
    if (!activeAlert) return;
    try {
      await alertsService.closeAlert(activeAlert._id, reason);
      addToast({
        type: 'success',
        title: 'Incident Resolved',
        description: 'The incident has been successfully closed.',
      });
      setActiveAlert(null);
      setTimeline([]);
      if (user?.role === 'USER') navigate('/dashboard');
      else if (user?.role === 'RESPONDER') navigate('/responder');
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Closure Failed',
        description: err.message || 'Unable to close alert.',
      });
    }
  }, [activeAlert, user?.role, navigate, addToast]);

  const acceptAlert = useCallback(async (alertId: string) => {
    try {
      await responderService.acceptAlert(alertId);
      addToast({
        type: 'success',
        title: 'SOS Alert Accepted',
        description: 'Please proceed immediately to the victim\'s location.',
      });
      // Remove from nearby alerts list
      setNearbyAlerts(prev => prev.filter(a => (a.alertId || a._id) !== alertId));
      // Fetch active alert details (which will set activeAlert for responder)
      await fetchActiveAlert();
      navigate('/responder/active');
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Acceptance Failed',
        description: err.message || 'Could not accept alert.',
      });
    }
  }, [fetchActiveAlert, navigate, addToast]);

  const declineAlert = useCallback(async (alertId: string) => {
    try {
      await responderService.declineAlert(alertId);
      // Remove from nearby alerts list
      setNearbyAlerts(prev => prev.filter(a => (a.alertId || a._id) !== alertId));
      addToast({
        type: 'info',
        title: 'Alert Declined',
        description: 'You have declined to respond to this alert.',
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Action Failed',
        description: err.message || 'Could not decline alert.',
      });
    }
  }, [addToast]);

  const updateAlertStatus = useCallback(async (status: AlertStatus, note?: string) => {
    if (!activeAlert) return;
    try {
      await responderService.updateAlertStatus(activeAlert._id, status, note);
      addToast({
        type: 'success',
        title: 'Status Updated',
        description: `Alert status updated to ${status.replace(/_/g, ' ')}.`,
      });
      // Local state will be updated via Socket.IO listener,
      // but let's sync immediately just in case
      setActiveAlert(prev => prev ? { ...prev, status, escalationNotes: note } : null);
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Update Failed',
        description: err.message || 'Could not update alert status.',
      });
    }
  }, [activeAlert, addToast]);

  return (
    <AlertContext.Provider
      value={{
        activeAlert,
        timeline,
        nearbyAlerts,
        isTriggering,
        triggerSOS,
        cancelActiveAlert,
        closeActiveAlert,
        acceptAlert,
        declineAlert,
        updateAlertStatus,
        fetchActiveAlert,
        setNearbyAlerts,
      }}
    >
      {children}
    </AlertContext.Provider>
  );
};
