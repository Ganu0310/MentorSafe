import React, { useState, useEffect } from 'react';
import { MapPin, Phone, Mail, Globe, Navigation, Shield, Heart, Info, AlertTriangle } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import { Card, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useGeolocation } from '@/hooks/useGeolocation';
import { resourcesService } from '@/services/resources.service';
import type { SafetyResource, ResourceType } from '@/types';

// Helper component to handle dynamic map center updates
const ChangeView: React.FC<{ center: [number, number]; zoom: number }> = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
};

// Custom marker icons
const userMarkerIcon = L.divIcon({
  html: `<div class="relative flex items-center justify-center">
           <div class="absolute rounded-full w-8 h-8 bg-navy-500/35 animate-ping"></div>
           <div class="relative rounded-full w-4 h-4 bg-navy-600 border-2 border-white shadow-lg"></div>
         </div>`,
  className: 'custom-user-icon',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

const resourceMarkerIcon = (type: ResourceType) => {
  let color = 'bg-success-600';
  if (type === 'POLICE_STATION') color = 'bg-navy-600';
  if (type === 'HOSPITAL') color = 'bg-emergency-600';
  if (type === 'NGO') color = 'bg-purple-600';
  if (type === 'ONE_STOP_CENTER') color = 'bg-indigo-600';
  if (type === 'HELPLINE') color = 'bg-warning-600';
  if (type === 'CAMPUS_SECURITY') color = 'bg-charcoal-700';

  return L.divIcon({
    html: `<div class="relative flex items-center justify-center">
             <div class="relative rounded-full w-5 h-5 ${color} border-2 border-white shadow-md flex items-center justify-center text-[10px] text-white font-bold">
             </div>
           </div>`,
    className: 'custom-resource-icon',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
};

const CATEGORIES = [
  { type: 'POLICE_STATION' as ResourceType, label: 'Police Stations', icon: '🛡️', color: 'border-navy-500/20 hover:bg-navy-50/50' },
  { type: 'HOSPITAL' as ResourceType, label: 'Hospitals', icon: '🏥', color: 'border-emergency-500/20 hover:bg-emergency-50/50' },
  { type: 'NGO' as ResourceType, label: 'NGOs / Support', icon: '❤️', color: 'border-purple-500/20 hover:bg-purple-50/50' },
  { type: 'ONE_STOP_CENTER' as ResourceType, label: 'One-Stop Centers', icon: '🏢', color: 'border-indigo-500/20 hover:bg-indigo-50/50' },
  { type: 'HELPLINE' as ResourceType, label: 'Helplines', icon: '📞', color: 'border-warning-500/20 hover:bg-warning-50/50' },
  { type: 'CAMPUS_SECURITY' as ResourceType, label: 'Campus Security', icon: '🎓', color: 'border-charcoal-500/20 hover:bg-charcoal-50/50' },
  { type: 'SAFE_ZONE' as ResourceType, label: 'Safe Zones', icon: '✅', color: 'border-success-500/20 hover:bg-success-50/50' },
];

const SafeZonesPage: React.FC = () => {
  const geo = useGeolocation({ watchOnMount: true });
  const [resources, setResources] = useState<SafetyResource[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<ResourceType | null>(null);
  const [selectedResource, setSelectedResource] = useState<SafetyResource | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mapCenter, setMapCenter] = useState<[number, number]>([19.0760, 72.8777]); // Default Mumbai
  const [zoomLevel, setZoomLevel] = useState(13);

  // Load resources based on geolocation or general list
  useEffect(() => {
    const loadResources = async () => {
      setIsLoading(true);
      try {
        if (geo.latitude && geo.longitude) {
          setMapCenter([geo.latitude, geo.longitude]);
          setZoomLevel(14);
          const data = await resourcesService.getNearbyResources(geo.latitude, geo.longitude, 15);
          setResources(data);
        } else {
          const data = await resourcesService.getResources({ limit: 150 });
          setResources(data.items || []);
        }
      } catch (err) {
        console.error('Failed to load safety resources:', err);
      } finally {
        setIsLoading(false);
      }
    };
    loadResources();
  }, [geo.latitude, geo.longitude]);

  // Filter resources based on category select
  const filteredResources = selectedCategory
    ? resources.filter((r) => r.resourceType === selectedCategory)
    : resources;

  const getCount = (type: ResourceType) => {
    return resources.filter((r) => r.resourceType === type).length;
  };

  const handleResourceSelect = (res: SafetyResource) => {
    setSelectedResource(res);
    if (res.location?.coordinates) {
      setMapCenter([res.location.coordinates[1], res.location.coordinates[0]]);
      setZoomLevel(15);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-charcoal-900 flex items-center gap-2">
          <Shield className="w-6 h-6 text-navy-600" /> Safe Zones & Resources
        </h1>
        <p className="text-charcoal-500 mt-1">Verified emergency helper resources, safe spaces, and contact helplines nearby</p>
      </div>

      {/* Map View */}
      <Card padding="none" className="overflow-hidden border border-surface-200 shadow-sm relative">
        <div className="h-[400px] z-0">
          <MapContainer center={mapCenter} zoom={zoomLevel} className="h-full w-full">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <ChangeView center={mapCenter} zoom={zoomLevel} />

            {/* User Location */}
            {geo.latitude && geo.longitude && (
              <Marker position={[geo.latitude, geo.longitude]} icon={userMarkerIcon}>
                <Popup>
                  <div className="text-xs font-semibold">Your Current Location</div>
                </Popup>
              </Marker>
            )}

            {/* Resources Markers */}
            {filteredResources
              .filter((r) => r.location?.coordinates && r.location.coordinates.length === 2)
              .map((res) => (
                <Marker
                  key={res._id}
                  position={[res.location.coordinates[1], res.location.coordinates[0]]}
                  icon={resourceMarkerIcon(res.resourceType)}
                >
                  <Popup>
                    <div className="space-y-1 max-w-[200px]">
                      <p className="font-bold text-charcoal-900 text-sm leading-tight">{res.name}</p>
                      <p className="text-2xs text-charcoal-500">{res.address}</p>
                      {res.phone && (
                        <a
                          href={`tel:${res.phone}`}
                          className="flex items-center gap-1 text-xs text-navy-600 font-semibold mt-1.5"
                        >
                          <Phone className="w-3 h-3" /> Call: {res.phone}
                        </a>
                      )}
                    </div>
                  </Popup>
                </Marker>
              ))}
          </MapContainer>
        </div>

        {/* Floating status / info */}
        {!geo.latitude && (
          <div className="absolute top-3 right-3 z-[400] bg-white/95 backdrop-blur-sm border border-charcoal-100 rounded-lg p-2.5 shadow-md max-w-xs text-left">
            <div className="flex gap-2 text-charcoal-600 text-xs">
              <Info className="w-4 h-4 text-navy-600 flex-shrink-0" />
              <div>
                <p className="font-semibold text-charcoal-800">Location Access Off</p>
                <p className="text-charcoal-500 mt-0.5 leading-normal">
                  Showing default resources. Enable browser location permission to view services near you.
                </p>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* Categories Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {CATEGORIES.map((cat) => {
          const count = getCount(cat.type);
          const isSelected = selectedCategory === cat.type;
          return (
            <button
              type="button"
              key={cat.type}
              onClick={() => setSelectedCategory(isSelected ? null : cat.type)}
              className={`p-3.5 border rounded-xl flex flex-col items-center justify-center text-center transition-all ${cat.color} ${
                isSelected
                  ? 'bg-navy-950 border-navy-950 text-white shadow-md scale-98'
                  : 'bg-white text-charcoal-700 hover:shadow-sm'
              }`}
            >
              <span className="text-xl mb-1.5">{cat.icon}</span>
              <span className="text-xs font-semibold block leading-tight">{cat.label}</span>
              <span className={`text-[10px] mt-1 px-1.5 py-0.5 rounded-full font-bold ${
                isSelected ? 'bg-white/20 text-white' : 'bg-surface-100 text-charcoal-500'
              }`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Resource Listings */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left lists (2 cols on large) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-charcoal-800">
              {selectedCategory
                ? `${CATEGORIES.find((c) => c.type === selectedCategory)?.label}`
                : 'All Safety Resources'}
              <span className="text-sm font-normal text-charcoal-400 ml-2">
                ({filteredResources.length} items found)
              </span>
            </h3>
            {selectedCategory && (
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                className="text-xs text-navy-600 font-semibold hover:underline"
              >
                Clear Filter
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="text-center py-12 bg-white border border-surface-200 rounded-card">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-navy-600 mx-auto"></div>
              <p className="text-sm text-charcoal-400 mt-3">Loading safety resources...</p>
            </div>
          ) : filteredResources.length === 0 ? (
            <div className="text-center py-12 bg-white border border-surface-200 rounded-card">
              <MapPin className="w-10 h-10 text-charcoal-300 mx-auto mb-2" />
              <p className="text-charcoal-600 font-medium">No resources found</p>
              <p className="text-xs text-charcoal-400 mt-1">Try selecting another category or clearing filters</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto pr-1">
              {filteredResources.map((res) => {
                const isSelected = selectedResource?._id === res._id;
                return (
                  <div
                    key={res._id}
                    onClick={() => handleResourceSelect(res)}
                    className={`p-4 border rounded-xl cursor-pointer transition-all ${
                      isSelected
                        ? 'border-navy-600 bg-navy-50/20 shadow-sm'
                        : 'border-surface-200 bg-white hover:border-surface-350 hover:shadow-xs'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <h4 className="font-bold text-charcoal-800 text-sm leading-tight">{res.name}</h4>
                      <Badge variant={res.verificationStatus === 'VERIFIED' ? 'green' : 'amber'}>
                        {res.verificationStatus === 'VERIFIED' ? 'Verified' : 'Needs Review'}
                      </Badge>
                    </div>

                    <p className="text-xs text-charcoal-500 mt-1.5 leading-normal flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-charcoal-400 mt-0.5 flex-shrink-0" />
                      <span>{res.address || `${res.city || ''}, ${res.state || ''}`}</span>
                    </p>

                    <div className="mt-3 pt-3 border-t border-surface-100 flex items-center justify-between">
                      <span className="text-[10px] font-bold text-charcoal-400 uppercase tracking-wider">
                        {res.resourceType.replace(/_/g, ' ')}
                      </span>
                      {res.phone && (
                        <a
                          href={`tel:${res.phone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="px-3 py-1 bg-navy-50 hover:bg-navy-100 text-navy-600 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors"
                        >
                          <Phone className="w-3 h-3" /> Call
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right side helper / selected resource detail */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-charcoal-800">Resource Information</h3>
          {selectedResource ? (
            <Card className="sticky top-4 border-navy-500/10 shadow-md">
              <div className="card-padding space-y-5">
                <div>
                  <Badge variant="navy" className="mb-2">
                    {selectedResource.resourceType.replace(/_/g, ' ')}
                  </Badge>
                  <CardTitle>{selectedResource.name}</CardTitle>
                  <CardDescription>{selectedResource.address}</CardDescription>
                </div>

                <div className="space-y-3.5 pt-3 border-t border-surface-150 text-sm">
                  {selectedResource.phone && (
                    <div className="flex items-center gap-3 text-charcoal-700">
                      <Phone className="w-4.5 h-4.5 text-navy-500 flex-shrink-0" />
                      <a href={`tel:${selectedResource.phone}`} className="font-semibold hover:underline">
                        {selectedResource.phone}
                      </a>
                    </div>
                  )}

                  {selectedResource.email && (
                    <div className="flex items-center gap-3 text-charcoal-700">
                      <Mail className="w-4.5 h-4.5 text-navy-500 flex-shrink-0" />
                      <a href={`mailto:${selectedResource.email}`} className="hover:underline">
                        {selectedResource.email}
                      </a>
                    </div>
                  )}

                  {selectedResource.sourceUrl && (
                    <div className="flex items-center gap-3 text-charcoal-700">
                      <Globe className="w-4.5 h-4.5 text-navy-500 flex-shrink-0" />
                      <a
                        href={selectedResource.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-navy-600 font-medium hover:underline truncate"
                      >
                        {selectedResource.sourcePublisher || 'Official Source website'}
                      </a>
                    </div>
                  )}

                  {selectedResource.location?.coordinates && (
                    <div className="flex items-center gap-3 text-charcoal-700">
                      <Navigation className="w-4.5 h-4.5 text-navy-500 flex-shrink-0" />
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${selectedResource.location.coordinates[1]},${selectedResource.location.coordinates[0]}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-navy-600 font-semibold hover:underline"
                      >
                        Get Directions
                      </a>
                    </div>
                  )}
                </div>

                {selectedResource.lastVerifiedAt && (
                  <div className="text-[10px] text-charcoal-400 bg-surface-50 p-2.5 rounded-lg border border-surface-150">
                    Last Verified: {new Date(selectedResource.lastVerifiedAt).toLocaleDateString()} by {selectedResource.sourcePublisher}
                  </div>
                )}
              </div>
            </Card>
          ) : (
            <Card className="text-center p-8 border-dashed border-2 border-surface-200">
              <Info className="w-8 h-8 text-charcoal-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-charcoal-600">Select a Resource</p>
              <p className="text-xs text-charcoal-400 mt-1 max-w-[200px] mx-auto leading-normal">
                Click on any resource card in the list or map marker to view detailed information.
              </p>
            </Card>
          )}

          {/* Quick Helpline Numbers Card */}
          <Card className="bg-navy-950 text-white shadow-lg border-none">
            <div className="card-padding space-y-4">
              <div className="flex items-center gap-2">
                <Phone className="w-5 h-5 text-warning-400 animate-pulse" />
                <CardTitle className="!text-white !mb-0 !text-base">24/7 Emergency Helplines</CardTitle>
              </div>
              <div className="space-y-3 pt-2 text-xs">
                <div className="flex justify-between items-center py-1.5 border-b border-white/10">
                  <span className="font-semibold text-white/95">Women Helpline</span>
                  <a href="tel:1091" className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-warning-400 font-bold rounded-lg transition-colors">
                    1091
                  </a>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-white/10">
                  <span className="font-semibold text-white/95">Police Emergency</span>
                  <a href="tel:112" className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-warning-400 font-bold rounded-lg transition-colors">
                    112
                  </a>
                </div>
                <div className="flex justify-between items-center py-1.5">
                  <span className="font-semibold text-white/95">Domestic Abuse line</span>
                  <a href="tel:181" className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-warning-400 font-bold rounded-lg transition-colors">
                    181
                  </a>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <div className="p-4 bg-surface-50 border border-surface-200 rounded-card flex gap-3 items-start">
        <Info className="w-5 h-5 text-navy-600 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-charcoal-500 leading-normal">
          <strong>Important Note:</strong> The safety resources displayed here are verified by the platform administrators. 
          Locations and telephone listings are periodically audited. If you discover a resource is closed, relocated, or has an outdated phone listing, please report it.
        </p>
      </div>
    </div>
  );
};

export default SafeZonesPage;
