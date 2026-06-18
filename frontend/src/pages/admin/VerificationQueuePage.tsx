import React, { useState, useEffect, useCallback } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { UserCheck, Search, ShieldAlert, FileText, Check, X, ShieldCheck, Download, AlertTriangle } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { adminService } from '@/services/admin.service';
import type { ResponderProfile } from '@/types';
import { formatRelativeTime } from '@/utils/formatters';

const VerificationQueuePage: React.FC = () => {
  const { addToast } = useToast();
  const [profiles, setProfiles] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Decision Modals
  const [selectedProfile, setSelectedProfile] = useState<any | null>(null);
  const [decisionType, setDecisionType] = useState<'approve' | 'reject' | 'suspend' | null>(null);
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchPending = useCallback(async () => {
    try {
      const pending = await adminService.getPendingResponders();
      setProfiles(pending);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Fetch Failed', description: err.message || 'Could not load pending responders.' });
    } finally {
      setIsLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  const openDecisionModal = (profile: any, type: 'approve' | 'reject' | 'suspend') => {
    setSelectedProfile(profile);
    setDecisionType(type);
    setReason('');
  };

  const handleVerifyDecision = async () => {
    if (!selectedProfile || !decisionType) return;
    if ((decisionType === 'reject' || decisionType === 'suspend') && reason.trim().length < 5) {
      addToast({ type: 'warning', title: 'Reason Required', description: 'Please provide a justification (min 5 characters).' });
      return;
    }

    setIsSubmitting(true);
    try {
      // Map 'approve' to VERIFIED and others accordingly
      const decision = decisionType === 'approve' ? 'VERIFIED' : decisionType === 'reject' ? 'REJECTED' : 'SUSPENDED';
      
      // Let's call the service method
      await adminService.verifyResponder(selectedProfile._id, decisionType, reason.trim() || undefined);
      
      addToast({
        type: 'success',
        title: 'Decision Logged',
        description: `Responder has been marked as ${decision.toLowerCase()}.`
      });
      setSelectedProfile(null);
      setDecisionType(null);
      fetchPending();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Action Failed', description: err.message || 'Could not save verification decision.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredProfiles = profiles.filter((p) => {
    const user = p.userId as any;
    if (!user) return false;
    const query = searchQuery.toLowerCase();
    return (
      user.fullName?.toLowerCase().includes(query) ||
      user.email?.toLowerCase().includes(query) ||
      p.serviceCity?.toLowerCase().includes(query) ||
      p.organizationName?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-charcoal-900">Verification Queue</h1>
          <p className="text-charcoal-500 mt-1">Review registrations and documentation for nearby responders</p>
        </div>
        <Badge variant={profiles.length > 0 ? 'amber' : 'gray'}>
          {profiles.length} Pending Responder(s)
        </Badge>
      </div>

      <Card>
        <div className="p-4 border-b border-surface-200 bg-surface-50">
          <Input
            placeholder="Search pending responders by name, email, city, or organization..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4 text-charcoal-400" />}
          />
        </div>

        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-3 border-navy-200 border-t-navy-600 rounded-full animate-spin" />
            </div>
          ) : filteredProfiles.length > 0 ? (
            <table className="w-full">
              <thead>
                <tr className="border-b border-surface-200 text-left bg-surface-50/50">
                  <th className="p-4 text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Responder Name</th>
                  <th className="p-4 text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Onboarding Type</th>
                  <th className="p-4 text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Organization & City</th>
                  <th className="p-4 text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Submitted</th>
                  <th className="p-4 text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Verification Docs</th>
                  <th className="p-4 text-xs font-semibold text-charcoal-500 tracking-wider text-right uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredProfiles.map((profile) => {
                  const user = profile.userId as any;
                  return (
                    <m.tr
                      key={profile._id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-surface-50/40 text-sm"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-navy-100 rounded-full flex items-center justify-center text-navy-700 font-bold">
                            {user?.fullName?.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() || 'U'}
                          </div>
                          <div>
                            <p className="font-semibold text-charcoal-800">{user?.fullName || 'N/A'}</p>
                            <p className="text-xs text-charcoal-400">{user?.email || 'No Email'} • {user?.phone || 'No Phone'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge variant="navy" className="text-xs font-semibold uppercase">
                          {profile.responderType || 'Volunteer'}
                        </Badge>
                      </td>
                      <td className="p-4 text-charcoal-600">
                        <p className="font-medium">{profile.organizationName || 'Individual'}</p>
                        <p className="text-xs text-charcoal-400">{profile.serviceCity || 'No city specified'}</p>
                      </td>
                      <td className="p-4 text-charcoal-400 text-xs">
                        {formatRelativeTime(profile.createdAt)}
                      </td>
                      <td className="p-4">
                        <div className="flex flex-col gap-1">
                          {profile.documents && profile.documents.length > 0 ? (
                            profile.documents.map((doc: any) => (
                              <div key={doc._id} className="flex items-center gap-1.5 text-xs text-navy-600 hover:text-navy-700 font-medium">
                                <FileText className="w-3.5 h-3.5 text-charcoal-400 flex-shrink-0" />
                                <span className="truncate max-w-[150px]">{doc.originalFileName}</span>
                                <span className="text-[10px] text-charcoal-400">({(doc.sizeBytes / 1024).toFixed(1)} KB)</span>
                              </div>
                            ))
                          ) : (
                            <span className="text-xs text-orange-500 font-medium flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5" /> No files uploaded
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openDecisionModal(profile, 'approve')}
                            className="p-2 bg-success-50 hover:bg-success-100 text-success-600 rounded-xl transition-all"
                            title="Approve Responder"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openDecisionModal(profile, 'reject')}
                            className="p-2 bg-emergency-50 hover:bg-emergency-100 text-emergency-600 rounded-xl transition-all"
                            title="Reject Verification"
                          >
                            <X className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openDecisionModal(profile, 'suspend')}
                            className="p-2 bg-warning-50 hover:bg-warning-100 text-warning-600 rounded-xl transition-all"
                            title="Suspend Responder"
                          >
                            <AlertTriangle className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </m.tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center text-charcoal-400">
              <UserCheck className="w-12 h-12 text-charcoal-300 mb-3" />
              <h3 className="text-lg font-semibold text-charcoal-700 mb-1">No pending verifications</h3>
              <p className="text-sm text-charcoal-400 max-w-sm">When a responder registers and uploads credentials, they will appear here for review.</p>
            </div>
          )}
        </div>
      </Card>

      {/* Decision confirmation dialog */}
      <Modal
        isOpen={selectedProfile !== null}
        onClose={() => { setSelectedProfile(null); setDecisionType(null); }}
        title={`${decisionType === 'approve' ? 'Approve' : decisionType === 'reject' ? 'Reject' : 'Suspend'} Responder`}
        description={
          decisionType === 'approve'
            ? `Are you sure you want to approve ${selectedProfile?.userId?.fullName}? This grants them full responder credentials to receive and coordinate nearby SOS alerts.`
            : `Please specify the justification reason for ${decisionType === 'reject' ? 'rejecting' : 'suspending'} responder ${selectedProfile?.userId?.fullName}.`
        }
      >
        <div className="space-y-4">
          {(decisionType === 'reject' || decisionType === 'suspend') && (
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Identity ID is blurry, credentials invalid, failed verification check..."
              className="input min-h-[90px] resize-none text-charcoal-800"
              rows={3}
              disabled={isSubmitting}
            />
          )}

          <div className="flex gap-3">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => { setSelectedProfile(null); setDecisionType(null); }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              variant={decisionType === 'approve' ? 'primary' : 'danger'}
              fullWidth
              onClick={handleVerifyDecision}
              isLoading={isSubmitting}
            >
              Confirm
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default VerificationQueuePage;
