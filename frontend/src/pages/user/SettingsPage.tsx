import React, { useState } from 'react';
import { Settings as SettingsIcon, Bell, Shield, Smartphone, KeyRound, LogOut, Check } from 'lucide-react';
import { Card, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import api from '@/services/api';

const SettingsPage: React.FC = () => {
  const { user, logout } = useAuth();
  const { addToast } = useToast();

  // Local UI preferences saved in localStorage
  const [preferences, setPreferences] = useState({
    pushNotifications: localStorage.getItem('pref_pushNotifications') !== 'false',
    emailNotifications: localStorage.getItem('pref_emailNotifications') !== 'false',
    soundAlerts: localStorage.getItem('pref_soundAlerts') !== 'false',
    holdToTrigger: localStorage.getItem('pref_holdToTrigger') !== 'false',
  });

  // Modal & form states
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const handlePreferenceChange = (key: keyof typeof preferences) => {
    const updatedVal = !preferences[key];
    setPreferences((prev) => ({ ...prev, [key]: updatedVal }));
    localStorage.setItem(`pref_${key}`, String(updatedVal));
    addToast({
      type: 'success',
      title: 'Preferences Updated',
      description: 'Your changes have been saved.',
    });
  };

  const handlePasswordFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPasswordForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      addToast({
        type: 'error',
        title: 'Validation Error',
        description: 'New passwords do not match.',
      });
      return;
    }

    if (passwordForm.newPassword.length < 10) {
      addToast({
        type: 'error',
        title: 'Validation Error',
        description: 'New password must be at least 10 characters long.',
      });
      return;
    }

    setIsChangingPassword(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });

      addToast({
        type: 'success',
        title: 'Password Changed',
        description: 'Your password has been changed successfully.',
      });
      setIsPasswordModalOpen(false);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Change Password Failed',
        description: err.response?.data?.message || err.message || 'Failed to change password.',
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6 mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-charcoal-900 flex items-center gap-2">
          <SettingsIcon className="w-6 h-6 text-navy-600" /> Settings
        </h1>
        <p className="text-charcoal-500 mt-1">Manage your platform preferences and security credentials</p>
      </div>

      {/* Notification Preferences */}
      <Card>
        <div className="card-padding space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-navy-100 rounded-lg flex items-center justify-center">
              <Bell className="w-5 h-5 text-navy-600" />
            </div>
            <div>
              <CardTitle className="!text-base !mb-0">Notifications</CardTitle>
              <CardDescription className="!mt-0 !text-xs">Customize how you receive platform updates and alerts</CardDescription>
            </div>
          </div>
          {[
            { key: 'pushNotifications' as const, label: 'Push notifications', desc: 'Browser push notifications for urgent safety alerts' },
            { key: 'emailNotifications' as const, label: 'Email notifications', desc: 'Email summaries for safety resources and log updates' },
            { key: 'soundAlerts' as const, label: 'Sound alerts', desc: 'Play audible alarm when emergency alerts arrive' },
          ].map((pref) => (
            <label
              key={pref.key}
              className="flex items-center justify-between p-3.5 rounded-xl border border-surface-150 hover:bg-surface-50 transition-colors cursor-pointer"
            >
              <div>
                <p className="text-sm font-semibold text-charcoal-800">{pref.label}</p>
                <p className="text-xs text-charcoal-450 mt-0.5">{pref.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={preferences[pref.key]}
                onChange={() => handlePreferenceChange(pref.key)}
                className="w-4.5 h-4.5 rounded border-surface-305 text-navy-600 focus:ring-navy-500 cursor-pointer"
              />
            </label>
          ))}
        </div>
      </Card>

      {/* SOS Configuration */}
      <Card>
        <div className="card-padding space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-emergency-100 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-emergency-600" />
            </div>
            <div>
              <CardTitle className="!text-base !mb-0">SOS Configuration</CardTitle>
              <CardDescription className="!mt-0 !text-xs">Emergency trigger configuration parameters</CardDescription>
            </div>
          </div>
          <label className="flex items-center justify-between p-3.5 rounded-xl border border-surface-150 hover:bg-surface-50 transition-colors cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-charcoal-800">Hold-to-trigger mode</p>
              <p className="text-xs text-charcoal-450 mt-0.5">Require 3-second hold to trigger SOS alert to prevent false triggers</p>
            </div>
            <input
              type="checkbox"
              checked={preferences.holdToTrigger}
              onChange={() => handlePreferenceChange('holdToTrigger')}
              className="w-4.5 h-4.5 rounded border-surface-305 text-navy-600 focus:ring-navy-500 cursor-pointer"
            />
          </label>
        </div>
      </Card>

      {/* Account Section */}
      <Card>
        <div className="card-padding space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-charcoal-100 rounded-lg flex items-center justify-center">
              <Smartphone className="w-5 h-5 text-charcoal-600" />
            </div>
            <div>
              <CardTitle className="!text-base !mb-0">Account Management</CardTitle>
              <CardDescription className="!mt-0 !text-xs">Manage authentication and session options</CardDescription>
            </div>
          </div>
          <div className="p-4 bg-surface-50 rounded-xl border border-surface-150">
            <p className="text-sm text-charcoal-600">
              Signed in as <span className="font-semibold text-charcoal-900">{user?.email || user?.phone}</span>
            </p>
            <p className="text-2xs text-charcoal-400 mt-1 uppercase font-bold tracking-wider">
              Role: {user?.role}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<KeyRound className="w-4 h-4" />}
              onClick={() => setIsPasswordModalOpen(true)}
            >
              Change Password
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="!text-emergency-600 hover:!bg-emergency-50"
              leftIcon={<LogOut className="w-4 h-4" />}
              onClick={logout}
            >
              Sign Out
            </Button>
          </div>
        </div>
      </Card>

      {/* Change Password Modal */}
      <Modal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
        title="Change Password"
        description="Provide your credentials below to update your account password."
      >
        <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
          <Input
            label="Current Password"
            name="currentPassword"
            type="password"
            value={passwordForm.currentPassword}
            onChange={handlePasswordFormChange}
            required
            placeholder="••••••••••••"
          />
          <Input
            label="New Password"
            name="newPassword"
            type="password"
            value={passwordForm.newPassword}
            onChange={handlePasswordFormChange}
            required
            placeholder="••••••••••••"
          />
          <Input
            label="Confirm New Password"
            name="confirmPassword"
            type="password"
            value={passwordForm.confirmPassword}
            onChange={handlePasswordFormChange}
            required
            placeholder="••••••••••••"
          />
          <div className="text-3xs text-charcoal-400 leading-normal">
            Password requirements: minimum 10 characters, at least 1 lowercase letter, 1 uppercase letter, and 1 number.
          </div>
          <div className="flex justify-end gap-3 pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsPasswordModalOpen(false)}
              disabled={isChangingPassword}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={isChangingPassword}>
              Update Password
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default SettingsPage;
