import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { m } from 'framer-motion';
import {
  AlertTriangle, MapPin, Users, Phone, XCircle, Clock,
  CheckCircle, Navigation, Shield, ExternalLink,
  Paperclip, Image, Video, Mic, Download, Loader2, Upload
} from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { StatusChip } from '@/components/ui/StatusChip';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { EMERGENCY_NUMBERS, SOCKET_URL } from '@/utils/constants';
import { formatTime } from '@/utils/formatters';
import { useAlerts } from '@/hooks/useAlerts';
import { useSocket } from '@/hooks/useSocket';
import { alertsService } from '@/services/alerts.service';
import { cn } from '@/utils/cn';

const SOSRoomPage: React.FC = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { activeAlert, timeline, cancelActiveAlert } = useAlerts();
  
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);

  const [evidenceList, setEvidenceList] = useState<any[]>([]);
  const [isLoadingEvidence, setIsLoadingEvidence] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const { socket } = useSocket();

  const fetchEvidence = async () => {
    if (!activeAlert?._id) return;
    setIsLoadingEvidence(true);
    try {
      const list = await alertsService.getEvidence(activeAlert._id);
      setEvidenceList(list);
    } catch (err: any) {
      console.error('Failed to fetch evidence:', err);
    } finally {
      setIsLoadingEvidence(false);
    }
  };

  useEffect(() => {
    if (!activeAlert) {
      navigate('/dashboard');
    } else {
      fetchEvidence();
    }
  }, [activeAlert, navigate]);

  useEffect(() => {
    if (!socket || !activeAlert?._id) return;

    const handleEvidenceAdded = (payload: any) => {
      if (payload.alertId === activeAlert._id) {
        addToast({
          type: 'info',
          title: 'Evidence Added',
          description: `New ${payload.fileType.toLowerCase()} attached.`,
        });
        fetchEvidence();
      }
    };

    socket.on('evidence:added', handleEvidenceAdded);
    return () => {
      socket.off('evidence:added', handleEvidenceAdded);
    };
  }, [socket, activeAlert?._id, addToast]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeAlert?._id) return;

    setIsUploading(true);
    try {
      await alertsService.uploadEvidence(activeAlert._id, file);
      addToast({
        type: 'success',
        title: 'Evidence Uploaded',
        description: 'File has been successfully attached to the alert.',
      });
      fetchEvidence();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Upload Failed',
        description: err.message || 'Could not upload file.',
      });
    } finally {
      setIsUploading(false);
      // Reset input
      e.target.value = '';
    }
  };

  if (!activeAlert) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-3 border-navy-200 border-t-navy-600 rounded-full animate-spin" />
          <p className="text-sm text-charcoal-400">Loading SOS session...</p>
        </div>
      </div>
    );
  }

  const handleCancel = async () => {
    if (!cancelReason.trim()) {
      addToast({ type: 'warning', title: 'Please provide a reason for cancellation' });
      return;
    }
    setIsCancelling(true);
    try {
      await cancelActiveAlert(cancelReason);
      setShowCancelModal(false);
    } catch {
      // Toast handles error
    } finally {
      setIsCancelling(false);
    }
  };

  const responder = activeAlert.assignedResponderId as any;
  const coordinates = activeAlert.latestLocation.coordinates;
  const address = activeAlert.addressText || `${coordinates[1].toFixed(6)}, ${coordinates[0].toFixed(6)}`;

  return (
    <div className="max-w-4xl space-y-6">
      {/* Alert Banner */}
      <m.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-emergency-50 border border-emergency-200 rounded-card p-4 flex items-center gap-3"
      >
        <div className="w-10 h-10 bg-emergency-100 rounded-full flex items-center justify-center flex-shrink-0 animate-pulse">
          <AlertTriangle className="w-5 h-5 text-emergency-600" />
        </div>
        <div className="flex-1">
          <p className="font-semibold text-emergency-800">Emergency Alert Active</p>
          <p className="text-sm text-emergency-600">Your location is being shared with trusted contacts and responders.</p>
        </div>
        <StatusChip status={activeAlert.status} />
      </m.div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-4">
          {/* Location Status */}
          <Card>
            <div className="card-padding">
              <div className="flex items-center gap-2 mb-3">
                <MapPin className="w-5 h-5 text-navy-600" />
                <CardTitle className="!text-base !mb-0">Location Status</CardTitle>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-surface-50 rounded-button">
                  <span className="text-sm text-charcoal-600">Location sharing</span>
                  <Badge variant="green" dot>
                    Active
                  </Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-surface-50 rounded-button">
                  <span className="text-sm text-charcoal-600 font-medium whitespace-nowrap mr-2">Current coordinates/address</span>
                  <span className="text-sm text-charcoal-800 text-right truncate">{address}</span>
                </div>
              </div>
            </div>
          </Card>

          {/* Contacts Notified */}
          <Card>
            <div className="card-padding">
              <div className="flex items-center gap-2 mb-3">
                <Users className="w-5 h-5 text-navy-600" />
                <CardTitle className="!text-base !mb-0">Trusted Contacts</CardTitle>
              </div>
              <div className="p-3 bg-surface-50 rounded-button flex items-center justify-between">
                <span className="text-sm text-charcoal-600">Emergency Notification Status</span>
                <Badge variant="green" dot>Sent</Badge>
              </div>
            </div>
          </Card>

          {/* Responder */}
          <Card>
            <div className="card-padding">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="w-5 h-5 text-navy-600" />
                <CardTitle className="!text-base !mb-0">Assigned Responder</CardTitle>
              </div>
              {responder?.fullName ? (
                <div className="flex items-center gap-4 py-4 px-2">
                  <div className="w-12 h-12 bg-navy-100 rounded-full flex items-center justify-center text-navy-700 font-bold text-lg">
                    {responder.fullName.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-charcoal-800">{responder.fullName}</p>
                    {responder.phone && (
                      <a href={`tel:${responder.phone}`} className="text-sm text-navy-600 hover:text-navy-700 font-medium flex items-center gap-1.5 mt-0.5">
                        <Phone className="w-3.5 h-3.5" /> Call: {responder.phone}
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center py-6 text-center">
                  <div className="w-12 h-12 bg-surface-100 rounded-full flex items-center justify-center mb-2">
                    <Navigation className="w-6 h-6 text-charcoal-300 animate-pulse" />
                  </div>
                  <p className="text-sm text-charcoal-500">Searching for nearby responders...</p>
                  <p className="text-xs text-charcoal-400 mt-1">A verified responder will be assigned shortly</p>
                </div>
              )}
            </div>
          </Card>

          {/* Evidence Capture & List */}
          <Card>
            <div className="card-padding">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-navy-600" />
                  <CardTitle className="!text-base !mb-0">Evidence & Media Capture</CardTitle>
                </div>
                {isUploading && (
                  <div className="flex items-center gap-1.5 text-xs text-navy-600 font-medium animate-pulse">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Uploading...
                  </div>
                )}
              </div>

              <p className="text-xs text-charcoal-500 mb-4 leading-relaxed">
                Add evidence (photos, audio recordings, or video clips) to document the incident. Files are uploaded securely and instantly broadcast to responders and administrators.
              </p>

              {/* Upload Triggers */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-6">
                <label className={cn(
                  "flex flex-col items-center justify-center p-3 border border-dashed rounded-button cursor-pointer hover:bg-surface-50 transition-colors",
                  isUploading ? "opacity-50 cursor-not-allowed" : "border-navy-200"
                )}>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={isUploading}
                    onChange={handleFileUpload}
                  />
                  <Image className="w-5 h-5 text-navy-500 mb-1" />
                  <span className="text-xs font-semibold text-charcoal-700">Photo</span>
                </label>

                <label className={cn(
                  "flex flex-col items-center justify-center p-3 border border-dashed rounded-button cursor-pointer hover:bg-surface-50 transition-colors",
                  isUploading ? "opacity-50 cursor-not-allowed" : "border-navy-200"
                )}>
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    disabled={isUploading}
                    onChange={handleFileUpload}
                  />
                  <Mic className="w-5 h-5 text-navy-500 mb-1" />
                  <span className="text-xs font-semibold text-charcoal-700">Audio</span>
                </label>

                <label className={cn(
                  "flex flex-col items-center justify-center p-3 border border-dashed rounded-button cursor-pointer hover:bg-surface-50 transition-colors",
                  isUploading ? "opacity-50 cursor-not-allowed" : "border-navy-200"
                )}>
                  <input
                    type="file"
                    accept="video/*"
                    className="hidden"
                    disabled={isUploading}
                    onChange={handleFileUpload}
                  />
                  <Video className="w-5 h-5 text-navy-500 mb-1" />
                  <span className="text-xs font-semibold text-charcoal-700">Video</span>
                </label>

                <label className={cn(
                  "flex flex-col items-center justify-center p-3 border border-dashed rounded-button cursor-pointer hover:bg-surface-50 transition-colors",
                  isUploading ? "opacity-50 cursor-not-allowed" : "border-navy-200"
                )}>
                  <input
                    type="file"
                    accept="*/*"
                    className="hidden"
                    disabled={isUploading}
                    onChange={handleFileUpload}
                  />
                  <Paperclip className="w-5 h-5 text-navy-500 mb-1" />
                  <span className="text-xs font-semibold text-charcoal-700">File</span>
                </label>
              </div>

              {/* Evidence Attachments List */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal-400 mb-2">Attached Attachments</h4>
                {isLoadingEvidence && evidenceList.length === 0 ? (
                  <div className="flex justify-center items-center py-6">
                    <Loader2 className="w-5 h-5 animate-spin text-charcoal-300" />
                  </div>
                ) : evidenceList.length === 0 ? (
                  <div className="text-center py-6 border border-dashed border-charcoal-200 rounded-button bg-surface-25">
                    <Paperclip className="w-8 h-8 text-charcoal-300 mx-auto mb-1.5" />
                    <p className="text-xs text-charcoal-400">No attachments uploaded yet</p>
                  </div>
                ) : (
                  <div className="max-h-[200px] overflow-y-auto space-y-2 pr-1">
                    {evidenceList.map((item) => {
                      let FileIcon = Paperclip;
                      if (item.fileType === 'IMAGE') FileIcon = Image;
                      else if (item.fileType === 'AUDIO') FileIcon = Mic;
                      else if (item.fileType === 'VIDEO') FileIcon = Video;

                      // Extract filename from filePath
                      const filename = item.filePath.split('/').pop() || 'evidence';
                      const formattedSize = (item.fileSize / (1024 * 1024)).toFixed(2) + ' MB';
                      const fileUrl = `${SOCKET_URL}/${item.filePath}`;

                      return (
                        <div key={item._id} className="flex items-center justify-between p-2.5 bg-surface-50 hover:bg-surface-100 border border-surface-200 rounded-button transition-colors">
                          <div className="flex items-center gap-3 overflow-hidden">
                            <div className="w-8 h-8 bg-navy-50 rounded-full flex items-center justify-center text-navy-600 flex-shrink-0">
                              <FileIcon className="w-4 h-4" />
                            </div>
                            <div className="overflow-hidden">
                              <p className="text-xs font-semibold text-charcoal-800 truncate" title={filename}>{filename}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[10px] text-charcoal-400">{formattedSize}</span>
                                <span className="text-[10px] text-charcoal-300">•</span>
                                <span className="text-[10px] text-charcoal-400">
                                  {new Date(item.capturedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-1.5 ml-2">
                            <a
                              href={fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="w-7 h-7 flex items-center justify-center bg-white hover:bg-navy-50 text-navy-600 border border-charcoal-200 rounded-full transition-colors shadow-sm"
                              title="Download/View File"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* Right sidebar */}
        <div className="space-y-4">
          {/* Emergency Actions */}
          <Card className="!border-emergency-200">
            <div className="card-padding space-y-3">
              <CardTitle className="!text-base">Quick Actions</CardTitle>
              <a href={`tel:${EMERGENCY_NUMBERS.EMERGENCY}`} className="block">
                <Button variant="danger" fullWidth size="lg" leftIcon={<Phone className="w-4 h-4" />}>
                  Call {EMERGENCY_NUMBERS.EMERGENCY}
                </Button>
              </a>
              <a href={`tel:${EMERGENCY_NUMBERS.WOMEN_HELPLINE}`} className="block">
                <Button variant="secondary" fullWidth leftIcon={<Phone className="w-4 h-4" />}>
                  Women Helpline ({EMERGENCY_NUMBERS.WOMEN_HELPLINE})
                </Button>
              </a>
              <Button
                variant="ghost"
                fullWidth
                className="!text-charcoal-500"
                onClick={() => setShowCancelModal(true)}
                leftIcon={<XCircle className="w-4 h-4" />}
              >
                Cancel Accidental Alert
              </Button>
            </div>
          </Card>

          {/* Timeline */}
          <Card>
            <div className="card-padding">
              <CardTitle className="!text-base mb-4">Event Timeline</CardTitle>
              <div className="space-y-4">
                {timeline.map((event, i) => (
                  <div key={event.id} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="w-2 h-2 rounded-full bg-navy-500 mt-2" />
                      {i < timeline.length - 1 && <div className="w-px flex-1 bg-charcoal-200 mt-1" />}
                    </div>
                    <div className="pb-3">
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

      {/* Cancel Modal */}
      <Modal isOpen={showCancelModal} onClose={() => setShowCancelModal(false)} title="Cancel Alert" description="Are you sure? Please provide a reason.">
        <div className="space-y-4">
          <textarea
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="e.g. Accidental trigger, situation resolved..."
            className="input min-h-[80px] resize-none text-charcoal-800"
            rows={3}
            disabled={isCancelling}
          />
          <div className="flex gap-3">
            <Button variant="secondary" fullWidth onClick={() => setShowCancelModal(false)} disabled={isCancelling}>Keep Alert</Button>
            <Button variant="danger" fullWidth onClick={handleCancel} isLoading={isCancelling}>Cancel Alert</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default SOSRoomPage;
