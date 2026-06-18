import React, { useState, useEffect, useRef } from 'react';
import { Globe, MapPin } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { resourcesService } from '@/services/resources.service';
import type { SafetyResource, ResourceType, ResourceVerificationStatus } from '@/types';

const RESOURCE_TYPES: { label: string; value: ResourceType }[] = [
  { label: 'Police Station', value: 'POLICE_STATION' },
  { label: 'Hospital', value: 'HOSPITAL' },
  { label: 'NGO', value: 'NGO' },
  { label: 'One Stop Center', value: 'ONE_STOP_CENTER' },
  { label: 'Helpline', value: 'HELPLINE' },
  { label: 'Campus Security', value: 'CAMPUS_SECURITY' },
  { label: 'Safe Zone', value: 'SAFE_ZONE' },
];

const SOURCE_TYPES = [
  { label: 'Official Website', value: 'official' },
  { label: 'Government Dataset', value: 'government_dataset' },
  { label: 'OpenStreetMap / Public Map', value: 'open_map' },
  { label: 'Verified Safety Partner', value: 'verified_partner' },
  { label: 'Media Report / News API', value: 'media_api' },
];

const VERIFICATION_STATUSES: { label: string; value: ResourceVerificationStatus }[] = [
  { label: 'Verified', value: 'VERIFIED' },
  { label: 'Needs Review', value: 'NEEDS_REVIEW' },
  { label: 'Unverified', value: 'UNVERIFIED' },
];

interface FormState {
  name: string;
  resourceType: ResourceType;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  latitude: string;
  longitude: string;
  sourceUrl: string;
  sourcePublisher: string;
  sourceTitle: string;
  sourceType: 'official' | 'government_dataset' | 'open_map' | 'verified_partner' | 'media_api';
  licenseOrTerms: string;
  verificationStatus: ResourceVerificationStatus;
  lastVerifiedAt: string;
  imageUrl: string;
  isActive: boolean;
}

const initialFormState: FormState = {
  name: '',
  resourceType: 'POLICE_STATION',
  phone: '',
  email: '',
  address: '',
  city: '',
  state: '',
  latitude: '',
  longitude: '',
  sourceUrl: '',
  sourcePublisher: '',
  sourceTitle: '',
  sourceType: 'official',
  licenseOrTerms: '',
  verificationStatus: 'NEEDS_REVIEW',
  lastVerifiedAt: '',
  imageUrl: '',
  isActive: true,
};

// Extracted Subcomponent for Location Coordinates Fields
interface LocationFieldsProps {
  formState: FormState;
  handleInputChange: (e: React.ChangeEvent<any>) => void;
  formErrors: Partial<Record<keyof FormState, string>>;
}

const LocationFields: React.FC<LocationFieldsProps> = ({ formState, handleInputChange, formErrors }) => (
  <div className="p-3 bg-surface-50 border border-surface-150 rounded-xl space-y-3">
    <p className="text-xs font-semibold text-navy-800 flex items-center gap-1.5">
      <MapPin className="w-3.5 h-3.5" /> Location Coordinates
    </p>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className="block text-2xs font-semibold text-charcoal-500 mb-1">Latitude *</label>
        <Input
          name="latitude"
          type="number"
          step="0.000001"
          value={formState.latitude}
          onChange={handleInputChange}
          error={formErrors.latitude}
          placeholder="28.6139"
        />
      </div>
      <div>
        <label className="block text-2xs font-semibold text-charcoal-500 mb-1">Longitude *</label>
        <Input
          name="longitude"
          type="number"
          step="0.000001"
          value={formState.longitude}
          onChange={handleInputChange}
          error={formErrors.longitude}
          placeholder="77.2090"
        />
      </div>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      <div>
        <label className="block text-2xs font-semibold text-charcoal-500 mb-1">Address</label>
        <input
          name="address"
          value={formState.address}
          onChange={handleInputChange}
          className="w-full px-3 py-1.5 bg-white border border-surface-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-navy-500"
          placeholder="12 Parliament Street"
        />
      </div>
      <div>
        <label className="block text-2xs font-semibold text-charcoal-500 mb-1">City</label>
        <input
          name="city"
          value={formState.city}
          onChange={handleInputChange}
          className="w-full px-3 py-1.5 bg-white border border-surface-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-navy-500"
          placeholder="New Delhi"
        />
      </div>
      <div>
        <label className="block text-2xs font-semibold text-charcoal-500 mb-1">State</label>
        <input
          name="state"
          value={formState.state}
          onChange={handleInputChange}
          className="w-full px-3 py-1.5 bg-white border border-surface-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-navy-500"
          placeholder="Delhi"
        />
      </div>
    </div>
  </div>
);

