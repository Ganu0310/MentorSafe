import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Shield, AlertTriangle, Users, MapPin, Clock,
  CheckCircle, ShieldAlert, Phone, Navigation, Trash, RefreshCw
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { StatusChip } from '@/components/ui/StatusChip';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { useSocket } from '@/hooks/useSocket';
import { adminService } from '@/services/admin.service';
import type { Alert, ResponderProfile } from '@/types';
import { formatRelativeTime } from '@/utils/formatters';

// Override default leaflet icon markers using custom HTML/CSS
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

const IncidentDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { socket } = useSocket();

  const [incident, setIncident] = useState<(Alert & { locationTrail: any[] }) | null>(null);
  const [responders, setResponders] = useState<ResponderProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedResponder, setSelectedResponder] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);

  // Status updates
  const [selectedStatus, setSelectedStatus] = useState<any>('');
  const [statusNote, setStatusNote] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Modals
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [closeReason, setCloseReason] = useState('');
  const [isClosing, setIsClosing] = useState(false);

  const [showFalseAlarmModal, setShowFalseAlarmModal] = useState(false);
  const [falseAlarmReason, setFalseAlarmReason] = useState('');
  const [isFlagging, setIsFlagging] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    try {
      const [incidentData, responderList] = await Promise.all([
        adminService.getIncidentDetails(id),
        adminService.getVerifiedResponders(),
      ]);
      setIncident(incidentData);
      setResponders(responderList);
      if (incidentData.status && incidentData.status !== 'CLOSED' && incidentData.status !== 'CANCELLED' && incidentData.status !== 'FALSE_ALARM') {
        setSelectedStatus(incidentData.status);
      }
    } catch (err: any) {
      addToast({ type: 'error', title: 'Load Failed', description: err.message || 'Could not fetch incident details.' });
      navigate('/admin');
    } finally {
      setIsLoading(false);
    }
  }, [id, navigate, addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Sockets for real-time tracking updates
  useEffect(() => {
    if (!socket || !id || !incident) return;

    socket.emit('alert:subscribe', id, (ack: { success: boolean }) => {
      if (ack?.success) {
        console.log(`[Admin Socket] Subscribed to incident room: alert:${id}`);
      }
    });

    const onLocationUpdated = (payload: any) => {
      console.log('[Admin Socket] alert:location_updated received:', payload);
      setIncident(prev => {
        if (!prev) return null;
        const trail = prev.locationTrail || [];
        const matches = trail.some((t: any) => t.capturedAt === payload.capturedAt);
        const newTrail = matches ? trail : [...trail, { location: { coordinates: [payload.location.longitude, payload.location.latitude] }, capturedAt: payload.capturedAt }];
        return {
          ...prev,
          latestLocation: {
            type: 'Point',
            coordinates: [payload.location.longitude, payload.location.latitude],
          },
          locationTrail: newTrail
        };
      });
    };

    const onStatusUpdated = (payload: any) => {
      console.log('[Admin Socket] alert:status_updated received:', payload);
      setIncident(prev => prev ? { ...prev, status: payload.status, escalationNotes: payload.note } : null);
    };

    const onClosed = (payload: any) => {
      console.log('[Admin Socket] alert:closed received:', payload);
      setIncident(prev => prev ? { ...prev, status: payload.status, closedAt: payload.closedAt } : null);
      addToast({ type: 'info', title: 'Incident closed', description: 'This incident was completed or cancelled.' });
    };

    socket.on('alert:location_updated', onLocationUpdated);
    socket.on('alert:status_updated', onStatusUpdated);
    socket.on('alert:closed', onClosed);

    return () => {
      socket.off('alert:location_updated', onLocationUpdated);
      socket.off('alert:status_updated', onStatusUpdated);
      socket.off('alert:closed', onClosed);
    };
  }, [socket, id, incident?._id]);

  const handleAssignResponder = async () => {
    if (!id || !selectedResponder) return;
    setIsAssigning(true);
    try {
      await adminService.assignIncidentResponder(id, selectedResponder);
      addToast({ type: 'success', title: 'Responder Assigned', description: 'Manual responder assignment succeeded.' });
      loadData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Assignment Failed', description: err.message || 'Could not assign responder.' });
    } finally {
      setIsAssigning(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!id || !selectedStatus) return;
    setIsUpdatingStatus(true);
    try {
      await adminService.updateIncidentStatus(id, selectedStatus, statusNote);
      addToast({ type: 'success', title: 'Status Updated', description: `Incident status updated to ${selectedStatus}.` });
      setStatusNote('');
      loadData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Update Failed', description: err.message || 'Could not update status.' });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleCloseIncident = async () => {
    if (!id || !closeReason.trim()) {
      addToast({ type: 'warning', title: 'Reason required', description: 'Please provide a closure summary.' });
      return;
    }
    setIsClosing(true);
    try {
      await adminService.closeIncident(id, closeReason);
      addToast({ type: 'success', title: 'Incident Closed', description: 'The SOS alert has been completed and closed.' });
      setCloseReason('');
      setShowCloseModal(false);
      loadData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Closure Failed', description: err.message || 'Could not close incident.' });
    } finally {
      setIsClosing(false);
    }
  };

  const handleFlagFalseAlarm = async () => {
    if (!id || !falseAlarmReason.trim()) {
      addToast({ type: 'warning', title: 'Reason required', description: 'Please provide a reason.' });
      return;
    }
    setIsFlagging(true);
    try {
      await adminService.updateIncidentStatus(id, 'FALSE_ALARM', falseAlarmReason);
      addToast({ type: 'success', title: 'Flagged False Alarm', description: 'Incident has been marked as a false alarm.' });
      setFalseAlarmReason('');
      setShowFalseAlarmModal(false);
      loadData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Action Failed', description: err.message || 'Could not flag false alarm.' });
    } finally {
      setIsFlagging(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-3 border-navy-200 border-t-navy-600 rounded-full animate-spin" />
          <p className="text-sm text-charcoal-400">Loading incident details...</p>
        </div>
      </div>
    );
  }

  if (!incident) return null;

  const victim = incident.userId as any;
  const responder = incident.assignedResponderId as any;
  const victimCoords: [number, number] = [incident.latestLocation.coordinates[1], incident.latestLocation.coordinates[0]];
  const responderCoords: [number, number] | null = responder?.currentLocation?.coordinates
    ? [responder.currentLocation.coordinates[1], responder.currentLocation.coordinates[0]]
    : null;

  const mapCenter = victimCoords;
  const locationTrailCoords: [number, number][] = (incident.locationTrail || []).map((t: any) => [
    t.location.coordinates[1],
    t.location.coordinates[0]
  ]);

  const isTerminal = ['CLOSED', 'CANCELLED', 'FALSE_ALARM'].includes(incident.status);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => navigate('/admin/alerts')} className="p-2 bg-white border border-surface-200 rounded-xl text-charcoal-600 hover:bg-surface-50 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-charcoal-900 flex items-center gap-2">
              SOS Incident <span className="font-mono text-lg text-charcoal-400">#{incident._id.slice(-6)}</span>
            </h1>
            <p className="text-charcoal-500 text-sm mt-0.5">Emergency Incident Dispatch Control Room</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadData} leftIcon={<RefreshCw className="w-4 h-4" />}>
            Refresh
          </Button>
          <StatusChip status={incident.status} />
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Col: Map and Information */}
        <div className="lg:col-span-2 space-y-6">
          {/* Map view */}
          <Card padding="none" className="overflow-hidden h-[450px] z-0 relative flex flex-col">
            <div className="p-4 border-b border-surface-200 bg-surface-50 flex justify-between items-center">
              <CardTitle className="!text-base !mb-0 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emergency-600" />
                Live Incident Tracking
              </CardTitle>
              <span className="text-xs text-charcoal-400">Updates automatically via WebSockets</span>
            </div>
            <div className="flex-1 relative">
              <MapContainer center={mapCenter} zoom={15} className="h-full w-full">
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker position={victimCoords} icon={victimIcon}>
                  <Popup>
                    <p className="font-semibold">{victim?.fullName || 'Victim'}</p>
                    <p className="text-xs text-charcoal-500">SOS Trigger Coordinates</p>
                  </Popup>
                </Marker>
                {responderCoords && (
                  <Marker position={responderCoords} icon={responderIcon}>
                    <Popup>
                      <p className="font-semibold">Assigned Responder</p>
                      <p className="text-xs text-charcoal-500">{responder?.fullName || 'Responder'}</p>
                    </Popup>
                  </Marker>
                )}
                {locationTrailCoords.length > 1 && (
                  <Polyline positions={locationTrailCoords} color="#dc2626" dashArray="5, 5" weight={3} />
                )}
                <ChangeMapCenter center={mapCenter} />
              </MapContainer>
            </div>
          </Card>

          {/* Details sections */}
          <div className="grid sm:grid-cols-2 gap-6">
            {/* Victim details */}
            <Card>
              <div className="card-padding space-y-3">
                <CardTitle className="!text-base">Victim Information</CardTitle>
                <div className="space-y-2.5">
                  <div>
                    <span className="text-xs text-charcoal-400">Full Name</span>
                    <p className="text-sm font-semibold text-charcoal-800">{victim?.fullName || 'N/A'}</p>
                  </div>
                  {victim?.phone && (
                    <div>
                      <span className="text-xs text-charcoal-400">Phone Number</span>
                      <a href={`tel:${victim.phone}`} className="text-sm font-semibold text-navy-600 hover:text-navy-700 flex items-center gap-1 mt-0.5">
                        <Phone className="w-3.5 h-3.5" /> {victim.phone}
                      </a>
                    </div>
                  )}
                  {victim?.email && (
                    <div>
                      <span className="text-xs text-charcoal-400">Email Address</span>
                      <p className="text-sm font-medium text-charcoal-800 truncate">{victim.email}</p>
                    </div>
                  )}
                  {victim?.profile?.defaultCity && (
                    <div>
                      <span className="text-xs text-charcoal-400">Home City</span>
                      <p className="text-sm font-medium text-charcoal-800">{victim.profile.defaultCity}</p>
                    </div>
                  )}
                </div>
              </div>
            </Card>

            {/* Responder details */}
            <Card>
              <div className="card-padding space-y-3">
                <CardTitle className="!text-base">Assigned Responder</CardTitle>
                {responder ? (
                  <div className="space-y-2.5">
                    <div>
                      <span className="text-xs text-charcoal-400">Full Name</span>
                      <p className="text-sm font-semibold text-charcoal-800">{responder.fullName}</p>
                    </div>
                    {responder.phone && (
                      <div>
                        <span className="text-xs text-charcoal-400">Phone Number</span>
                        <a href={`tel:${responder.phone}`} className="text-sm font-semibold text-navy-600 hover:text-navy-700 flex items-center gap-1 mt-0.5">
                          <Phone className="w-3.5 h-3.5" /> {responder.phone}
                        </a>
                      </div>
                    )}
                    {incident.acceptedAt && (
                      <div>
                        <span className="text-xs text-charcoal-400">Assigned Time</span>
                        <p className="text-sm font-medium text-charcoal-800">
                          {new Date(incident.acceptedAt).toLocaleTimeString()} ({formatRelativeTime(incident.acceptedAt)})
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-6 text-center text-charcoal-400">
                    <Users className="w-8 h-8 text-charcoal-300 mb-2" />
                    <p className="text-sm">No responder assigned yet</p>
                    <p className="text-xs max-w-[200px] mt-0.5">Use the dispatch panel to manually assign a responder.</p>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>

        {/* Right Col: Coordination Dispatch Panel */}
        <div className="space-y-6">
          {/* Dispatch Panel */}
          <Card className={isTerminal ? 'opacity-70' : 'border-navy-200'}>
            <div className="card-padding space-y-4">
              <CardTitle className="!text-base">Safety Dispatch & Coordination</CardTitle>

              {isTerminal ? (
                <div className="p-4 bg-surface-100 rounded-xl text-center text-charcoal-500 text-sm">
                  This incident is fully resolved and locked. No further modifications can be made.
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Assign Responder */}
                  <div className="space-y-1.5 border-b border-surface-100 pb-4">
                    <label className="text-xs font-semibold text-charcoal-500">Manual Responder Assignment</label>
                    <div className="flex gap-2">
                      <select
                        value={selectedResponder}
                        onChange={(e) => setSelectedResponder(e.target.value)}
                        className="input flex-1 !py-1 text-sm bg-surface-50 text-charcoal-800"
                        disabled={isAssigning}
                      >
                        <option value="">-- Choose Verified Responder --</option>
                        {responders
                          .filter(r => r.availabilityStatus !== 'OFFLINE')
                          .map(r => {
                            const u = r.userId as any;
                            return (
                              <option key={r._id} value={u._id}>
                                {u.fullName} ({r.availabilityStatus})
                              </option>
                            );
                          })}
                      </select>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleAssignResponder}
                        isLoading={isAssigning}
                        disabled={!selectedResponder}
                      >
                        Assign
                      </Button>
                    </div>
                  </div>

                  {/* Status transition */}
                  <div className="space-y-1.5 border-b border-surface-100 pb-4">
                    <label className="text-xs font-semibold text-charcoal-500">Incident Status Override</label>
                    <select
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                      className="input !py-1 text-sm bg-surface-50 text-charcoal-800 mb-2"
                      disabled={isUpdatingStatus}
                    >
                      <option value="ACTIVE">Active SOS</option>
                      <option value="RESPONDER_ASSIGNED">Responder Assigned</option>
                      <option value="ON_THE_WAY">On the Way</option>
                      <option value="REACHED">Arrived at Destination</option>
                      <option value="ESCALATED">Escalated</option>
                    </select>
                    <Input
                      placeholder="Status note/reason (optional)..."
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      className="!py-1.5 text-sm"
                      disabled={isUpdatingStatus}
                    />
                    <Button
                      variant="primary"
                      size="sm"
                      fullWidth
                      className="mt-2"
                      onClick={handleUpdateStatus}
                      isLoading={isUpdatingStatus}
                      disabled={selectedStatus === incident.status && !statusNote}
                    >
                      Apply Status Override
                    </Button>
                  </div>

                  {/* Terminal resolve or false alarm */}
                  <div className="space-y-2 pt-2">
                    <Button
                      variant="danger"
                      fullWidth
                      leftIcon={<CheckCircle className="w-4 h-4" />}
                      onClick={() => setShowCloseModal(true)}
                    >
                      Resolve & Close SOS
                    </Button>
                    <Button
                      variant="ghost"
                      fullWidth
                      className="!text-charcoal-400 hover:!text-emergency-600 hover:!bg-emergency-50"
                      leftIcon={<ShieldAlert className="w-4 h-4" />}
                      onClick={() => setShowFalseAlarmModal(true)}
                    >
                      Flag as False Alarm
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Timeline details */}
          <Card>
            <div className="card-padding space-y-4">
              <CardTitle className="!text-base">Incident Timeline</CardTitle>
              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                {incident.closedAt && (
                  <div className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="w-2.5 h-2.5 rounded-full bg-charcoal-400 mt-1.5" />
                      <div className="w-px flex-1 bg-charcoal-200 mt-2" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-charcoal-800">
                        Incident {incident.status === 'FALSE_ALARM' ? 'Flagged False Alarm' : 'Closed'}
                      </p>
                      <p className="text-xs text-charcoal-500 mt-0.5">
                        Reason: {incident.closureReason || 'N/A'}
                      </p>
                      <p className="text-xs text-charcoal-400 mt-1">{new Date(incident.closedAt).toLocaleTimeString()}</p>
                    </div>
                  </div>
                )}

                {incident.escalationNotes && (
                  <div className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="w-2.5 h-2.5 rounded-full bg-orange-500 mt-1.5" />
                      <div className="w-px flex-1 bg-charcoal-200 mt-2" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-orange-600">Escalated Notes Added</p>
                      <p className="text-xs text-charcoal-500 mt-0.5">{incident.escalationNotes}</p>
                      <p className="text-xs text-charcoal-400 mt-1">{new Date(incident.updatedAt).toLocaleTimeString()}</p>
                    </div>
                  </div>
                )}

                {incident.acceptedAt && (
                  <div className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="w-2.5 h-2.5 rounded-full bg-navy-500 mt-1.5" />
                      <div className="w-px flex-1 bg-charcoal-200 mt-2" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-navy-800">Responder Assigned</p>
                      <p className="text-xs text-charcoal-500 mt-0.5">
                        {responder?.fullName || 'Responder'} accepted dispatch request.
                      </p>
                      <p className="text-xs text-charcoal-400 mt-1">{new Date(incident.acceptedAt).toLocaleTimeString()}</p>
                    </div>
                  </div>
                )}

                <div className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-emergency-600 mt-1.5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-charcoal-800">SOS Triggered</p>
                    <p className="text-xs text-charcoal-500 mt-0.5">
                      Trigger Mode: {incident.triggerMode || 'HOLD'}
                    </p>
                    <p className="text-xs text-charcoal-500 mt-0.5">
                      Address: {incident.addressText || 'N/A'}
                    </p>
                    <p className="text-xs text-charcoal-400 mt-1">{new Date(incident.createdAt).toLocaleTimeString()}</p>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Resolution Dialog Modal */}
      <Modal isOpen={showCloseModal} onClose={() => setShowCloseModal(false)} title="Close Incident" description="Provide a resolution summary below. This notifies the victim and logs detail audit data.">
        <div className="space-y-4">
          <textarea
            value={closeReason}
            onChange={(e) => setCloseReason(e.target.value)}
            placeholder="Describe resolution outcome (e.g. Victim resolved situation, campus team accompanied home)..."
            className="input min-h-[90px] resize-none text-charcoal-805"
            rows={3}
            disabled={isClosing}
          />
          <div className="flex gap-3">
            <Button variant="secondary" fullWidth onClick={() => setShowCloseModal(false)} disabled={isClosing}>Cancel</Button>
            <Button variant="danger" fullWidth onClick={handleCloseIncident} isLoading={isClosing}>Close SOS Alert</Button>
          </div>
        </div>
      </Modal>

      {/* False Alarm Dialog Modal */}
      <Modal isOpen={showFalseAlarmModal} onClose={() => setShowFalseAlarmModal(false)} title="Flag False Alarm" description="Identify the reason for flagging this SOS alert as a false alarm.">
        <div className="space-y-4">
          <textarea
            value={falseAlarmReason}
            onChange={(e) => setFalseAlarmReason(e.target.value)}
            placeholder="Describe validation checks (e.g. Accidental click, check-in verification callback)..."
            className="input min-h-[90px] resize-none text-charcoal-805"
            rows={3}
            disabled={isFlagging}
          />
          <div className="flex gap-3">
            <Button variant="secondary" fullWidth onClick={() => setShowFalseAlarmModal(false)} disabled={isFlagging}>Cancel</Button>
            <Button variant="danger" fullWidth onClick={handleFlagFalseAlarm} isLoading={isFlagging}>Flag False Alarm</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default IncidentDetailsPage;
