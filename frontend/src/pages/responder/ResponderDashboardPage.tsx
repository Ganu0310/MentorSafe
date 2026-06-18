import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Radio, MapPin, Clock, AlertTriangle, CheckCircle } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/hooks/useAuth';
import { useAlerts } from '@/hooks/useAlerts';
import { responderService } from '@/services/responder.service';
import type { ResponderProfile, AvailabilityStatus } from '@/types';
import { formatRelativeTime, formatDistance } from '@/utils/formatters';

const ResponderDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { nearbyAlerts, acceptAlert, declineAlert, activeAlert } = useAlerts();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<ResponderProfile | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isUpdatingAvailability, setIsUpdatingAvailability] = useState(false);

  const fetchProfile = useCallback(async () => {
    try {
      const p = await responderService.getProfile();
      setProfile(p);
    } catch (err) {
      console.error('Failed to get responder profile:', err);
    } finally {
      setIsLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    if (activeAlert) {
      navigate('/responder/active');
    }
  }, [activeAlert, navigate]);

  const handleAvailabilityChange = async (status: AvailabilityStatus) => {
    if (!profile) return;
    setIsUpdatingAvailability(true);
    try {
      await responderService.setAvailability(status);
      setProfile(prev => prev ? { ...prev, availabilityStatus: status } : null);
    } catch (err) {
      console.error('Failed to set availability:', err);
    } finally {
      setIsUpdatingAvailability(false);
    }
  };

  const isVerified = profile?.verificationStatus === 'VERIFIED';
  const availability = profile?.availabilityStatus || 'OFFLINE';
  const verificationStatus = profile?.verificationStatus || 'PENDING';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-charcoal-900">Responder Dashboard</h1>
          <p className="text-charcoal-500 mt-1">Manage your availability and respond to alerts</p>
        </div>
        {isLoadingProfile ? (
          <div className="w-6 h-6 border-2 border-navy-200 border-t-navy-600 rounded-full animate-spin" />
        ) : (
          <Badge variant={availability === 'AVAILABLE' ? 'green' : availability === 'BUSY' ? 'amber' : 'gray'} dot>
            {availability}
          </Badge>
        )}
      </div>

      {/* Verification & Availability */}
      <div className="grid sm:grid-cols-2 gap-4">
        <Card>
          <div className="card-padding">
            <div className="flex items-center gap-3 mb-4">
              <div className={cnIconBg(verificationStatus)}>
                <Shield className={cnIconColor(verificationStatus)} />
              </div>
              <div>
                <CardTitle className="!text-base !mb-0">Verification Status</CardTitle>
                {renderVerificationBadge(verificationStatus)}
              </div>
            </div>
            <p className="text-sm text-charcoal-500">
              {verificationStatus === 'PENDING' && "Your verification documents are being reviewed by an administrator. You'll be notified once approved."}
              {verificationStatus === 'VERIFIED' && 'Your responder profile is fully verified. You can toggle your availability below to respond to emergencies.'}
              {verificationStatus === 'REJECTED' && `Your application was rejected. Reason: ${profile?.rejectionReason || 'N/A'}. Please contact support.`}
              {verificationStatus === 'SUSPENDED' && 'Your account is currently suspended. Please contact safety admin support for details.'}
            </p>
          </div>
        </Card>

        <Card>
          <div className="card-padding">
            <CardTitle className="!text-base mb-4">Availability</CardTitle>
            <div className="flex gap-2">
              {(['AVAILABLE', 'BUSY', 'OFFLINE'] as const).map((status) => (
                <button
                  type="button"
                  key={status}
                  disabled={isUpdatingAvailability || !isVerified || isLoadingProfile}
                  onClick={() => handleAvailabilityChange(status)}
                  className={`flex-1 py-2.5 text-sm font-medium rounded-button transition-all ${
                    availability === status
                      ? status === 'AVAILABLE' ? 'bg-success-100 text-success-700 border border-success-200 shadow-sm'
                        : status === 'BUSY' ? 'bg-warning-100 text-warning-700 border border-warning-200 shadow-sm'
                        : 'bg-charcoal-100 text-charcoal-600 border border-charcoal-200 shadow-sm'
                      : 'bg-surface-50 text-charcoal-500 border border-transparent hover:bg-surface-100 disabled:opacity-50'
                  }`}
                >
                  {status.charAt(0) + status.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Nearby Alerts */}
      <Card>
        <div className="card-padding">
          <CardTitle className="!text-base mb-4">Nearby Alerts</CardTitle>
          {isLoadingProfile ? (
            <div className="flex justify-center py-6">
              <div className="w-8 h-8 border-3 border-navy-200 border-t-navy-600 rounded-full animate-spin" />
            </div>
          ) : !isVerified ? (
            <div className="flex flex-col items-center justify-center py-6 text-center text-charcoal-400">
              <Shield className="w-10 h-10 text-charcoal-300 mb-2" />
              <p className="text-sm">Verification Required</p>
              <p className="text-xs">You must be a verified responder to view and accept active alerts.</p>
            </div>
          ) : availability !== 'AVAILABLE' ? (
            <div className="flex flex-col items-center justify-center py-6 text-center text-charcoal-400">
              <Radio className="w-10 h-10 text-charcoal-300 mb-2" />
              <p className="text-sm">You are currently {availability.toLowerCase()}</p>
              <p className="text-xs">Set your availability to "Available" to receive active SOS alerts in your service area.</p>
            </div>
          ) : nearbyAlerts.length > 0 ? (
            <div className="space-y-4">
              {nearbyAlerts.map((alert) => {
                const id = alert.alertId || alert._id || '';
                return (
                  <div key={id} className="border border-border rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-surface-50 hover:bg-surface-0 transition-colors">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-emergency-100 rounded-full flex items-center justify-center flex-shrink-0 animate-pulse mt-1 sm:mt-0">
                        <AlertTriangle className="w-5 h-5 text-emergency-600" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="red" className="uppercase font-bold tracking-wide">{alert.severity} Severity</Badge>
                          <span className="text-xs text-charcoal-400 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> {formatRelativeTime(alert.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm text-charcoal-600 mt-1 flex items-center gap-1">
                          <MapPin className="w-4 h-4 text-charcoal-400" /> {formatDistance(alert.distanceKm ?? 0)} away
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <Button variant="secondary" size="sm" className="flex-1 sm:flex-none" onClick={() => declineAlert(id)}>
                        Decline
                      </Button>
                      <Button variant="danger" size="sm" className="flex-1 sm:flex-none" onClick={() => acceptAlert(id)}>
                        Accept SOS
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="w-14 h-14 bg-surface-100 rounded-xl flex items-center justify-center mb-3">
                <Radio className="w-7 h-7 text-charcoal-300" />
              </div>
              <p className="text-sm text-charcoal-500 mb-1">No active alerts nearby</p>
              <p className="text-xs text-charcoal-400">You'll be notified when someone needs help in your area</p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

// CSS Class Helper functions
const cnIconBg = (status: string) => {
  if (status === 'VERIFIED') return 'w-10 h-10 bg-success-100 rounded-xl flex items-center justify-center';
  if (status === 'PENDING') return 'w-10 h-10 bg-warning-100 rounded-xl flex items-center justify-center';
  return 'w-10 h-10 bg-emergency-100 rounded-xl flex items-center justify-center';
};

const cnIconColor = (status: string) => {
  if (status === 'VERIFIED') return 'w-5 h-5 text-success-600';
  if (status === 'PENDING') return 'w-5 h-5 text-warning-600';
  return 'w-5 h-5 text-emergency-600';
};

const renderVerificationBadge = (status: string) => {
  if (status === 'VERIFIED') return <Badge variant="green" className="mt-1">Verified</Badge>;
  if (status === 'PENDING') return <Badge variant="amber" className="mt-1">Pending Review</Badge>;
  if (status === 'REJECTED') return <Badge variant="red" className="mt-1">Rejected</Badge>;
  return <Badge variant="red" className="mt-1">Suspended</Badge>;
};

export default ResponderDashboardPage;
