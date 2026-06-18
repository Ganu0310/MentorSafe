import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { m, AnimatePresence } from 'framer-motion';
import { Clock, ShieldAlert, CheckCircle, RefreshCw, KeyRound, AlertTriangle, ArrowRight, Shield } from 'lucide-react';

import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { safetyTimerService } from '@/services/safety-timer.service';
import { formatDuration } from '@/utils/formatters';

const PRESETS = [
  { label: '1 Min (Test)', value: 1 * 60 * 1000 },
  { label: '5 Min', value: 5 * 60 * 1000 },
  { label: '10 Min', value: 10 * 60 * 1000 },
  { label: '20 Min', value: 20 * 60 * 1000 },
  { label: '30 Min', value: 30 * 60 * 1000 },
  { label: '1 Hour', value: 60 * 60 * 1000 },
];

const SafetyTimerPage: React.FC = () => {
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [activeTimer, setActiveTimer] = useState<any>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0); // ms
  const [totalDuration, setTotalDuration] = useState<number>(0); // ms
  const [isLoading, setIsLoading] = useState(true);

  // Setup Form state
  const [selectedDuration, setSelectedDuration] = useState<number>(10 * 60 * 1000);
  const [pin, setPin] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');

  // Modal Pin Dialog state
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pinAction, setPinAction] = useState<'stop' | 'extend'>('stop');
  const [inputPin, setInputPin] = useState('');
  const [extendMs, setExtendMs] = useState<number>(5 * 60 * 1000);
  const [isPinSubmitting, setIsPinSubmitting] = useState(false);
  const [pinError, setPinError] = useState('');

  const countdownIntervalRef = useRef<any | null>(null);

  // Check active timer on mount
  const checkActiveTimer = async () => {
    try {
      const timer = await safetyTimerService.getActiveSafetyTimer();
      if (timer) {
        setActiveTimer(timer);
        setTotalDuration(timer.durationMs);
        const remaining = new Date(timer.expiresAt).getTime() - Date.now();
        setTimeLeft(Math.max(0, remaining));
      } else {
        setActiveTimer(null);
        setTimeLeft(0);
      }
    } catch (err) {
      console.error('[SafetyTimerPage] Error checking active timer:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkActiveTimer();
  }, []);

  // Countdown clock sync
  useEffect(() => {
    if (activeTimer && timeLeft > 0) {
      countdownIntervalRef.current = setInterval(() => {
        const remaining = new Date(activeTimer.expiresAt).getTime() - Date.now();
        if (remaining <= 0) {
          setTimeLeft(0);
          clearInterval(countdownIntervalRef.current!);
          addToast({
            type: 'error',
            title: 'Timer Expired',
            description: 'Your safety timer expired. SOS has been triggered!'
          });
          navigate('/dashboard/sos');
        } else {
          setTimeLeft(remaining);

          // Beep audio warning if under 60 seconds
          if (remaining < 60000 && Math.floor(remaining / 1000) % 5 === 0) {
            try {
              const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-500.wav');
              audio.volume = 0.2;
              audio.play().catch(() => {});
            } catch (err) {}
          }
        }
      }, 1000);
    }

    return () => {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }
    };
  }, [activeTimer, timeLeft, addToast, navigate]);

  const handleStartTimer = async () => {
    if (!pin.match(/^\d{4}$/)) {
      addToast({ type: 'warning', title: 'Invalid PIN', description: 'Please enter a 4-digit PIN' });
      return;
    }
    if (pin !== pinConfirm) {
      addToast({ type: 'warning', title: 'PIN Mismatch', description: 'PIN confirmations do not match' });
      return;
    }

    setIsLoading(true);
    try {
      const timer = await safetyTimerService.startSafetyTimer({
        durationMs: selectedDuration,
        pin
      });
      setActiveTimer(timer);
      setTotalDuration(timer.durationMs);
      setTimeLeft(timer.durationMs);
      setPin('');
      setPinConfirm('');
      addToast({ type: 'success', title: 'Safety Timer Started', description: 'Your safety check-in countdown is running.' });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Start Failed',
        description: err.response?.data?.message || 'Failed to start safety timer.'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenPinModal = (action: 'stop' | 'extend') => {
    setPinAction(action);
    setInputPin('');
    setPinError('');
    setIsPinModalOpen(true);
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputPin.match(/^\d{4}$/)) {
      setPinError('PIN must be 4 digits');
      return;
    }

    setIsPinSubmitting(true);
    setPinError('');

    try {
      if (pinAction === 'stop') {
        await safetyTimerService.stopSafetyTimer(inputPin);
        addToast({ type: 'success', title: 'Timer Stopped', description: 'Check-in confirmed safely.' });
        setActiveTimer(null);
        setTimeLeft(0);
        setIsPinModalOpen(false);
      } else {
        const timer = await safetyTimerService.extendSafetyTimer({
          additionalMs: extendMs,
          pin: inputPin
        });
        setActiveTimer(timer);
        setTotalDuration(timer.durationMs);
        const remaining = new Date(timer.expiresAt).getTime() - Date.now();
        setTimeLeft(Math.max(0, remaining));
        addToast({ type: 'success', title: 'Timer Extended', description: `Added additional time successfully.` });
        setIsPinModalOpen(false);
      }
    } catch (err: any) {
      const errMsg = err.response?.data?.message || 'PIN validation failed. Try again.';
      setPinError(errMsg);
    } finally {
      setIsPinSubmitting(false);
    }
  };

  const handleInstantSOS = () => {
    navigate('/dashboard/sos');
  };

  // SVG circular timer calculations
  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const percentage = totalDuration > 0 ? (timeLeft / totalDuration) : 0;
  const strokeDashoffset = circumference - percentage * circumference;

  const isUnderWarning = timeLeft < 60000 && activeTimer; // Under 1 minute

  if (isLoading && !activeTimer) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-navy-200 border-t-navy-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-xl mx-auto">
      {/* Title Header */}
      <div className="text-center sm:text-left">
        <h1 className="text-2xl font-bold text-charcoal-900 flex items-center justify-center sm:justify-start gap-2">
          <Clock className="w-6 h-6 text-navy-900" /> Safety Check-in Timer
        </h1>
        <p className="text-charcoal-500 mt-1">
          Set a check-in timer when walking home. If the timer expires without check-in, an emergency SOS triggers automatically.
        </p>
      </div>

      <AnimatePresence mode="wait">
        {activeTimer ? (
          /* Active Countdown Clock Screen */
          <m.div
            key="active-timer"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            <Card className={`border-2 text-center p-6 sm:p-8 ${
              isUnderWarning ? 'border-emergency-500 bg-emergency-50/20 shadow-lg shadow-emergency-100/50 animate-pulse-slow' : 'border-navy-200'
            }`}>
              <div className="flex flex-col items-center space-y-6">
                <div>
                  <span className={`inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold ${
                    isUnderWarning ? 'bg-emergency-600 text-white' : 'bg-navy-50 text-navy-700 border border-navy-200'
                  }`}>
                    {isUnderWarning ? 'Critical - Please Check In!' : 'Safety Timer Active'}
                  </span>
                </div>

                {/* Circular Clock Indicator */}
                <div className="relative w-52 h-52 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="104"
                      cy="104"
                      r={radius}
                      className="stroke-surface-200"
                      strokeWidth="10"
                      fill="transparent"
                    />
                    <circle
                      cx="104"
                      cy="104"
                      r={radius}
                      className={`transition-all duration-300 ${isUnderWarning ? 'stroke-emergency-600' : 'stroke-navy-600'}`}
                      strokeWidth="10"
                      fill="transparent"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center">
                    <span className={`text-3xl font-bold font-mono tabular-nums ${isUnderWarning ? 'text-emergency-600' : 'text-charcoal-800'}`}>
                      {formatDuration(Math.ceil(timeLeft / 1000))}
                    </span>
                    <span className="text-[10px] text-charcoal-400 font-semibold uppercase mt-0.5 tracking-wider">
                      remaining
                    </span>
                  </div>
                </div>

                {/* Expiry Details */}
                <div className="text-center space-y-1">
                  <p className="text-sm font-semibold text-charcoal-700">
                    Auto-alert schedules for{' '}
                    <span className="font-bold text-charcoal-900">
                      {new Date(activeTimer.expiresAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                  </p>
                  <p className="text-2xs text-charcoal-400 max-w-sm mx-auto leading-normal">
                    If you are safe, click "Stop Timer" and enter your PIN to prevent automatic emergency SOS activation.
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-3.5 w-full pt-4 border-t border-surface-200">
                  <Button
                    onClick={() => handleOpenPinModal('stop')}
                    variant="primary"
                    className={isUnderWarning ? 'bg-emergency-600 hover:bg-emergency-700' : 'bg-green-600 hover:bg-green-700'}
                    leftIcon={<CheckCircle className="w-4 h-4" />}
                  >
                    Stop Timer
                  </Button>
                  <Button
                    onClick={() => handleOpenPinModal('extend')}
                    variant="secondary"
                    leftIcon={<RefreshCw className="w-4 h-4" />}
                  >
                    Extend Timer
                  </Button>
                </div>

                <div className="w-full">
                  <Button
                    onClick={handleInstantSOS}
                    variant="danger"
                    fullWidth
                    leftIcon={<ShieldAlert className="w-4 h-4" />}
                    className="py-2.5 font-bold uppercase text-xs"
                  >
                    Trigger Instant SOS
                  </Button>
                </div>
              </div>
            </Card>
          </m.div>
        ) : (
          /* Setup Configuration Screen */
          <m.div
            key="config-timer"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            <Card>
              <div className="card-padding space-y-5">
                <CardTitle className="!text-base">Configure Check-in Timer</CardTitle>

                <div className="space-y-4">
                  {/* Select Duration Preset */}
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-charcoal-600">Choose Duration</label>
                    <div className="grid grid-cols-3 gap-2">
                      {PRESETS.map((preset) => (
                        <button
                          key={preset.value}
                          type="button"
                          onClick={() => setSelectedDuration(preset.value)}
                          className={`py-2 text-xs font-semibold rounded-xl border text-center transition-all ${
                            selectedDuration === preset.value
                              ? 'bg-navy-900 border-navy-900 text-white shadow-sm'
                              : 'bg-white border-surface-200 text-charcoal-600 hover:bg-surface-50'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Set PIN Code */}
                  <div className="space-y-3 p-3 bg-surface-50 border border-surface-150 rounded-xl">
                    <p className="text-xs font-semibold text-charcoal-800 flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4 text-navy-600" /> Create Security PIN
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-2xs font-semibold text-charcoal-500 mb-1">
                          4-Digit PIN *
                        </label>
                        <Input
                          type="password"
                          maxLength={4}
                          placeholder="&bull;&bull;&bull;&bull;"
                          value={pin}
                          onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                          className="text-center font-mono tracking-widest"
                        />
                      </div>
                      <div>
                        <label className="block text-2xs font-semibold text-charcoal-500 mb-1">
                          Confirm PIN *
                        </label>
                        <Input
                          type="password"
                          maxLength={4}
                          placeholder="&bull;&bull;&bull;&bull;"
                          value={pinConfirm}
                          onChange={(e) => setPinConfirm(e.target.value.replace(/\D/g, ''))}
                          className="text-center font-mono tracking-widest"
                        />
                      </div>
                    </div>
                    <span className="text-[10px] text-charcoal-400 block leading-normal">
                      The PIN is required to deactivate the check-in timer. Choose a PIN you will remember under pressure.
                    </span>
                  </div>

                  <Button
                    onClick={handleStartTimer}
                    variant="primary"
                    fullWidth
                    leftIcon={<Clock className="w-4.5 h-4.5" />}
                    disabled={isLoading}
                  >
                    Start Safety Timer
                  </Button>
                </div>
              </div>
            </Card>
          </m.div>
        )}
      </AnimatePresence>

      {/* PIN INPUT DIALOG MODAL */}
      <Modal
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
        title={pinAction === 'stop' ? 'Check In Safety PIN' : 'Verify PIN to Extend'}
      >
        <form onSubmit={handlePinSubmit} className="space-y-4">
          <div className="text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-navy-50 flex items-center justify-center text-navy-600 mx-auto">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-charcoal-500">
                Enter your 4-digit security PIN to confirm your safety.
              </p>
            </div>
          </div>

          <div className="max-w-[150px] mx-auto">
            <Input
              type="password"
              maxLength={4}
              placeholder="&bull;&bull;&bull;&bull;"
              value={inputPin}
              onChange={(e) => setInputPin(e.target.value.replace(/\D/g, ''))}
              className="text-center font-mono tracking-widest text-lg py-2"
              autoFocus
            />
            {pinError && <p className="text-2xs text-emergency-500 font-semibold text-center mt-1.5">{pinError}</p>}
          </div>

          {pinAction === 'extend' && (
            <div className="space-y-1.5 border-t border-surface-150 pt-3.5">
              <label className="block text-2xs font-semibold text-charcoal-500 text-center mb-1">
                Extend Duration By:
              </label>
              <div className="grid grid-cols-3 gap-2 max-w-sm mx-auto">
                {[
                  { label: '+5 Min', value: 5 * 60 * 1000 },
                  { label: '+10 Min', value: 10 * 60 * 1000 },
                  { label: '+30 Min', value: 30 * 60 * 1000 },
                ].map((ext) => (
                  <button
                    key={ext.value}
                    type="button"
                    onClick={() => setExtendMs(ext.value)}
                    className={`py-1.5 text-xs font-semibold rounded-lg border text-center transition-all ${
                      extendMs === ext.value
                        ? 'bg-navy-950 border-navy-950 text-white shadow-sm'
                        : 'bg-white border-surface-200 text-charcoal-600 hover:bg-surface-50'
                    }`}
                  >
                    {ext.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-3.5 pt-3 border-t border-surface-150">
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={() => setIsPinModalOpen(false)}
              disabled={isPinSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              fullWidth
              isLoading={isPinSubmitting}
              disabled={isPinSubmitting}
            >
              {pinAction === 'stop' ? 'Stop Timer' : 'Extend'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default SafetyTimerPage;