// Extracted Subcomponent for Source Metadata & Verification Fields
interface SourceMetadataProps {
  formState: FormState;
  handleInputChange: (e: React.ChangeEvent<any>) => void;
  formErrors: Partial<Record<keyof FormState, string>>;
}

const SourceMetadata: React.FC<SourceMetadataProps> = ({ formState, handleInputChange, formErrors }) => (
  <div className="p-3 bg-indigo-50/40 border border-indigo-100/60 rounded-xl space-y-3">
    <p className="text-xs font-semibold text-indigo-800 flex items-center gap-1.5">
      <Globe className="w-3.5 h-3.5" /> Source Metadata & Verification
    </p>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className="block text-2xs font-semibold text-charcoal-600 mb-1">Source URL *</label>
        <Input
          name="sourceUrl"
          value={formState.sourceUrl}
          onChange={handleInputChange}
          error={formErrors.sourceUrl}
          placeholder="https://delhipolice.gov.in/stations"
        />
      </div>
      <div>
        <label className="block text-2xs font-semibold text-charcoal-600 mb-1">Source Publisher *</label>
        <Input
          name="sourcePublisher"
          value={formState.sourcePublisher}
          onChange={handleInputChange}
          error={formErrors.sourcePublisher}
          placeholder="Delhi Police Department"
        />
      </div>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      <div>
        <label className="block text-2xs font-semibold text-charcoal-500 mb-1">Source Title</label>
        <input
          name="sourceTitle"
          value={formState.sourceTitle}
          onChange={handleInputChange}
          className="w-full px-3 py-1.5 bg-white border border-surface-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-navy-500"
          placeholder="Directory of Police Stations"
        />
      </div>
      <div>
        <label className="block text-2xs font-semibold text-charcoal-500 mb-1">Source Type *</label>
        <select
          name="sourceType"
          value={formState.sourceType}
          onChange={handleInputChange}
          className="w-full px-3 py-1.5 bg-white border border-surface-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-navy-500"
        >
          {SOURCE_TYPES.map((st) => (
            <option key={st.value} value={st.value}>
              {st.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-2xs font-semibold text-charcoal-500 mb-1">Verification Status</label>
        <select
          name="verificationStatus"
          value={formState.verificationStatus}
          onChange={handleInputChange}
          className="w-full px-3 py-1.5 bg-white border border-surface-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-navy-500"
        >
          {VERIFICATION_STATUSES.map((vs) => (
            <option key={vs.value} value={vs.value}>
              {vs.label}
            </option>
          ))}
        </select>
      </div>
    </div>

    {/* Conditional validation fields for VERIFIED status */}
    {formState.verificationStatus === 'VERIFIED' && (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-indigo-100/50">
        <div>
          <label className="block text-2xs font-semibold text-indigo-900 mb-1">Last Verified Date *</label>
          <Input
            name="lastVerifiedAt"
            type="date"
            value={formState.lastVerifiedAt}
            onChange={handleInputChange}
            error={formErrors.lastVerifiedAt}
          />
        </div>
        <div>
          <label className="block text-2xs font-semibold text-indigo-900 mb-1">License / Usage Terms *</label>
          <Input
            name="licenseOrTerms"
            value={formState.licenseOrTerms}
            onChange={handleInputChange}
            error={formErrors.licenseOrTerms}
            placeholder="Government Open License 2.0"
          />
        </div>
      </div>
    )}
  </div>
);

interface ResourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'create' | 'edit';
  selectedResource: SafetyResource | null;
  onSaveSuccess: () => void;
}

export const ResourceModal: React.FC<ResourceModalProps> = ({
  isOpen,
  onClose,
  mode,
  selectedResource,
  onSaveSuccess,
}) => {
  const { addToast } = useToast();
  const [formState, setFormState] = useState<FormState>(initialFormState);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const prevIsOpenRef = useRef(isOpen);
  const prevModeRef = useRef(mode);
  const prevSelectedResourceRef = useRef(selectedResource);

  if (isOpen !== prevIsOpenRef.current || mode !== prevModeRef.current || selectedResource !== prevSelectedResourceRef.current) {
    prevIsOpenRef.current = isOpen;
    prevModeRef.current = mode;
    prevSelectedResourceRef.current = selectedResource;

    if (isOpen) {
      if (mode === 'edit' && selectedResource) {
        setFormState({
          name: selectedResource.name || '',
          resourceType: selectedResource.resourceType || 'POLICE_STATION',
          phone: selectedResource.phone || '',
          email: selectedResource.email || '',
          address: selectedResource.address || '',
          city: selectedResource.city || '',
          state: selectedResource.state || '',
          latitude: selectedResource.location?.coordinates[1]?.toString() || '',
          longitude: selectedResource.location?.coordinates[0]?.toString() || '',
          sourceUrl: selectedResource.sourceUrl || '',
          sourcePublisher: selectedResource.sourcePublisher || '',
          sourceTitle: selectedResource.sourceTitle || '',
          sourceType: (selectedResource as any).sourceType || 'official',
          licenseOrTerms: selectedResource.licenseOrTerms || '',
          verificationStatus: selectedResource.verificationStatus || 'NEEDS_REVIEW',
          lastVerifiedAt: selectedResource.lastVerifiedAt ? new Date(selectedResource.lastVerifiedAt).toISOString().split('T')[0] : '',
          imageUrl: selectedResource.imageUrl || '',
          isActive: selectedResource.isActive !== undefined ? selectedResource.isActive : true,
        });
      } else {
        setFormState({
          ...initialFormState,
          lastVerifiedAt: new Date().toISOString().split('T')[0],
        });
      }
      setFormErrors({});
    }
  }

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    const val = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
    setFormState((prev) => ({ ...prev, [name]: val }));
    if (formErrors[name as keyof FormState]) {
      setFormErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const validateForm = (): boolean => {
    const errors: Partial<Record<keyof FormState, string>> = {};

    if (!formState.name.trim()) errors.name = 'Resource name is required';
    if (!formState.sourceUrl.trim()) {
      errors.sourceUrl = 'Source URL is required';
    } else {
      try {
        new URL(formState.sourceUrl);
      } catch (err) {
        errors.sourceUrl = 'Please enter a valid URL';
      }
    }
    if (!formState.sourcePublisher.trim()) errors.sourcePublisher = 'Source publisher is required';

    const latNum = parseFloat(formState.latitude);
    const lngNum = parseFloat(formState.longitude);

    if (formState.latitude === '' || isNaN(latNum) || latNum < -90 || latNum > 90) {
      errors.latitude = 'Latitude must be between -90 and 90';
    }
    if (formState.longitude === '' || isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
      errors.longitude = 'Longitude must be between -180 and 180';
    }

    if (formState.verificationStatus === 'VERIFIED') {
      if (!formState.lastVerifiedAt) {
        errors.lastVerifiedAt = 'Verified resources require verification date';
      }
      if (!formState.licenseOrTerms.trim()) {
        errors.licenseOrTerms = 'Verified resources require licensing terms';
      }
    }

    if (formState.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formState.email)) {
      errors.email = 'Please enter a valid email address';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const payload: Record<string, any> = {
        name: formState.name,
        resourceType: formState.resourceType,
        phone: formState.phone || null,
        email: formState.email || null,
        address: formState.address || null,
        city: formState.city || null,
        state: formState.state || null,
        latitude: parseFloat(formState.latitude),
        longitude: parseFloat(formState.longitude),
        sourceUrl: formState.sourceUrl,
        sourcePublisher: formState.sourcePublisher,
        sourceTitle: formState.sourceTitle || null,
        sourceType: formState.sourceType,
        licenseOrTerms: formState.licenseOrTerms || null,
        verificationStatus: formState.verificationStatus,
        lastVerifiedAt: formState.lastVerifiedAt ? new Date(formState.lastVerifiedAt).toISOString() : null,
        imageUrl: formState.imageUrl || null,
        isActive: formState.isActive,
      };

      if (mode === 'create') {
        await resourcesService.createResource(payload);
        addToast({
          type: 'success',
          title: 'Resource Created',
          description: `Successfully added ${formState.name}`,
        });
      } else {
        if (!selectedResource) return;
        await resourcesService.updateResource(selectedResource._id, payload);
        addToast({
          type: 'success',
          title: 'Resource Updated',
          description: `Successfully updated ${formState.name}`,
        });
      }

      onSaveSuccess();
      onClose();
    } catch (error: any) {
      console.error('[ResourceModal] Error submitting form:', error);
      const errMsg = error.response?.data?.message || 'Check form fields and try again.';
      addToast({
        type: 'error',
        title: 'Save Failed',
        description: errMsg,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === 'create' ? 'Add Safety Resource' : 'Edit Safety Resource'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4.5 max-h-[70vh] overflow-y-auto px-1.5 py-1">
        {/* General Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-charcoal-600 mb-1">Resource Name *</label>
            <Input
              name="name"
              value={formState.name}
              onChange={handleInputChange}
              error={formErrors.name}
              placeholder="Central Police Headquarters"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal-600 mb-1">Resource Type *</label>
            <select
              name="resourceType"
              value={formState.resourceType}
              onChange={handleInputChange}
              className="w-full px-3.5 py-2 bg-white border border-surface-200 rounded-xl text-sm text-charcoal-800 focus:outline-none focus:ring-2 focus:ring-navy-500"
            >
              {RESOURCE_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-charcoal-600 mb-1">Phone Number</label>
            <Input
              name="phone"
              value={formState.phone}
              onChange={handleInputChange}
              error={formErrors.phone}
              placeholder="+91 9876543210"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal-600 mb-1">Email Address</label>
            <Input
              name="email"
              type="email"
              value={formState.email}
              onChange={handleInputChange}
              error={formErrors.email}
              placeholder="contact@safety.gov"
            />
          </div>
        </div>

        {/* Location Fields */}
        <LocationFields formState={formState} handleInputChange={handleInputChange} formErrors={formErrors} />

        {/* Source/Verification metadata */}
        <SourceMetadata formState={formState} handleInputChange={handleInputChange} formErrors={formErrors} />

        {/* Active status & Image */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-charcoal-600 mb-1">Image URL</label>
            <Input
              name="imageUrl"
              value={formState.imageUrl}
              onChange={handleInputChange}
              error={formErrors.imageUrl}
              placeholder="https://images.unsplash.com/photo-..."
            />
          </div>
          <div className="flex items-center gap-3 pt-6">
            <input
              id="isActive"
              name="isActive"
              type="checkbox"
              checked={formState.isActive}
              onChange={handleInputChange}
              className="w-4.5 h-4.5 text-navy-600 bg-white border-surface-300 rounded focus:ring-navy-500"
            />
            <label htmlFor="isActive" className="text-xs font-semibold text-charcoal-700 cursor-pointer">
              Publish immediately (Active)
            </label>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-surface-200">
          <Button
            type="button"
            onClick={onClose}
            variant="secondary"
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting} isLoading={isSubmitting}>
            {mode === 'create' ? 'Create' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
