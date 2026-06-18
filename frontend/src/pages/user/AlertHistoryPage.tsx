import React, { useState, useEffect, useCallback } from 'react';
import { Clock, AlertTriangle, Eye, MapPin, Calendar, User, Info, FileText } from 'lucide-react';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { StatusChip } from '@/components/ui/StatusChip';
import { Modal } from '@/components/ui/Modal';
import { alertsService } from '@/services/alerts.service';
import type { Alert } from '@/types';
import { formatRelativeTime } from '@/utils/formatters';

const alertMarkerIcon = L.divIcon({
  html: `<div class="relative flex items-center justify-center">
           <div class="relative rounded-full w-4 h-4 bg-red-600 border-2 border-white shadow"></div>
         </div>`,
  className: 'custom-leaflet-victim-icon',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

const AlertHistoryPage: React.FC = () => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Modal inspection
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);

  const fetchHistory = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await alertsService.getAlertHistory(page, 10);
      setAlerts(response.items || []);
      setTotalPages(response.totalPages || response.pages || 1);
    } catch (err) {
      console.error('Failed to fetch user alert history:', err);
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-charcoal-900">Alert History</h1>
        <p className="text-charcoal-500 mt-1">Review your past triggered SOS emergency requests and resolutions</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-3 border-navy-200 border-t-navy-600 rounded-full animate-spin" />
        </div>
      ) : alerts.length > 0 ? (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            {alerts.map((alert) => (
              <Card key={alert._id} hover className="border border-border">
                <div className="card-padding space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-xs text-charcoal-400 font-medium">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(alert.createdAt).toLocaleDateString()} at {new Date(alert.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <StatusChip status={alert.status} />
                  </div>

                  <div>
                    <h3 className="font-semibold text-charcoal-800 flex items-center gap-1">
                      <AlertTriangle className="w-4 h-4 text-orange-500" />
                      SOS Alert ({alert._id.slice(-6).toUpperCase()})
                    </h3>
                    <p className="text-xs text-charcoal-500 mt-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-charcoal-400 flex-shrink-0" />
                      <span className="truncate">{alert.addressText || 'Coordinates Captured'}</span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-surface-100 pt-3 flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="red" className="text-[10px] uppercase font-bold">{alert.severity} Severity</Badge>
                      <Badge variant="navy" className="text-[10px] uppercase font-bold">{alert.triggerMode} MODE</Badge>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Eye className="w-3.5 h-3.5" />}
                      onClick={() => setSelectedAlert(alert)}
                    >
                      Inspect Details
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between bg-white border border-border p-4 rounded-xl mt-4">
              <span className="text-xs text-charcoal-500">Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>
                  Previous
                </Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <Card>
          <div className="card-padding flex flex-col items-center justify-center py-16 text-center text-charcoal-400">
            <div className="w-14 h-14 bg-surface-100 rounded-xl flex items-center justify-center mb-4">
              <Clock className="w-7 h-7 text-charcoal-300" />
            </div>
            <h3 className="text-lg font-semibold text-charcoal-700 mb-1">No alert history</h3>
            <p className="text-sm text-charcoal-400 max-w-sm">
              Your past SOS alarms and journey history records will appear here once created.
            </p>
          </div>
        </Card>
      )}

      {/* Inspect Alert Details Modal */}
      <Modal
        isOpen={selectedAlert !== null}
        onClose={() => setSelectedAlert(null)}
        title={`SOS Alert Details (${selectedAlert?._id.slice(-6).toUpperCase()})`}
        description="Detailed metadata review for historical alert dispatch"
      >
        {selectedAlert && (
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            {/* Mini Map */}
            <div className="h-[200px] rounded-xl overflow-hidden border border-border">
              <MapContainer
                center={[selectedAlert.initialLocation.coordinates[1], selectedAlert.initialLocation.coordinates[0]]}
                zoom={14}
                className="h-full w-full"
                zoomControl={false}
                attributionControl={false}
              >
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <Marker
                  position={[selectedAlert.initialLocation.coordinates[1], selectedAlert.initialLocation.coordinates[0]]}
                  icon={alertMarkerIcon}
                />
              </MapContainer>
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 bg-surface-50 rounded-xl">
                <span className="text-xs text-charcoal-400 block mb-0.5">Status</span>
                <StatusChip status={selectedAlert.status} />
              </div>
              <div className="p-3 bg-surface-50 rounded-xl">
                <span className="text-xs text-charcoal-400 block mb-0.5">Severity</span>
                <span className="font-semibold text-charcoal-800">{selectedAlert.severity}</span>
              </div>
              <div className="p-3 bg-surface-50 rounded-xl col-span-2">
                <span className="text-xs text-charcoal-400 block mb-0.5">Capture Address</span>
                <p className="font-medium text-charcoal-800 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-charcoal-400" />
                  {selectedAlert.addressText || 'Coordinates Only'}
                </p>
              </div>
              {selectedAlert.assignedResponderId && (
                <div className="p-3 bg-surface-50 rounded-xl col-span-2 flex items-center gap-3">
                  <div className="w-8 h-8 bg-navy-100 rounded-full flex items-center justify-center text-navy-700 font-bold">
                    R
                  </div>
                  <div>
                    <span className="text-xs text-charcoal-400 block">Assigned responder</span>
                    <p className="font-semibold text-charcoal-800">
                      {typeof selectedAlert.assignedResponderId === 'object'
                        ? (selectedAlert.assignedResponderId as any).fullName
                        : 'Verified Responder'}
                    </p>
                  </div>
                </div>
              )}
              {selectedAlert.closureReason && (
                <div className="p-3 bg-surface-50 rounded-xl col-span-2">
                  <span className="text-xs text-charcoal-400 block mb-0.5">Resolution Notes</span>
                  <p className="text-charcoal-700 text-xs leading-relaxed font-medium">
                    {selectedAlert.closureReason}
                  </p>
                </div>
              )}
              {selectedAlert.cancellationReason && (
                <div className="p-3 bg-surface-50 rounded-xl col-span-2">
                  <span className="text-xs text-charcoal-400 block mb-0.5">Cancellation Reason</span>
                  <p className="text-charcoal-700 text-xs leading-relaxed font-medium">
                    {selectedAlert.cancellationReason}
                  </p>
                </div>
              )}
            </div>

            <Button variant="secondary" fullWidth onClick={() => setSelectedAlert(null)}>
              Close Review
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AlertHistoryPage;
