import React, { useState } from 'react';
import { User, Phone, Mail, MapPin, Heart, Save, Shield } from 'lucide-react';
import { Card, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import api from '@/services/api';

const SafetyProfilePage: React.FC = () => {
  const { user, updateUser } = useAuth();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    dateOfBirth: user?.profile?.dateOfBirth ? new Date(user.profile.dateOfBirth).toISOString().split('T')[0] : '',
    gender: user?.profile?.gender || '',
    bloodGroup: user?.profile?.bloodGroup || '',
    defaultCity: user?.profile?.defaultCity || '',
    defaultArea: user?.profile?.defaultArea || '',
    medicalNotes: user?.profile?.medicalNotes || '',
  });

  const [consent, setConsent] = useState({
    shareLocationDuringEmergency: user?.consent?.shareLocationDuringEmergency ?? true,
    notifyTrustedContacts: user?.consent?.notifyTrustedContacts ?? true,
    allowResponderContact: user?.consent?.allowResponderContact ?? true,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleConsentChange = (key: keyof typeof consent) => {
    setConsent(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        fullName: formData.fullName || undefined,
        dateOfBirth: formData.dateOfBirth ? new Date(formData.dateOfBirth).toISOString() : null,
        gender: formData.gender || null,
        bloodGroup: formData.bloodGroup || null,
        medicalNotes: formData.medicalNotes || null,
        defaultCity: formData.defaultCity || null,
        defaultArea: formData.defaultArea || null,
        consent
      };
      
      const { data } = await api.patch('/users/me/profile', payload);
      if (data && data.data) {
        updateUser(data.data);
      }
      
      addToast({ type: 'success', title: 'Profile updated', description: 'Your safety profile has been saved.' });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Update failed',
        description: err.response?.data?.message || err.message || 'Failed to update safety profile.'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-charcoal-900">Safety Profile</h1>
        <p className="text-charcoal-500 mt-1">Manage your personal and emergency information</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal Info */}
        <Card>
          <div className="card-padding space-y-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 bg-navy-100 rounded-lg flex items-center justify-center">
                <User className="w-5 h-5 text-navy-600" />
              </div>
              <div>
                <CardTitle className="!text-base !mb-0">Personal Information</CardTitle>
                <CardDescription className="!mt-0 !text-xs">Basic details for your safety profile</CardDescription>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Full name" name="fullName" value={formData.fullName} onChange={handleChange} required />
              <Input label="Email" name="email" type="email" value={formData.email} onChange={handleChange} disabled />
              <Input label="Phone" name="phone" type="tel" value={formData.phone} onChange={handleChange} placeholder="+91 XXXXX XXXXX" disabled />
              <Input label="Date of birth" name="dateOfBirth" type="date" value={formData.dateOfBirth} onChange={handleChange} />
              <div>
                <label className="input-label">Gender</label>
                <select name="gender" value={formData.gender} onChange={handleChange} className="input">
                  <option value="">Select</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="non-binary">Non-binary</option>
                  <option value="prefer-not-to-say">Prefer not to say</option>
                </select>
              </div>
            </div>
          </div>
        </Card>
 
        {/* Location */}
        <Card>
          <div className="card-padding space-y-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 bg-success-100 rounded-lg flex items-center justify-center">
                <MapPin className="w-5 h-5 text-success-600" />
              </div>
              <div>
                <CardTitle className="!text-base !mb-0">Default Location</CardTitle>
                <CardDescription className="!mt-0 !text-xs">Used for nearby resource lookup</CardDescription>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="City" name="defaultCity" value={formData.defaultCity} onChange={handleChange} placeholder="e.g. Mumbai" />
              <Input label="Area" name="defaultArea" value={formData.defaultArea} onChange={handleChange} placeholder="e.g. Andheri West" />
            </div>
          </div>
        </Card>

        {/* Medical Info */}
        <Card>
          <div className="card-padding space-y-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 bg-red-100 rounded-lg flex items-center justify-center">
                <Heart className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <CardTitle className="!text-base !mb-0">Medical Information</CardTitle>
                <CardDescription className="!mt-0 !text-xs">Important health details for emergency responders</CardDescription>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="input-label">Blood group</label>
                <select name="bloodGroup" value={formData.bloodGroup} onChange={handleChange} className="input">
                  <option value="">Select (optional)</option>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="input-label">Medical Notes</label>
                <textarea
                  name="medicalNotes"
                  value={formData.medicalNotes}
                  onChange={handleChange}
                  placeholder="Allergies, chronic illnesses, medications, or emergency contact details..."
                  className="w-full px-3.5 py-2.5 bg-white border border-surface-200 rounded-xl text-sm text-charcoal-800 placeholder-charcoal-350 focus:outline-none focus:ring-2 focus:ring-navy-500 focus:border-transparent min-h-[100px]"
                />
              </div>
            </div>
          </div>
        </Card>
 
        {/* Consent */}
        <Card>
          <div className="card-padding space-y-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 bg-warning-100 rounded-lg flex items-center justify-center">
                <Shield className="w-5 h-5 text-warning-600" />
              </div>
              <div>
                <CardTitle className="!text-base !mb-0">Consent Settings</CardTitle>
                <CardDescription className="!mt-0 !text-xs">Control what is shared during emergencies</CardDescription>
              </div>
            </div>
            {[
              { key: 'shareLocationDuringEmergency', label: 'Share live location during emergencies', desc: 'Your coordinates will be shared with trusted contacts and assigned responders' },
              { key: 'notifyTrustedContacts', label: 'Notify trusted contacts automatically', desc: 'SMS, email, or WhatsApp notifications sent when SOS is triggered' },
              { key: 'allowResponderContact', label: 'Allow verified responder contact', desc: 'Responders can view your approximate location and contact you during incidents' },
            ].map((item) => (
              <label key={item.key} className="flex items-start gap-3 p-3 rounded-button hover:bg-surface-50 transition-colors cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent[item.key as keyof typeof consent]}
                  onChange={() => handleConsentChange(item.key as keyof typeof consent)}
                  className="w-4 h-4 mt-1 rounded border-charcoal-300 text-navy-600 focus:ring-navy-500"
                />
                <div>
                  <p className="text-sm font-medium text-charcoal-800">{item.label}</p>
                  <p className="text-xs text-charcoal-400 mt-0.5">{item.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </Card>
 
        <div className="flex justify-end">
          <Button type="submit" size="lg" isLoading={loading} leftIcon={<Save className="w-4 h-4" />}>
            Save Profile
          </Button>
        </div>
      </form>
    </div>
  );
};

export default SafetyProfilePage;
