import React, { useState, useEffect, useRef, useCallback, useEffectEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navigation, MapPin, Clock, ShieldAlert, CheckCircle, XCircle } from 'lucide-react';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { safeWalkService } from '@/services/safe-walk.service';
import { contactsService } from '@/services/contacts.service';
import type { EmergencyContact } from '@/types';
import { SafeWalkMap } from './components/SafeWalkMap';
import { SafeWalkConfig } from './components/SafeWalkConfig';

const SafeWalkPage: React.FC = () => {
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [activeWalk, setActiveWalk] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Configuration Form State
  const [destinationName, setDestinationName] = useState('');
  const [destCoords, setDestCoords] = useState<[number, number] | null>(null);
  const [etaMinutes, setEtaMinutes] = useState<number>(30);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>([]);

  // Geolocation Watcher state
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [accuracy, setAccuracy] = useState<number | undefined>(undefined);
  const watchIdRef = useRef<number | null>(null);
  const updateIntervalRef = useRef<any | null>(null);
  const lastLocationRef = useRef<[number, number] | null>(null);

  // Load contacts and active journey
  useEffect(() => {
    const init = async () => {
      try {
        const [activeJourney, contactList] = await Promise.all([
          safeWalkService.getActiveSafeWalk(),
          contactsService.getContacts()
        ]);
        
        setContacts(contactList);

        if (activeJourney) {
          setActiveWalk(activeJourney);
          const destCoords = activeJourney.destinationLocation.coordinates;
          setDestCoords([destCoords[1], destCoords[0]]);
        } else {
          // Fetch current user position to center map
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              setUserCoords([pos.coords.latitude, pos.coords.longitude]);
            },
            (err) => {
              console.warn('Geolocation error:', err);
            },
            { enableHighAccuracy: true }
          );
        }
      } catch (err: any) {
        console.error('Error during safe walk initialization:', err);
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, []);

  // Handle location reporting when a walk is ACTIVE
  const reportLocation = useCallback(async (lat: number, lng: number, acc?: number) => {
    try {
      await safeWalkService.updateLocation({ latitude: lat, longitude: lng, accuracy: acc });
    } catch (err) {
      console.error('Failed to report live location for Safe Walk:', err);
    }
  }, []);

  const onReportLocationEvent = useEffectEvent(() => {
    if (lastLocationRef.current) {
      reportLocation(lastLocationRef.current[0], lastLocationRef.current[1], accuracy);
    }
  });

  const onAddToastEvent = useEffectEvent((toast: any) => {
    addToast(toast);
  });

  // Start watching location when walk becomes active
  useEffect(() => {
    if (activeWalk && activeWalk.status === 'ACTIVE') {
      // 1. Setup Geolocation watcher
      if (navigator.geolocation) {
        watchIdRef.current = navigator.geolocation.watchPosition(
          (pos) => {
            const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
            setUserCoords(coords);
            setAccuracy(pos.coords.accuracy);
            lastLocationRef.current = coords;
          },
          (err) => {
            console.error('Safe Walk geo watch error:', err);
            onAddToastEvent({
              type: 'error',
              title: 'GPS Connection Lost',
              description: 'We are having trouble accessing your device location.'
            });
          },
          { enableHighAccuracy: true }
        );
      }

      // 2. Setup periodic location updates to the backend (every 10s)
      updateIntervalRef.current = setInterval(() => {
        onReportLocationEvent();
      }, 10000);
    }

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      if (updateIntervalRef.current !== null) {
        clearInterval(updateIntervalRef.current);
        updateIntervalRef.current = null;
      }
    };
  }, [activeWalk]);

  const handleStartWalk = async () => {
    if (!destinationName.trim()) {
      addToast({ type: 'warning', title: 'Input Required', description: 'Please enter a destination name' });
      return;
    }
    if (!destCoords) {
      addToast({ type: 'warning', title: 'Location Required', description: 'Please select a destination on the map' });
      return;
    }

    setIsLoading(true);
    try {
      const walk = await safeWalkService.startSafeWalk({
        destinationName,
        latitude: destCoords[0],
        longitude: destCoords[1],
        etaMinutes,
        sharedContactIds: selectedContactIds
      });
      setActiveWalk(walk);
      addToast({ type: 'success', title: 'Journey Started', description: `Journey tracker active. Contacts notified.` });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Start Failed',
        description: err.response?.data?.message || 'Failed to start Safe Walk.'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompleteWalk = async () => {
    setIsLoading(true);
    try {
      await safeWalkService.completeSafeWalk();
      addToast({ type: 'success', title: 'Journey Completed', description: 'You have reached your destination safely!' });
      setActiveWalk(null);
      setDestinationName('');
      setDestCoords(null);
      setSelectedContactIds([]);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Update Failed', description: 'Failed to complete journey.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelWalk = async () => {
    setIsLoading(true);
    try {
      await safeWalkService.cancelSafeWalk();
      addToast({ type: 'info', title: 'Journey Cancelled', description: 'Your Safe Walk tracker has been terminated.' });
      setActiveWalk(null);
      setDestinationName('');
      setDestCoords(null);
      setSelectedContactIds([]);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Cancel Failed', description: 'Failed to cancel journey.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEscalateWalk = async () => {
    setIsLoading(true);
    try {
      const coords = userCoords ? { latitude: userCoords[0], longitude: userCoords[1] } : undefined;
      await safeWalkService.escalateSafeWalk(coords);
      addToast({ type: 'error', title: 'SOS Triggered', description: 'Emergency SOS activated! Responders are notified.' });
      navigate('/dashboard/sos');
    } catch (err: any) {
      addToast({ type: 'error', title: 'Escalation Failed', description: 'Failed to trigger SOS escalation.' });
      setIsLoading(false);
    }
  };

  const toggleContact = (id: string) => {
    setSelectedContactIds((prev) =>
      prev.includes(id) ? prev.filter((cid) => cid !== id) : [...prev, id]
    );
  };

  if (isLoading && !activeWalk) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoaderComponent />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Title Header */}
      <div>
        <h1 className="text-2xl font-bold text-charcoal-900 flex items-center gap-2">
          <Navigation className="w-6 h-6 text-navy-900 animate-pulse" /> Safe Journey (Safe Walk)
        </h1>
        <p className="text-charcoal-500 mt-1">
          Share your real-time path with contacts, set estimated arrival times, and trigger immediate SOS in danger.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Config or Tracking Dashboard */}
        <div className="lg:col-span-1 space-y-6">
          {activeWalk ? (
            <ActiveWalkPanel
              activeWalk={activeWalk}
              accuracy={accuracy}
              handleCompleteWalk={handleCompleteWalk}
              handleCancelWalk={handleCancelWalk}
              handleEscalateWalk={handleEscalateWalk}
            />
          ) : (
            <SafeWalkConfig
              destinationName={destinationName}
              setDestinationName={setDestinationName}
              etaMinutes={etaMinutes}
              setEtaMinutes={setEtaMinutes}
              contacts={contacts}
              selectedContactIds={selectedContactIds}
              toggleContact={toggleContact}
              handleStartWalk={handleStartWalk}
              isLoading={isLoading}
              navigate={navigate}
            />
          )}
        </div>

        {/* Right Column: Tracking Map */}
        <div className="lg:col-span-2">
          <SafeWalkMap
            activeWalk={activeWalk}
            userCoords={userCoords}
            destCoords={destCoords}
            setDestCoords={setDestCoords}
            destinationName={destinationName}
            setDestinationName={setDestinationName}
          />
        </div>
      </div>
    </div>
  );
};

const LoaderComponent = () => (
  <div className="flex flex-col items-center gap-4 py-20">
    <div className="w-8 h-8 border-3 border-navy-200 border-t-navy-600 rounded-full animate-spin" />
    <p className="text-sm text-charcoal-400">Securing live connections...</p>
  </div>
);

export default SafeWalkPage;

interface ActiveWalkPanelProps {
  activeWalk: any;
  accuracy: number | undefined;
  handleCompleteWalk: () => void;
  handleCancelWalk: () => void;
  handleEscalateWalk: () => void;
}

const ActiveWalkPanel: React.FC<ActiveWalkPanelProps> = ({
  activeWalk,
  accuracy,
  handleCompleteWalk,
  handleCancelWalk,
  handleEscalateWalk,
}) => {
  return (
    <Card className="border-navy-200">
      <div className="card-padding space-y-5">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-navy-50 text-navy-700 border border-navy-200">
            Live Tracking Active
          </span>
          <h2 className="text-lg font-bold text-charcoal-800 mt-2 truncate">
            {activeWalk.destinationName}
          </h2>
          <p className="text-xs text-charcoal-400 mt-0.5">Live tracking updates GPS every 10s</p>
        </div>

        <div className="space-y-3.5 border-t border-surface-150 pt-4">
          <div className="flex justify-between items-center text-sm">
            <span className="text-charcoal-500 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-charcoal-400" /> Expected Arrival
            </span>
            <span className="font-semibold text-charcoal-800">
              {new Date(activeWalk.estimatedArrivalTime).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
          {accuracy !== undefined && (
            <div className="flex justify-between items-center text-sm">
              <span className="text-charcoal-500 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-charcoal-400" /> GPS Accuracy
              </span>
              <span className="font-semibold text-charcoal-800">
                &plusmn;{accuracy.toFixed(0)}m
              </span>
            </div>
          )}
        </div>

        {/* Emergency Controls */}
        <div className="space-y-3 pt-4 border-t border-surface-150">
          <Button
            onClick={handleCompleteWalk}
            variant="primary"
            type="button"
            fullWidth
            leftIcon={<CheckCircle className="w-4.5 h-4.5" />}
            className="bg-green-600 hover:bg-green-700"
          >
            I Have Arrived Safely
          </Button>
          <Button
            onClick={handleCancelWalk}
            variant="secondary"
            type="button"
            fullWidth
            leftIcon={<XCircle className="w-4.5 h-4.5" />}
          >
            Cancel Journey
          </Button>
          <div className="h-px bg-surface-200 my-2" />
          <Button
            onClick={handleEscalateWalk}
            variant="danger"
            type="button"
            fullWidth
            leftIcon={<ShieldAlert className="w-4.5 h-4.5" />}
            className="py-3 font-bold uppercase tracking-wider"
          >
            Escalate to SOS Alert
          </Button>
        </div>
      </div>
    </Card>
  );
};
