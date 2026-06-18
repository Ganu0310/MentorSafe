import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { m, AnimatePresence } from 'framer-motion';
import { Phone, PhoneOff, ShieldAlert, Clock, ArrowLeft, Volume2, User2 } from 'lucide-react';

import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { useAlerts } from '@/hooks/useAlerts';

const CALLER_PRESETS = ['Mom', 'Dad', 'Boss', 'Friend', 'Dr. Sharma', 'Private Number'];

const FakeCallPage: React.FC = () => {
  const { addToast } = useToast();
  const { triggerSOS } = useAlerts();
  const navigate = useNavigate();

  // Call status: 'idle' | 'scheduled' | 'incoming' | 'active'
  const [callState, setCallState] = useState<'idle' | 'scheduled' | 'incoming' | 'active'>('idle');
  
  // Configuration Form state
  const [callerName, setCallerName] = useState('Mom');
  const [delaySeconds, setDelaySeconds] = useState(10);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Scheduled Timer state
  const [secondsRemaining, setSecondsRemaining] = useState(0);

  // Active call duration state
  const [callDuration, setCallDuration] = useState(0);

  const countdownIntervalRef = useRef<any | null>(null);
  const activeCallIntervalRef = useRef<any | null>(null);
  const ringtoneRef = useRef<HTMLAudioElement | null>(null);
  const voiceCuesRef = useRef<HTMLAudioElement | null>(null);

  // Ringtone / Audio triggers
  const startRingtone = () => {
    if (!soundEnabled) return;
    try {
      ringtoneRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/1359/1359-500.wav'); // phone ringtone sound
      ringtoneRef.current.loop = true;
      ringtoneRef.current.volume = 0.4;
      ringtoneRef.current.play().catch(() => {});
    } catch (err) {}
  };

  const stopRingtone = () => {
    if (ringtoneRef.current) {
      ringtoneRef.current.pause();
      ringtoneRef.current.currentTime = 0;
      ringtoneRef.current = null;
    }
  };

  const startVoiceCues = () => {
    if (!soundEnabled) return;
    try {
      // Plays a soft human-mumbling speech clip to sound like a conversation partner
      voiceCuesRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2387/2387-500.wav');
      voiceCuesRef.current.loop = true;
      voiceCuesRef.current.volume = 0.25;
      voiceCuesRef.current.play().catch(() => {});
    } catch (err) {}
  };

  const stopVoiceCues = () => {
    if (voiceCuesRef.current) {
      voiceCuesRef.current.pause();
      voiceCuesRef.current.currentTime = 0;
      voiceCuesRef.current = null;
    }
  };

  // Scheduled Countdown Effect
  useEffect(() => {
    if (callState === 'scheduled' && secondsRemaining > 0) {
      countdownIntervalRef.current = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(countdownIntervalRef.current!);
            setCallState('incoming');
            startRingtone();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }
    };
  }, [callState, secondsRemaining]);

  // Active Call duration clock effect
  useEffect(() => {
    if (callState === 'active') {
      activeCallIntervalRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } else {
      setCallDuration(0);
      if (activeCallIntervalRef.current) {
        clearInterval(activeCallIntervalRef.current);
      }
    }

    return () => {
      if (activeCallIntervalRef.current) {
        clearInterval(activeCallIntervalRef.current);
      }
    };
  }, [callState]);

  const handleStartSchedule = () => {
    setSecondsRemaining(delaySeconds);
    setCallState('scheduled');
    addToast({
      type: 'info',
      title: 'Call Scheduled',
      description: `Fake call from "${callerName}" starts in ${delaySeconds} seconds.`,
    });
  };

  const handleDeclineIncoming = () => {
    stopRingtone();
    setCallState('idle');
  };

  const handleAcceptIncoming = () => {
    stopRingtone();
    setCallState('active');
    startVoiceCues();
  };

  const handleEndCall = () => {
    stopVoiceCues();
    setCallState('idle');
  };

  const handleEscalateCallSOS = async () => {
    stopRingtone();
    stopVoiceCues();
    setCallState('idle');
    try {
      await triggerSOS('CRITICAL');
      addToast({
        type: 'error',
        title: 'SOS Activated',
        description: 'Emergency SOS alert triggered from fake call screen!',
      });
      navigate('/dashboard/sos');
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'SOS Failed',
        description: err.message || 'Failed to trigger SOS alert.',
      });
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Presets and customization options
  return (
    <div className="space-y-6 max-w-xl mx-auto">
      <AnimatePresence mode="wait">
        {callState === 'idle' && (
          /* Idle: Configuration screen */
          <m.div
            key="idle"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            <div>
              <h1 className="text-2xl font-bold text-charcoal-900 flex items-center gap-2">
                <Phone className="w-6 h-6 text-navy-900 animate-pulse" /> Distraction Call (Fake Call)
              </h1>
              <p className="text-charcoal-500 mt-1">
                Schedule a simulated incoming phone call. This gives you a natural excuse to speak on the phone, look distracted, and safely exit uncomfortable spaces.
              </p>
            </div>

            <Card>
              <div className="card-padding space-y-5">
                <CardTitle className="!text-base">Configure Distraction Call</CardTitle>

                <div className="space-y-4">
                  {/* Caller identity */}
                  <div>
                    <label className="block text-xs font-semibold text-charcoal-600 mb-1">Caller Name *</label>
                    <Input
                      placeholder="e.g. Mom"
                      value={callerName}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCallerName(e.target.value)}
                    />
                  </div>

                  {/* Identity presets */}
                  <div className="flex flex-wrap gap-2">
                    {CALLER_PRESETS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setCallerName(p)}
                        className={`px-3 py-1 text-2xs font-semibold rounded-lg border transition-colors ${
                          callerName === p
                            ? 'bg-navy-950 border-navy-950 text-white'
                            : 'bg-white border-surface-200 text-charcoal-600 hover:bg-surface-50'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>

                  {/* Delay timer select */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-charcoal-600 mb-1">Trigger Delay</label>
                      <select
                        value={delaySeconds}
                        onChange={(e) => setDelaySeconds(Number(e.target.value))}
                        className="w-full px-3.5 py-2 bg-white border border-surface-200 rounded-xl text-sm text-charcoal-800 focus:outline-none focus:ring-2 focus:ring-navy-500"
                      >
                        <option value={5}>5 seconds</option>
                        <option value={10}>10 seconds (Test)</option>
                        <option value={30}>30 seconds</option>
                        <option value={60}>1 minute</option>
                        <option value={180}>3 minutes</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal-600 mb-1">Ringtone Sound</label>
                      <select
                        value={soundEnabled ? 'on' : 'off'}
                        onChange={(e) => setSoundEnabled(e.target.value === 'on')}
                        className="w-full px-3.5 py-2 bg-white border border-surface-200 rounded-xl text-sm text-charcoal-800 focus:outline-none focus:ring-2 focus:ring-navy-500"
                      >
                        <option value="on">Sound Enabled</option>
                        <option value="off">Silent / Vibrate Only</option>
                      </select>
                    </div>
                  </div>

                  <Button
                    onClick={handleStartSchedule}
                    variant="primary"
                    fullWidth
                    leftIcon={<Clock className="w-4.5 h-4.5" />}
                  >
                    Schedule Call
                  </Button>
                </div>
              </div>
            </Card>
          </m.div>
        )}

        {callState === 'scheduled' && (
          /* Scheduled Countdown Screen */
          <m.div
            key="scheduled"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            <Card className="text-center p-8 space-y-6">
              <div className="w-12 h-12 rounded-full bg-navy-50 text-navy-600 flex items-center justify-center mx-auto animate-bounce">
                <Clock className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-charcoal-800">Distraction Call Scheduled</h3>
                <p className="text-sm text-charcoal-500 max-w-sm mx-auto leading-normal">
                  The fake call from <span className="font-bold text-charcoal-900">"{callerName}"</span> will ring in:
                </p>
                <div className="text-4xl font-bold font-mono text-navy-600 tracking-tight pt-2 tabular-nums">
                  {secondsRemaining}s
                </div>
              </div>
              <p className="text-xs text-charcoal-400">
                You can lock your phone screen or put it in your purse now.
              </p>
              <div className="pt-2 max-w-[200px] mx-auto">
                <Button onClick={() => setCallState('idle')} variant="secondary" size="sm" fullWidth>
                  Cancel Trigger
                </Button>
              </div>
            </Card>
          </m.div>
        )}

        {callState === 'incoming' && (
          /* Full screen incoming phone call UI overlay */
          <m.div
            key="incoming"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-charcoal-950 z-[100] flex flex-col justify-between py-16 px-8 text-white select-none"
          >
            {/* Top caller card */}
            <div className="text-center space-y-2 mt-8">
              <p className="text-2xl font-bold tracking-tight">{callerName}</p>
              <p className="text-xs text-charcoal-400 tracking-wider font-semibold uppercase animate-pulse">
                Incoming Call...
              </p>
            </div>

            {/* Middle big contact avatar */}
            <div className="flex justify-center">
              <div className="w-28 h-28 rounded-full bg-charcoal-900 border border-charcoal-800 flex items-center justify-center text-charcoal-400 animate-pulse-slow">
                <User2 className="w-16 h-16" />
              </div>
            </div>

            {/* Bottom accept/decline action buttons */}
            <div className="space-y-12">
              <div className="flex justify-around items-center max-w-sm mx-auto">
                {/* Decline */}
                <div className="flex flex-col items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleDeclineIncoming}
                    className="w-16 h-16 rounded-full bg-emergency-600 hover:bg-emergency-700 flex items-center justify-center shadow-lg transition-transform active:scale-95"
                  >
                    <PhoneOff className="w-7 h-7 text-white" />
                  </button>
                  <span className="text-xs font-semibold text-charcoal-300">Decline</span>
                </div>

                {/* Accept */}
                <div className="flex flex-col items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleAcceptIncoming}
                    className="w-16 h-16 rounded-full bg-green-600 hover:bg-green-700 flex items-center justify-center shadow-lg animate-bounce transition-transform active:scale-95"
                  >
                    <Phone className="w-7 h-7 text-white" />
                  </button>
                  <span className="text-xs font-semibold text-charcoal-300">Accept</span>
                </div>
              </div>

              {/* Fast Emergency Escalate Button */}
              <div className="max-w-[240px] mx-auto">
                <button
                  type="button"
                  onClick={handleEscalateCallSOS}
                  className="w-full py-2.5 rounded-full border border-red-500/50 bg-red-950/20 hover:bg-red-900/20 text-xs font-bold uppercase tracking-wider text-red-400 flex items-center justify-center gap-2"
                >
                  <ShieldAlert className="w-4 h-4 text-red-500" /> Escalate to SOS
                </button>
              </div>
            </div>
          </m.div>
        )}

        {callState === 'active' && (
          /* Full screen Active Call Screen */
          <m.div
            key="active"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-charcoal-950 z-[100] flex flex-col justify-between py-16 px-8 text-white select-none"
          >
            {/* Top caller info */}
            <div className="text-center space-y-1 mt-8">
              <p className="text-2xl font-bold tracking-tight">{callerName}</p>
              <p className="text-xs text-charcoal-400 font-mono tabular-nums">{formatTimer(callDuration)}</p>
            </div>

            {/* Conversation text prompts - help user speak */}
            <div className="p-4 rounded-2xl bg-charcoal-900/60 border border-charcoal-800 max-w-sm mx-auto text-center space-y-3.5">
              <p className="text-[10px] uppercase font-bold text-navy-400 tracking-wider">Conversation Prompts</p>
              <p className="text-xs text-charcoal-300 italic leading-relaxed">
                "Hey, I am just leaving the central block now. Yeah, I should be home in about 5 minutes. Are you waiting outside? Okay, cool, see you in a minute!"
              </p>
              <span className="text-[10px] text-charcoal-400 block font-medium">
                (Speak this aloud to make the call sound realistic)
              </span>
            </div>

            {/* Bottom Controls */}
            <div className="space-y-10">
              <div className="flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={handleEndCall}
                  className="w-16 h-16 rounded-full bg-emergency-600 hover:bg-emergency-700 flex items-center justify-center shadow-lg transition-transform active:scale-95"
                >
                  <PhoneOff className="w-7 h-7 text-white" />
                </button>
                <span className="text-xs font-semibold text-charcoal-300">End Call</span>
              </div>

              {/* Fast Emergency Escalate Button */}
              <div className="max-w-[240px] mx-auto">
                <button
                  type="button"
                  onClick={handleEscalateCallSOS}
                  className="w-full py-2.5 rounded-full border border-red-500/50 bg-red-950/20 hover:bg-red-900/20 text-xs font-bold uppercase tracking-wider text-red-400 flex items-center justify-center gap-2"
                >
                  <ShieldAlert className="w-4 h-4 text-red-500" /> Escalate to SOS
                </button>
              </div>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FakeCallPage;
