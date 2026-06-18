import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit2, Trash2, Phone, Mail, MapPin, ShieldCheck, Loader, AlertCircle } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { resourcesService } from '@/services/resources.service';
import type { SafetyResource, ResourceType, ResourceVerificationStatus } from '@/types';
import { ResourceModal } from './components/ResourceModal';

const RESOURCE_TYPES: { label: string; value: ResourceType }[] = [
  { label: 'Police Station', value: 'POLICE_STATION' },
  { label: 'Hospital', value: 'HOSPITAL' },
  { label: 'NGO', value: 'NGO' },
  { label: 'One Stop Center', value: 'ONE_STOP_CENTER' },
  { label: 'Helpline', value: 'HELPLINE' },
  { label: 'Campus Security', value: 'CAMPUS_SECURITY' },
  { label: 'Safe Zone', value: 'SAFE_ZONE' },
];

const VERIFICATION_STATUSES: { label: string; value: ResourceVerificationStatus }[] = [
  { label: 'Verified', value: 'VERIFIED' },
  { label: 'Needs Review', value: 'NEEDS_REVIEW' },
  { label: 'Unverified', value: 'UNVERIFIED' },
];

const ResourcesPage: React.FC = () => {
  const { addToast } = useToast();
  const [resources, setResources] = useState<SafetyResource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [verificationFilter, setVerificationFilter] = useState<string>('');

  // Pagination
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [selectedResource, setSelectedResource] = useState<SafetyResource | null>(null);

  // Delete Dialog State
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [resourceToDelete, setResourceToDelete] = useState<SafetyResource | null>(null);

  const fetchResources = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Record<string, string | number> = {
        adminView: 'true',
        page,
        limit,
      };
      if (searchQuery) params.city = searchQuery;
      if (typeFilter) params.type = typeFilter;
      if (verificationFilter) params.verificationStatus = verificationFilter;

      const data = await resourcesService.getResources(params);
      setResources(data.items);
      setTotalPages(data.totalPages || 1);
    } catch (error) {
      console.error('[ResourcesPage] Error fetching resources:', error);
      addToast({
        type: 'error',
        title: 'Error Loading Resources',
        description: 'Failed to retrieve safety resources. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, searchQuery, typeFilter, verificationFilter, addToast]);

  useEffect(() => {
    fetchResources();
  }, [fetchResources]);

  const handleOpenCreate = () => {
    setModalMode('create');
    setSelectedResource(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (resource: SafetyResource) => {
    setModalMode('edit');
    setSelectedResource(resource);
    setIsModalOpen(true);
  };

  const handleOpenDelete = (resource: SafetyResource) => {
    setResourceToDelete(resource);
    setIsDeleteOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!resourceToDelete) return;

    try {
      await resourcesService.deleteResource(resourceToDelete._id);
      addToast({
        type: 'success',
        title: 'Resource Deactivated',
        description: `${resourceToDelete.name} has been set to inactive.`,
      });
      setIsDeleteOpen(false);
      setResourceToDelete(null);
      fetchResources();
    } catch (error) {
      console.error('[ResourcesPage] Error deleting resource:', error);
      addToast({
        type: 'error',
        title: 'Deactivation Failed',
        description: 'Failed to deactivate the resource. Please try again.',
      });
    }
  };

  const getVerificationBadge = (status: ResourceVerificationStatus) => {
    switch (status) {
      case 'VERIFIED':
        return <Badge variant="green">Verified</Badge>;
      case 'NEEDS_REVIEW':
        return <Badge variant="amber">Needs Review</Badge>;
      case 'UNVERIFIED':
        return <Badge variant="red">Unverified</Badge>;
      default:
        return <Badge variant="gray">{status}</Badge>;
    }
  };

  const getTypeLabel = (type: ResourceType) => {
    return RESOURCE_TYPES.find((t) => t.value === type)?.label || type;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-charcoal-900">Safety Zones & Resources</h1>
          <p className="text-charcoal-500 mt-1">Manage official emergency phone lines, police stations, safe spots, and NGOs</p>
        </div>
        <Button onClick={handleOpenCreate} leftIcon={<Plus className="w-4 h-4" />} variant="primary">
          Add Resource
        </Button>
      </div>

      {/* Filters Box */}
      <Card className="p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="w-full md:w-1/3">
          <Input
            placeholder="Search by city name..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            leftIcon={<Search className="w-4 h-4 text-charcoal-400" />}
          />
        </div>

        <div className="flex flex-wrap gap-3 w-full md:w-auto md:justify-end">
          <select
            name="typeFilter"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="px-3.5 py-2 text-xs font-semibold bg-white border border-surface-200 rounded-xl text-charcoal-700 focus:outline-none focus:ring-1 focus:ring-navy-500"
          >
            <option value="">All Types</option>
            {RESOURCE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>

          <select
            name="verificationFilter"
            value={verificationFilter}
            onChange={(e) => {
              setVerificationFilter(e.target.value);
              setPage(1);
            }}
            className="px-3.5 py-2 text-xs font-semibold bg-white border border-surface-200 rounded-xl text-charcoal-700 focus:outline-none focus:ring-1 focus:ring-navy-500"
          >
            <option value="">All Verification</option>
            {VERIFICATION_STATUSES.map((vs) => (
              <option key={vs.value} value={vs.value}>
                {vs.label}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* Table Data */}
      <Card>
        <div className="overflow-x-auto">
          <ResourcesTable
            resources={resources}
            isLoading={isLoading}
            getTypeLabel={getTypeLabel}
            getVerificationBadge={getVerificationBadge}
            handleOpenEdit={handleOpenEdit}
            handleOpenDelete={handleOpenDelete}
          />
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="p-4 flex items-center justify-between border-t border-surface-200 bg-surface-50/50">
            <span className="text-xs text-charcoal-500">
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                variant="secondary"
                size="sm"
              >
                Previous
              </Button>
              <Button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                variant="secondary"
                size="sm"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* CREATE & EDIT MODAL */}
      <ResourceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        mode={modalMode}
        selectedResource={selectedResource}
        onSaveSuccess={fetchResources}
      />

      {/* DELETE CONFIRMATION MODAL */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title="Deactivate Safety Resource"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 text-sm text-charcoal-600">
            <AlertCircle className="w-5 h-5 text-emergency-600 flex-shrink-0 mt-0.5" />
            <div>
              Are you sure you want to deactivate <span className="font-semibold text-charcoal-900">{resourceToDelete?.name}</span>?
              <p className="mt-1 text-xs text-charcoal-400">
                It will be hidden from the active user maps and nearby lists.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              onClick={() => setIsDeleteOpen(false)}
              variant="secondary"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleDeleteConfirm}
              variant="danger"
            >
              Deactivate
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ResourcesPage;

interface ResourcesTableProps {
  resources: SafetyResource[];
  isLoading: boolean;
  getTypeLabel: (type: ResourceType) => string;
  getVerificationBadge: (status: ResourceVerificationStatus) => React.ReactNode;
  handleOpenEdit: (resource: SafetyResource) => void;
  handleOpenDelete: (resource: SafetyResource) => void;
}

const ResourcesTable: React.FC<ResourcesTableProps> = ({
  resources,
  isLoading,
  getTypeLabel,
  getVerificationBadge,
  handleOpenEdit,
  handleOpenDelete,
}) => {
  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader className="w-8 h-8 text-navy-600 animate-spin" />
      </div>
    );
  }

  if (resources.length === 0) {
    return (
      <div className="p-16 text-center text-charcoal-400">
        <ShieldCheck className="w-10 h-10 mx-auto mb-3 text-charcoal-300 animate-pulse" />
        <p className="font-semibold text-charcoal-700">No resources matches found</p>
        <p className="text-xs text-charcoal-400 mt-1">Try relaxing filters or search terms.</p>
      </div>
    );
  }

  return (
    <table className="w-full text-left">
      <thead>
        <tr className="border-b border-surface-200 bg-surface-50 text-left">
          <th className="p-4 text-xs font-semibold text-charcoal-500 uppercase">Resource</th>
          <th className="p-4 text-xs font-semibold text-charcoal-500 uppercase">Type</th>
          <th className="p-4 text-xs font-semibold text-charcoal-500 uppercase">Contact</th>
          <th className="p-4 text-xs font-semibold text-charcoal-500 uppercase">City / State</th>
          <th className="p-4 text-xs font-semibold text-charcoal-500 uppercase">Status</th>
          <th className="p-4 text-xs font-semibold text-charcoal-500 uppercase">Verification</th>
          <th className="p-4 text-xs font-semibold text-charcoal-500 uppercase text-right">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-surface-150">
        {resources.map((resource) => (
          <tr key={resource._id} className="hover:bg-surface-50/50 text-sm">
            <td className="p-4">
              <div className="font-semibold text-charcoal-800">{resource.name}</div>
              <div className="text-xs text-charcoal-400 font-mono mt-0.5">
                {resource.location?.coordinates[1]?.toFixed(5)}, {resource.location?.coordinates[0]?.toFixed(5)}
              </div>
            </td>
            <td className="p-4 text-charcoal-600 font-medium">
              {getTypeLabel(resource.resourceType)}
            </td>
            <td className="p-4">
              {resource.phone && (
                <div className="flex items-center gap-1.5 text-xs text-charcoal-600">
                  <Phone className="w-3.5 h-3.5 text-charcoal-400" /> {resource.phone}
                </div>
              )}
              {resource.email && (
                <div className="flex items-center gap-1.5 text-xs text-charcoal-600 mt-1">
                  <Mail className="w-3.5 h-3.5 text-charcoal-400" /> {resource.email}
                </div>
              )}
              {!resource.phone && !resource.email && <span className="text-charcoal-400 text-xs">-</span>}
            </td>
            <td className="p-4">
              <div className="font-semibold text-charcoal-800">{resource.city || '-'}</div>
              <div className="text-xs text-charcoal-400">{resource.state || ''}</div>
            </td>
            <td className="p-4">
              {resource.isActive ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-2xs font-semibold bg-green-50 text-green-700 border border-green-200">
                  Active
                </span>
              ) : (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-2xs font-semibold bg-surface-100 text-charcoal-500 border border-surface-200">
                  Inactive
                </span>
              )}
            </td>
            <td className="p-4">{getVerificationBadge(resource.verificationStatus)}</td>
            <td className="p-4 text-right">
              <div className="flex justify-end gap-1">
                <Button
                  onClick={() => handleOpenEdit(resource)}
                  variant="ghost"
                  size="sm"
                  type="button"
                  title="Edit safety zone"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </Button>
                <Button
                  onClick={() => handleOpenDelete(resource)}
                  variant="ghost"
                  size="sm"
                  type="button"
                  className="text-emergency-500 hover:text-emergency-600 hover:bg-emergency-50"
                  title="Deactivate safety zone"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};
