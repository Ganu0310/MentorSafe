import React, { useState, useEffect, useCallback, useEffectEvent } from 'react';
import { MapPin, AlertTriangle, ShieldAlert } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { adminService } from '@/services/admin.service';
import { useSocket } from '@/hooks/useSocket';
import type { Alert } from '@/types';

const alertMarkerIcon = L.divIcon({
  html: `<div class="relative flex items-center justify-center">
           <span class="animate-ping absolute inline-flex h-8 w-8 rounded-full bg-red-400 opacity-75"></span>
           <div class="relative rounded-full w-4 h-4 bg-red-600 border-2 border-white shadow"></div>
         </div>`,
  className: 'custom-leaflet-victim-icon',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

const IncidentMapPage: React.FC = () => {
  const { socket } = useSocket();
  const [activeAlerts, setActiveAlerts] = useState<Alert[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadAlerts = useCallback(async () => {
    try {
      const response = await adminService.getAlerts({ limit: 100 });
      const activeList = (response.items || []).filter(a => 
        ['ACTIVE', 'RESPONDER_ASSIGNED', 'ON_THE_WAY', 'REACHED', 'ESCALATED'].includes(a.status)
      );
      setActiveAlerts(activeList);
    } catch (err) {
      console.error('Error loading active incidents on map:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const onLoadAlertsEvent = useEffectEvent(loadAlerts);

  // Socket updates
  useEffect(() => {
    if (!socket) return;

    socket.emit('admin:join', 'global');

    const onDashboardUpdated = () => {
      onLoadAlertsEvent();
    };

    socket.on('admin:dashboard_updated', onDashboardUpdated);
    
    return () => {
      socket.off('admin:dashboard_updated', onDashboardUpdated);
    };
  }, [socket]);

  const mapCenter: [number, number] = activeAlerts.length > 0
    ? [activeAlerts[0].latestLocation.coordinates[1], activeAlerts[0].latestLocation.coordinates[0]]
    : [19.9975, 73.7898]; // Nashik, India default

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-charcoal-900">Incident Map</h1>
          <p className="text-charcoal-500 mt-1">Live tracking of active emergency requests</p>
        </div>
        <Badge variant={activeAlerts.length > 0 ? 'red' : 'gray'} className="text-sm font-semibold">
          {activeAlerts.length} Incident(s) Active
        </Badge>
      </div>

      <Card padding="none" className="overflow-hidden h-[calc(100vh-180px)] z-0 relative">
        {isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-surface-100">
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-8 border-3 border-navy-200 border-t-navy-600 rounded-full animate-spin" />
              <p className="text-sm text-charcoal-400">Loading map data...</p>
            </div>
          </div>
        ) : activeAlerts.length > 0 ? (
          <MapContainer center={mapCenter} zoom={13} className="h-full w-full">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {activeAlerts.map(alert => (
              <Marker
                key={alert._id}
                position={[alert.latestLocation.coordinates[1], alert.latestLocation.coordinates[0]]}
                icon={alertMarkerIcon}
              >
                <Popup>
                  <div className="p-1 space-y-1">
                    <p className="font-semibold text-charcoal-900 flex items-center gap-1">
                      <AlertTriangle className="w-4 h-4 text-emergency-600" />
                      SOS Incident ({alert._id.slice(-6)})
                    </p>
                    <p className="text-xs text-charcoal-600">
                      <strong>Address:</strong> {alert.addressText || 'N/A'}
                    </p>
                    <p className="text-xs text-charcoal-600">
                      <strong>Status:</strong> <span className="font-medium text-navy-600">{alert.status}</span>
                    </p>
                    <p className="text-xs text-charcoal-600">
                      <strong>Severity:</strong> <span className="font-medium text-emergency-600">{alert.severity}</span>
                    </p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        ) : (
          <div className="h-full bg-surface-100 flex items-center justify-center text-center">
            <div>
              <MapPin className="w-10 h-10 text-charcoal-300 mx-auto mb-2" />
              <p className="text-charcoal-500 font-medium">No Active Incidents</p>
              <p className="text-sm text-charcoal-400 mt-1">There are no active SOS alarms on the platform at the moment.</p>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default IncidentMapPage;
