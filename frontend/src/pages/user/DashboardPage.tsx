import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { m } from 'framer-motion';
import {
  Radio, Users, MapPin, Clock, ChevronRight, Shield,
  AlertTriangle, CheckCircle2, UserPlus, Map, Phone,
} from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { StatusChip } from '@/components/ui/StatusChip';
import { useAuth } from '@/hooks/useAuth';
import { useGeolocation } from '@/hooks/useGeolocation';
import { EMERGENCY_NUMBERS, SOS_HOLD_DURATION } from '@/utils/constants';
import { formatRelativeTime } from '@/utils/formatters';
import { cn } from '@/utils/cn';
import { alertsService } from '@/services/alerts.service';
import { useToast } from '@/components/ui/Toast';
import type { Alert } from '@/types';

import { useAlerts } from '@/hooks/useAlerts';
import { contactsService } from '@/services/contacts.service';

// ===== SOS BUTTON COMPONENT =====
const SOSButton: React.FC<{ onTrigger: () => void; disabled?: boolean }> = ({ onTrigger, disabled }) => {
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const holdTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);

  const startHold = useCallback(() => {
    if (disabled) return;
    setIsHolding(true);
    startTimeRef.current = Date.now();

    holdTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const progress = Math.min(elapsed / SOS_HOLD_DURATION, 1);
      setHoldProgress(progress);

      if (progress >= 1) {
        clearInterval(holdTimerRef.current!);
        onTrigger();
        setIsHolding(false);
        setHoldProgress(0);
      }
    }, 16);
  }, [disabled, onTrigger]);

  const cancelHold = useCallback(() => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
    }
    setIsHolding(false);
    setHoldProgress(0);
  }, []);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    };
  }, []);

  const circumference = 2 * Math.PI * 52;
  const strokeDashoffset = circumference * (1 - holdProgress);

  return (
    <div className="relative flex items-center justify-center">
      {/* Pulse rings */}
      {!isHolding && (
        <>
          <div className="absolute w-32 h-32 sm:w-36 sm:h-36 rounded-full border-2 border-emergency-200 animate-sos-ring" />
          <div className="absolute w-32 h-32 sm:w-36 sm:h-36 rounded-full border-2 border-emergency-200 animate-sos-ring" style={{ animationDelay: '0.5s' }} />
        </>
      )}

      {/* Progress ring */}
      {isHolding && (
        <svg className="absolute w-32 h-32 sm:w-36 sm:h-36 -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="52" fill="none" stroke="#fee2e2" strokeWidth="4" />
          <circle
            cx="60" cy="60" r="52" fill="none"
            stroke="#dc2626" strokeWidth="4"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-none"
          />
        </svg>
      )}

      {/* Button */}
      <button
        type="button"
        className={cn(
          'sos-button z-10',
          isHolding && '!animate-none scale-95',
          disabled && 'opacity-50 cursor-not-allowed !animate-none'
        )}
        onMouseDown={startHold}
        onMouseUp={cancelHold}
        onMouseLeave={cancelHold}
        onTouchStart={startHold}
        onTouchEnd={cancelHold}
        disabled={disabled}
        aria-label="Send SOS emergency alert. Hold for 3 seconds to trigger."
        role="button"
      >
        <span className="flex flex-col items-center">
          <Radio className="w-6 h-6 sm:w-7 sm:h-7 mb-1" />
          <span className="text-sm sm:text-base">SOS</span>
        </span>
      </button>

      {/* Hold instruction */}
      <p className="absolute -bottom-8 text-xs text-charcoal-400 font-medium whitespace-nowrap">
        {isHolding ? 'Keep holding...' : 'Hold for 3 seconds'}
      </p>
    </div>
  );
};

