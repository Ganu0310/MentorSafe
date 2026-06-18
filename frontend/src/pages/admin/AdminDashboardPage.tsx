import React, { useState, useEffect, useCallback, useEffectEvent } from 'react';
import {
  AlertTriangle, Clock, UserCheck, Shield, Users, MapPin,
  TrendingUp, TrendingDown, Bell,
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import { Card, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { adminService } from '@/services/admin.service';
import { useSocket } from '@/hooks/useSocket';
import type { AdminDashboardSummary, Alert } from '@/types';
import { formatDuration } from '@/utils/formatters';

const alertMarkerIcon = L.divIcon({
  html: `<div class="relative flex items-center justify-center">
           <span class="animate-ping absolute inline-flex h-8 w-8 rounded-full bg-red-400 opacity-75"></span>
           <div class="relative rounded-full w-4 h-4 bg-red-600 border-2 border-white shadow"></div>
         </div>`,
  className: 'custom-leaflet-victim-icon',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

const KPICard: React.FC<{
  title: string;
  value: string | number;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
  icon: React.ReactNode;
  color: string;
}> = ({ title, value, change, trend, icon, color }) => (
  <Card hover>
    <div className="card-padding">
      <div className="flex items-center justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          {icon}
        </div>
        {change && (
          <span className={`text-xs font-medium flex items-center gap-0.5 ${
            trend === 'up' ? 'text-success-600' : trend === 'down' ? 'text-emergency-600' : 'text-charcoal-400'
          }`}>
            {trend === 'up' ? <TrendingUp className="w-3 h-3" /> : trend === 'down' ? <TrendingDown className="w-3 h-3" /> : null}
            {change}
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-charcoal-900">{value}</p>
      <p className="text-xs text-charcoal-500 mt-0.5">{title}</p>
    </div>
  </Card>
);

const AdminDashboardPage: React.FC = () => {
  const { socket } = useSocket();
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [activeAlerts, setActiveAlerts] = useState<Alert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activities, setActivities] = useState<Array<{ id: string; text: string; time: string }>>([]);

  const loadData = useCallback(async () => {
    try {
      const [dashSummary, alertsResponse] = await Promise.all([
        adminService.getDashboard(),
        adminService.getAlerts({ limit: 100 })
      ]);
      setSummary(dashSummary);
      
      const activeList = (alertsResponse.items || []).filter(a => 
        ['ACTIVE', 'RESPONDER_ASSIGNED', 'ON_THE_WAY', 'REACHED', 'ESCALATED'].includes(a.status)
      );
      setActiveAlerts(activeList);
    } catch (err) {
      console.error('Error loading admin dashboard:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onLoadDataEvent = useEffectEvent(loadData);

  // Connect to socket admin namespace/room and listen for realtime updates
  useEffect(() => {
    if (!socket) return;

    socket.emit('admin:join', 'global');

    const onDashboardUpdated = (payload: { reason: string; alertId: string }) => {
      console.log('[Socket] admin:dashboard_updated received:', payload);
      // Add to recent activity feed
      const activityText = `Alert ${payload.alertId.slice(-6)}: ${payload.reason.replace(/_/g, ' ')}`;
      setActivities(prev => [{ id: Date.now().toString(), text: activityText, time: new Date().toLocaleTimeString() }, ...prev.slice(0, 9)]);
      
      // Reload stats and active alerts
      onLoadDataEvent();
    };

    const onResponderAvailabilityChanged = (payload: any) => {
      console.log('[Socket] responder:availability_changed received:', payload);
      onLoadDataEvent();
    };

    socket.on('admin:dashboard_updated', onDashboardUpdated);
    socket.on('responder:availability_changed', onResponderAvailabilityChanged);

    return () => {
      socket.off('admin:dashboard_updated', onDashboardUpdated);
      socket.off('responder:availability_changed', onResponderAvailabilityChanged);
    };
  }, [socket]);

  const mapCenter: [number, number] = activeAlerts.length > 0
    ? [activeAlerts[0].latestLocation.coordinates[1], activeAlerts[0].latestLocation.coordinates[0]]
    : [19.9975, 73.7898]; // Nashik, India default

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-charcoal-900">Admin Dashboard</h1>
        <p className="text-charcoal-500 mt-1">Platform overview and incident monitoring</p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Active Alerts" value={isLoading ? '...' : (summary?.activeAlerts ?? 0)} icon={<AlertTriangle className="w-5 h-5 text-emergency-600 animate-pulse" />} color="bg-emergency-100" />
        <KPICard
          title="Avg Response Time"
          value={
            isLoading
              ? '...'
              : summary?.averageResponseTimeMs != null
              ? formatDuration(summary.averageResponseTimeMs / 1000)
              : summary?.averageResponseTime != null
              ? formatDuration(summary.averageResponseTime)
              : '--'
          }
          icon={<Clock className="w-5 h-5 text-warning-600" />}
          color="bg-warning-100"
        />
        <KPICard title="Verified Responders" value={isLoading ? '...' : (summary?.verifiedResponders ?? 0)} icon={<UserCheck className="w-5 h-5 text-success-600" />} color="bg-success-100" />
        <KPICard title="Pending Verifications" value={isLoading ? '...' : (summary?.pendingResponders ?? summary?.pendingVerifications ?? 0)} icon={<Shield className="w-5 h-5 text-navy-600" />} color="bg-navy-100" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Incident Map */}
        <Card padding="none" className="lg:col-span-2 overflow-hidden h-[400px] z-0 flex flex-col">
          <div className="p-4 border-b border-surface-200 flex justify-between items-center bg-surface-50">
            <CardTitle className="!text-base !mb-0">Active Incidents Map</CardTitle>
            <Badge variant={activeAlerts.length > 0 ? 'red' : 'gray'}>
              {activeAlerts.length} Active Alerts
            </Badge>
          </div>
          <div className="flex-1 relative">
            {isLoading ? (
              <div className="absolute inset-0 flex items-center justify-center bg-surface-100">
                <div className="w-8 h-8 border-3 border-navy-200 border-t-navy-600 rounded-full animate-spin" />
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
                      <p className="font-semibold">SOS Alert ({alert._id.slice(-6)})</p>
                      <p className="text-xs text-charcoal-500">Status: {alert.status}</p>
                      <p className="text-xs text-charcoal-500">Severity: {alert.severity}</p>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            ) : (
              <div className="h-full bg-surface-100 flex items-center justify-center">
                <div className="text-center">
                  <MapPin className="w-8 h-8 text-charcoal-300 mx-auto mb-2" />
                  <p className="text-sm text-charcoal-400">No active incidents to display</p>
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Recent Activity */}
        <Card className="flex flex-col h-[400px]">
          <div className="p-4 border-b border-surface-200 bg-surface-50">
            <CardTitle className="!text-base !mb-0">Live Activity Feed</CardTitle>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {activities.length > 0 ? (
              activities.map((act) => (
                <div key={act.id} className="text-sm flex items-start justify-between gap-3 border-b border-surface-100 pb-2">
                  <span className="text-charcoal-700 font-medium">{act.text}</span>
                  <span className="text-xs text-charcoal-400 whitespace-nowrap">{act.time}</span>
                </div>
              ))
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center">
                <Bell className="w-8 h-8 text-charcoal-300 mb-2" />
                <p className="text-sm text-charcoal-400">Waiting for live activity events...</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Additional KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <KPICard title="Alerts Today" value={isLoading ? '...' : (summary?.alertsToday ?? 0)} icon={<AlertTriangle className="w-5 h-5 text-orange-600" />} color="bg-orange-100" />
        <KPICard title="Resources Needing Review" value={isLoading ? '...' : (summary?.resourcesNeedingReview ?? 0)} icon={<Shield className="w-5 h-5 text-warning-600" />} color="bg-warning-100" />
        <KPICard title="Notification Failures" value={isLoading ? '...' : (summary?.notificationFailures ?? summary?.notificationFailureCount ?? 0)} icon={<Bell className="w-5 h-5 text-emergency-600" />} color="bg-emergency-100 animate-pulse" />
      </div>
    </div>
  );
};

export default AdminDashboardPage;
