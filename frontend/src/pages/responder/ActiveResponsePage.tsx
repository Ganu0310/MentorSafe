import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navigation, Clock, Phone, AlertTriangle, CheckCircle, ShieldAlert, ArrowLeft, Send } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { StatusChip } from '@/components/ui/StatusChip';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useAlerts } from '@/hooks/useAlerts';
import { useGeolocation } from '@/hooks/useGeolocation';
import { responderService } from '@/services/responder.service';
import { formatTime } from '@/utils/formatters';

// Override default leaflet icon markers using custom HTML/CSS to prevent Vite import asset issues
const victimIcon = L.divIcon({
  html: `<div class="relative flex items-center justify-center">
           <span class="animate-ping absolute inline-flex h-8 w-8 rounded-full bg-red-400 opacity-75"></span>
           <div class="relative rounded-full w-4 h-4 bg-red-600 border-2 border-white shadow"></div>
         </div>`,
  className: 'custom-leaflet-victim-icon',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

const responderIcon = L.divIcon({
  html: `<div class="relative flex items-center justify-center">
           <span class="animate-ping absolute inline-flex h-6 w-6 rounded-full bg-blue-400 opacity-50"></span>
           <div class="relative rounded-full w-4 h-4 bg-blue-600 border-2 border-white shadow"></div>
         </div>`,
  className: 'custom-leaflet-responder-icon',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

// Component to dynamically re-center map when coordinates change
const ChangeMapCenter: React.FC<{ center: [number, number] }> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
};

const ActiveResponsePage: React.FC = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { activeAlert, timeline, updateAlertStatus, closeActiveAlert } = useAlerts();

  const [showCloseModal, setShowCloseModal] = useState(false);
  const [resolutionReason, setResolutionReason] = useState('');
  const [isResolving, setIsResolving] = useState(false);

  const geo = useGeolocation({ enableHighAccuracy: true });
  const lastLocationUpdateRef = useRef<number>(0);

  // Redirect if there is no active assigned alert
  useEffect(() => {
    if (!activeAlert) {
      navigate('/responder');
    }
  }, [activeAlert, navigate]);

  // Start watching responder's own location in the background
  useEffect(() => {
    if (activeAlert) {
      geo.startWatching();
    } else {
      geo.stopWatching();
    }
    return () => {
      geo.stopWatching();
    };
  }, [activeAlert]);

  // Share responder's live location to backend periodically
  useEffect(() => {
    if (!activeAlert || !geo.latitude || !geo.longitude) return;

    const now = Date.now();
    if (now - lastLocationUpdateRef.current < 10000) return; // 10 seconds throttle

    lastLocationUpdateRef.current = now;
    responderService.updateLocation({
      latitude: geo.latitude,
      longitude: geo.longitude,
      accuracy: geo.accuracy || undefined,
      capturedAt: new Date().toISOString(),
    }).catch(err => console.error('Failed to update responder location:', err));
  }, [geo.latitude, geo.longitude, activeAlert]);

  if (!activeAlert) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-3 border-navy-200 border-t-navy-600 rounded-full animate-spin" />
          <p className="text-sm text-charcoal-400">Loading active response...</p>
        </div>
      </div>
    );
  }

  const victim = activeAlert.userId as any;
  const victimCoords: [number, number] = [activeAlert.latestLocation.coordinates[1], activeAlert.latestLocation.coordinates[0]];
  const responderCoords: [number, number] | null = geo.latitude && geo.longitude ? [geo.latitude, geo.longitude] : null;
  const mapCenter = responderCoords || victimCoords;

  const handleStartJourney = async () => {
    try {
      await updateAlertStatus('ON_THE_WAY', 'Responder is on the way to your location.');
    } catch {
      // Toast displays error
    }
  };

  const handleMarkReached = async () => {
    try {
      await updateAlertStatus('REACHED', 'Responder has arrived at your location.');
    } catch {
      // Toast displays error
    }
  };

  const handleEscalate = async () => {
    const note = prompt('Please enter details or reasons for escalation:');
    if (note === null) return; // Cancelled prompt
    try {
      await updateAlertStatus('ESCALATED', note || 'Incident escalated for additional support.');
    } catch {
      // Toast displays error
    }
  };

  const handleResolveIncident = async () => {
    if (!resolutionReason.trim()) {
      addToast({ type: 'warning', title: 'Please provide a resolution note' });
      return;
    }
    setIsResolving(true);
    try {
      await closeActiveAlert(resolutionReason);
      setShowCloseModal(false);
    } catch {
      // Toast displays error
    } finally {
      setIsResolving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate('/responder')} leftIcon={<ArrowLeft className="w-4 h-4" />}>
          Dashboard
        </Button>
        <h1 className="text-2xl font-bold text-charcoal-900">Active SOS Response</h1>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Side: Map and Details */}
        <div className="lg:col-span-2 space-y-4">
          {/* Map View */}
          <Card padding="none" className="overflow-hidden h-[400px] z-0 relative">
            <MapContainer center={mapCenter} zoom={15} className="h-full w-full">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Marker position={victimCoords} icon={victimIcon}>
                <Popup>
                  <p className="font-semibold">{victim?.fullName || 'Victim'}</p>
                  <p className="text-xs text-charcoal-500">SOS Location</p>
                </Popup>
              </Marker>
              {responderCoords && (
                <Marker position={responderCoords} icon={responderIcon}>
                  <Popup>Your Location</Popup>
                </Marker>
              )}
              <ChangeMapCenter center={mapCenter} />
            </MapContainer>
          </Card>

          {/* Victim Contact Details */}
          <Card>
            <div className="card-padding space-y-3">
              <div className="flex items-center justify-between">
                <CardTitle className="!text-base !mb-0">Victim Contact Details</CardTitle>
                <Badge variant="red" className="uppercase">{activeAlert.severity} SEVERITY</Badge>
              </div>
              <div className="flex items-center gap-4 py-2 px-1">
                <div className="w-12 h-12 bg-navy-100 rounded-full flex items-center justify-center text-navy-700 font-bold text-lg">
                  {victim?.fullName?.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() || 'V'}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-charcoal-800">{victim?.fullName || 'Emergency Victim'}</p>
                  {victim?.phone && (
                    <a href={`tel:${victim.phone}`} className="text-sm text-navy-600 hover:text-navy-700 font-medium flex items-center gap-1.5 mt-0.5">
                      <Phone className="w-3.5 h-3.5" /> Call: {victim.phone}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Side: Status Actions and Timeline */}
        <div className="space-y-4">
          {/* Action Card */}
          <Card className="border-navy-200">
            <div className="card-padding space-y-4">
              <div className="flex items-center justify-between">
                <CardTitle className="!text-base !mb-0">Incident Status</CardTitle>
                <StatusChip status={activeAlert.status} />
              </div>

              {/* Status Action Buttons */}
              <div className="space-y-3 pt-2">
                {activeAlert.status === 'RESPONDER_ASSIGNED' && (
                  <Button variant="primary" fullWidth size="lg" onClick={handleStartJourney} leftIcon={<Navigation className="w-4 h-4" />}>
                    Start Journey (On the Way)
                  </Button>
                )}

                {activeAlert.status === 'ON_THE_WAY' && (
                  <Button variant="primary" fullWidth size="lg" onClick={handleMarkReached} leftIcon={<CheckCircle className="w-4 h-4" />}>
                    Arrived at Destination
                  </Button>
                )}

                {(activeAlert.status === 'REACHED' || activeAlert.status === 'ESCALATED') && (
                  <Button variant="danger" fullWidth size="lg" onClick={() => setShowCloseModal(true)} leftIcon={<CheckCircle className="w-4 h-4" />}>
                    Resolve & Close SOS
                  </Button>
                )}

                {activeAlert.status !== 'ESCALATED' && (
                  <Button variant="secondary" fullWidth onClick={handleEscalate} leftIcon={<ShieldAlert className="w-4 h-4 text-orange-600" />}>
                    Escalate Emergency
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {/* Timeline Card */}
          <Card>
            <div className="card-padding">
              <CardTitle className="!text-base mb-4">Event History</CardTitle>
              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                {timeline.map((event) => (
                  <div key={event.id} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="w-2 h-2 rounded-full bg-navy-500 mt-2" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-charcoal-800">{event.title}</p>
                      {event.description && <p className="text-xs text-charcoal-400 mt-0.5">{event.description}</p>}
                      <p className="text-xs text-charcoal-400 mt-1">{formatTime(event.timestamp)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Resolution Dialog Modal */}
      <Modal isOpen={showCloseModal} onClose={() => setShowCloseModal(false)} title="Close Incident" description="Please provide a resolution summary to close this emergency.">
        <div className="space-y-4">
          <textarea
            value={resolutionReason}
            onChange={(e) => setResolutionReason(e.target.value)}
            placeholder="e.g. Victim escorted safely to police station, family contacts arrived..."
            className="input min-h-[90px] resize-none text-charcoal-800"
            rows={3}
            disabled={isResolving}
          />
          <div className="flex gap-3">
            <Button variant="secondary" fullWidth onClick={() => setShowCloseModal(false)} disabled={isResolving}>Cancel</Button>
            <Button variant="primary" fullWidth onClick={handleResolveIncident} isLoading={isResolving}>Submit & Close SOS</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ActiveResponsePage;
