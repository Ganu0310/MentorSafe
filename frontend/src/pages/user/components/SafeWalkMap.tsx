import React, { useEffect, useEffectEvent } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/Card';

// Custom Leaflet Icons
const userIcon = L.divIcon({
  html: `<div class="relative flex items-center justify-center">
           <span class="animate-ping absolute inline-flex h-8 w-8 rounded-full bg-navy-400 opacity-75"></span>
           <div class="relative rounded-full w-4 h-4 bg-navy-600 border-2 border-white shadow"></div>
         </div>`,
  className: 'custom-leaflet-user-icon',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

const destinationIcon = L.divIcon({
  html: `<div class="relative flex items-center justify-center">
           <div class="relative rounded-full w-5 h-5 bg-emergency-600 border-2 border-white shadow flex items-center justify-center text-[10px] text-white font-bold">D</div>
         </div>`,
  className: 'custom-leaflet-dest-icon',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

// Component to dynamically re-center map when coordinates change
const ChangeMapCenter: React.FC<{ center: [number, number] }> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
};

// Component to capture click events on map to set destination
const MapClickHandler: React.FC<{ onClick: (lat: number, lng: number) => void }> = ({ onClick }) => {
  const map = useMap();
  const onClickEvent = useEffectEvent(onClick);

  useEffect(() => {
    const handleMapClick = (e: L.LeafletMouseEvent) => {
      onClickEvent(e.latlng.lat, e.latlng.lng);
    };
    map.on('click', handleMapClick);
    return () => {
      map.off('click', handleMapClick);
    };
  }, [map]);
  return null;
};

interface SafeWalkMapProps {
  activeWalk: any;
  userCoords: [number, number] | null;
  destCoords: [number, number] | null;
  setDestCoords: (coords: [number, number] | null) => void;
  destinationName: string;
  setDestinationName: (name: string) => void;
}

export const SafeWalkMap: React.FC<SafeWalkMapProps> = ({
  activeWalk,
  userCoords,
  destCoords,
  setDestCoords,
  destinationName,
  setDestinationName,
}) => {
  // Calculate polyline coordinates
  const locationTrailCoords: [number, number][] = activeWalk?.routeTrail
    ? activeWalk.routeTrail.map((t: any) => [t.location.coordinates[1], t.location.coordinates[0]])
    : [];

  const mapCenter = userCoords || destCoords || [19.9975, 73.7898];

  return (
    <Card padding="none" className="overflow-hidden h-[500px] z-0 relative flex flex-col">
      <div className="p-4 border-b border-surface-200 bg-surface-50 flex justify-between items-center">
        <CardTitle className="!text-sm !mb-0 flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-navy-600 animate-pulse" /> Live Journey Map
        </CardTitle>
        {!activeWalk && (
          <span className="text-2xs text-charcoal-400">
            Click on map to mark destination coordinates
          </span>
        )}
      </div>
      <div className="flex-1 relative">
        <MapContainer center={mapCenter as [number, number]} zoom={15} className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* User Current Position */}
          {userCoords && (
            <Marker position={userCoords} icon={userIcon}>
              <Popup>
                <p className="font-semibold text-xs text-charcoal-800">Your Current Position</p>
              </Popup>
            </Marker>
          )}

          {/* Destination Position */}
          {destCoords && (
            <Marker position={destCoords} icon={destinationIcon}>
              <Popup>
                <p className="font-semibold text-xs text-charcoal-800">
                  Destination: {destinationName || activeWalk?.destinationName || 'Chosen Spot'}
                </p>
              </Popup>
            </Marker>
          )}

          {/* Route Trail */}
          {locationTrailCoords.length > 1 && (
            <Polyline positions={locationTrailCoords} color="#1e3a8a" weight={4} opacity={0.8} />
          )}

          {/* Re-centers map dynamically */}
          <ChangeMapCenter center={mapCenter as [number, number]} />

          {/* Let user click map to place destination */}
          {!activeWalk && (
            <MapClickHandler
              onClick={(lat, lng) => {
                setDestCoords([lat, lng]);
                if (!destinationName) {
                  setDestinationName(`Point: ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
                }
              }}
            />
          )}
        </MapContainer>
      </div>
    </Card>
  );
};
