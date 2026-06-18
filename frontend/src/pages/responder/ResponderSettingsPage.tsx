import React, { useState, useEffect } from 'react';
import { Settings, Save, ShieldCheck, Landmark } from 'lucide-react';
import { Card, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { responderService } from '@/services/responder.service';
import type { ResponderType } from '@/types';

const ResponderSettingsPage: React.FC = () => {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [serviceCity, setServiceCity] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [responderType, setResponderType] = useState<ResponderType>('VOLUNTEER');
  const [verificationStatus, setVerificationStatus] = useState<string>('UNVERIFIED');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const profile = await responderService.getProfile();
        if (profile) {
          setServiceCity(profile.serviceCity || '');
          setOrganizationName(profile.organizationName || '');
          setResponderType(profile.responderType || 'VOLUNTEER');
          setVerificationStatus(profile.verificationStatus || 'UNVERIFIED');
        }
      } catch (err: any) {
        addToast({
          type: 'error',
          title: 'Load Failed',
          description: err.response?.data?.message || err.message || 'Failed to load responder profile.',
        });
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [addToast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await responderService.updateProfile({
        serviceCity,
        organizationName,
        responderType,
      });
      addToast({
        type: 'success',
        title: 'Settings Saved',
        description: 'Your responder profile settings have been updated.',
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Save Failed',
        description: err.response?.data?.message || err.message || 'Failed to update settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-navy-600 mx-auto"></div>
        <p className="text-sm text-charcoal-400 mt-3">Loading settings...</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6 mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-charcoal-900 flex items-center gap-2">
          <Settings className="w-6 h-6 text-navy-600" /> Responder Settings
        </h1>
        <p className="text-charcoal-500 mt-1">Manage your active service area, credentials, and verification status</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Verification status indicator */}
        <Card className="border border-surface-200">
          <div className="card-padding flex items-start gap-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
              verificationStatus === 'APPROVED' ? 'bg-success-100' : 'bg-warning-100'
            }`}>
              <ShieldCheck className={`w-5.5 h-5.5 ${
                verificationStatus === 'APPROVED' ? 'text-success-600' : 'text-warning-600'
              }`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-charcoal-800">Verification Status</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                  verificationStatus === 'APPROVED'
                    ? 'bg-success-150 text-success-800'
                    : 'bg-warning-150 text-warning-800'
                }`}>
                  {verificationStatus.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="text-xs text-charcoal-400 mt-1 leading-normal">
                {verificationStatus === 'APPROVED'
                  ? 'Your responder account is fully verified. You are authorized to receive nearby emergency safety alerts.'
                  : 'Your credentials are under review by administrators. You will be notified once verification is completed.'}
              </p>
            </div>
          </div>
        </Card>

        {/* Configuration settings card */}
        <Card>
          <div className="card-padding space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-navy-100 rounded-lg flex items-center justify-center">
                <Landmark className="w-5 h-5 text-navy-600" />
              </div>
              <div>
                <CardTitle className="!text-base !mb-0">Service Area & Affiliation</CardTitle>
                <CardDescription className="!mt-0 !text-xs">Configure your primary location and type</CardDescription>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Service city"
                value={serviceCity}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setServiceCity(e.target.value)}
                placeholder="e.g. Mumbai"
                required
              />
              <Input
                label="Organization (optional)"
                value={organizationName}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOrganizationName(e.target.value)}
                placeholder="e.g. SafeWalk NGO"
              />
            </div>

            <div>
              <label className="input-label">Responder Type</label>
              <select
                value={responderType}
                onChange={(e) => setResponderType(e.target.value as ResponderType)}
                className="input"
              >
                <option value="VOLUNTEER">Volunteer</option>
                <option value="NGO">NGO Worker</option>
                <option value="CAMPUS_SECURITY">Campus Security</option>
                <option value="CORPORATE_SECURITY">Corporate Security</option>
                <option value="COMMUNITY_TEAM">Community Team</option>
              </select>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" isLoading={saving} leftIcon={<Save className="w-4 h-4" />}>
                Save Settings
              </Button>
            </div>
          </div>
        </Card>
      </form>
    </div>
  );
};

export default ResponderSettingsPage;