// ===== DASHBOARD PAGE =====
const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const geo = useGeolocation();
  const { triggerSOS, isTriggering, activeAlert } = useAlerts();

  const [contactsCount, setContactsCount] = useState(0);
  const [recentAlerts, setRecentAlerts] = useState<Alert[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);

  useEffect(() => {
    if (activeAlert) {
      navigate('/dashboard/sos');
    }
  }, [activeAlert, navigate]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [contacts, alertHistory] = await Promise.all([
          contactsService.getContacts(),
          alertsService.getAlertHistory(1, 5)
        ]);
        setContactsCount(contacts.length);
        setRecentAlerts(alertHistory.items || []);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setIsLoadingData(false);
      }
    };

    if (user) {
      loadData();
    }
  }, [user]);

  const handleSOSTrigger = async () => {
    try {
      await triggerSOS('HIGH');
    } catch {
      // Toast displayed in triggerSOS
    }
  };

  // Profile completion calculation
  const profileChecks = [
    { label: 'Profile created', done: true },
    { label: 'Phone number added', done: !!user?.phone },
    { label: 'Emergency contacts', done: contactsCount > 0 },
    { label: 'Location permission', done: geo.permissionState === 'granted' },
    { label: 'Consent reviewed', done: user?.consent?.shareLocationDuringEmergency !== undefined },
  ];
  const completionPercent = Math.round((profileChecks.filter((c) => c.done).length / profileChecks.length) * 100);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-charcoal-900">
          Hello, {user?.fullName?.split(' ')[0] || 'there'} 👋
        </h1>
        <p className="text-charcoal-500 mt-1">Your safety dashboard</p>
      </div>

      {/* SOS Section */}
      <Card padding="large" className="!bg-gradient-to-br from-surface-0 to-emergency-50/30 !border-emergency-100">
        <div className="flex flex-col sm:flex-row items-center gap-8 sm:gap-12">
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-xl font-bold text-charcoal-900 mb-2">Emergency SOS</h2>
            <p className="text-sm text-charcoal-500 mb-4">
              Hold the SOS button for 3 seconds to trigger an emergency alert. Your trusted contacts and nearby responders will be notified with your live location.
            </p>
            <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
              <Badge variant="red" dot>
                <Phone className="w-3 h-3" /> Emergency: {EMERGENCY_NUMBERS.EMERGENCY}
              </Badge>
              <Badge variant="red" dot>
                Women Helpline: {EMERGENCY_NUMBERS.WOMEN_HELPLINE}
              </Badge>
            </div>
          </div>
          <div className="flex-shrink-0 py-4">
            <SOSButton onTrigger={handleSOSTrigger} disabled={isTriggering} />
          </div>
        </div>
      </Card>

      {/* Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Profile Completion */}
        <Card hover className="cursor-pointer" onClick={() => navigate('/dashboard/profile')}>
          <div className="card-padding">
            <div className="flex items-center justify-between mb-4">
              <CardTitle className="!text-base">Safety Profile</CardTitle>
              <ChevronRight className="w-4 h-4 text-charcoal-400" />
            </div>

            {/* Progress bar */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs text-charcoal-500">Completion</span>
                <span className="text-xs font-semibold text-charcoal-700">{completionPercent}%</span>
              </div>
              <div className="h-2 bg-surface-100 rounded-full overflow-hidden">
                <m.div
                  initial={{ width: 0 }}
                  animate={{ width: `${completionPercent}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className={cn(
                    'h-full rounded-full',
                    completionPercent === 100 ? 'bg-success-500' : 'bg-navy-500'
                  )}
                />
              </div>
            </div>

            <ul className="space-y-2">
              {profileChecks.map((check) => (
                <li key={check.label} className="flex items-center gap-2 text-sm">
                  {check.done ? (
                    <CheckCircle2 className="w-4 h-4 text-success-500 flex-shrink-0" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border-2 border-charcoal-200 flex-shrink-0" />
                  )}
                  <span className={check.done ? 'text-charcoal-600' : 'text-charcoal-400'}>{check.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        {/* Emergency Contacts */}
        <Card hover className="cursor-pointer" onClick={() => navigate('/dashboard/contacts')}>
          <div className="card-padding">
            <div className="flex items-center justify-between mb-4">
              <CardTitle className="!text-base">Trusted Contacts</CardTitle>
              <ChevronRight className="w-4 h-4 text-charcoal-400" />
            </div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-navy-100 rounded-xl flex items-center justify-center">
                <Users className="w-5 h-5 text-navy-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-charcoal-900">
                  {isLoadingData ? '...' : contactsCount}
                </p>
                <p className="text-xs text-charcoal-500">contacts added</p>
              </div>
            </div>
            <Button variant="secondary" size="sm" fullWidth leftIcon={<UserPlus className="w-4 h-4" />}>
              Manage Contacts
            </Button>
          </div>
        </Card>

        {/* Safe Zones */}
        <Card hover className="cursor-pointer" onClick={() => navigate('/dashboard/safe-zones')}>
          <div className="card-padding">
            <div className="flex items-center justify-between mb-4">
              <CardTitle className="!text-base">Nearby Safe Zones</CardTitle>
              <ChevronRight className="w-4 h-4 text-charcoal-400" />
            </div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-success-100 rounded-xl flex items-center justify-center">
                <Map className="w-5 h-5 text-success-600" />
              </div>
              <div>
                <p className="text-sm text-charcoal-600">Police stations, hospitals, helplines, and safe zones near you.</p>
              </div>
            </div>
            <Button variant="secondary" size="sm" fullWidth leftIcon={<MapPin className="w-4 h-4" />}>
              View Map
            </Button>
          </div>
        </Card>
      </div>

      {/* Recent Alerts */}
      <Card>
        <div className="card-padding">
          <div className="flex items-center justify-between mb-4">
            <CardTitle className="!text-base">Recent Alerts</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard/history')}>
              View All
            </Button>
          </div>

          {isLoadingData ? (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 border-2 border-navy-200 border-t-navy-600 rounded-full animate-spin" />
            </div>
          ) : recentAlerts.length > 0 ? (
            <div className="divide-y divide-border">
              {recentAlerts.map((alert) => (
                <div key={alert._id} className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-surface-100 flex items-center justify-center">
                      <AlertTriangle className={cn("w-4 h-4", alert.severity === 'CRITICAL' ? 'text-emergency-500' : 'text-orange-500')} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-charcoal-800">{alert.addressText || 'SOS Alert'}</p>
                      <p className="text-xs text-charcoal-400">{formatRelativeTime(alert.createdAt)}</p>
                    </div>
                  </div>
                  <StatusChip status={alert.status} />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="w-12 h-12 bg-surface-100 rounded-xl flex items-center justify-center mb-3">
                <Clock className="w-6 h-6 text-charcoal-300" />
              </div>
              <p className="text-sm text-charcoal-500 mb-1">No alerts yet</p>
              <p className="text-xs text-charcoal-400">Your alert history will appear here</p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

export default DashboardPage;
