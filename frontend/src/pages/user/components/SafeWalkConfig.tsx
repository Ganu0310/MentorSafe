import React from 'react';
import { Navigation } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { EmergencyContact } from '@/types';

interface SafeWalkConfigProps {
  destinationName: string;
  setDestinationName: (name: string) => void;
  etaMinutes: number;
  setEtaMinutes: (min: number) => void;
  contacts: EmergencyContact[];
  selectedContactIds: string[];
  toggleContact: (id: string) => void;
  handleStartWalk: () => void;
  isLoading: boolean;
  navigate: (path: string) => void;
}

export const SafeWalkConfig: React.FC<SafeWalkConfigProps> = ({
  destinationName,
  setDestinationName,
  etaMinutes,
  setEtaMinutes,
  contacts,
  selectedContactIds,
  toggleContact,
  handleStartWalk,
  isLoading,
  navigate,
}) => {
  return (
    <Card>
      <div className="card-padding space-y-5">
        <CardTitle className="!text-base">Start Safe Walk</CardTitle>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-charcoal-600 mb-1">Destination Name *</label>
            <Input
              placeholder="e.g. University Girls Hostel"
              value={destinationName}
              onChange={(e) => setDestinationName(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal-600 mb-1">
              Estimated Journey Time *
            </label>
            <select
              value={etaMinutes}
              onChange={(e) => setEtaMinutes(Number(e.target.value))}
              className="w-full px-3.5 py-2 bg-white border border-surface-200 rounded-xl text-sm text-charcoal-800 focus:outline-none focus:ring-2 focus:ring-navy-500"
            >
              <option value={10}>10 minutes</option>
              <option value={20}>20 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={45}>45 minutes</option>
              <option value={60}>1 hour</option>
              <option value={120}>2 hours</option>
            </select>
          </div>

          {/* Choose Contacts */}
          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-charcoal-600">
              Notify Emergency Contacts
            </label>
            {contacts.length === 0 ? (
              <div className="p-3 border border-dashed border-surface-200 rounded-xl text-center text-xs text-charcoal-400">
                No contacts listed.{' '}
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/contacts')}
                  className="text-navy-600 font-semibold underline"
                >
                  Add Contacts
                </button>
              </div>
            ) : (
              <div className="max-h-[160px] overflow-y-auto divide-y divide-surface-100 border border-surface-200 rounded-xl p-2 bg-surface-50/50">
                {contacts.map((contact) => (
                  <div
                    key={contact._id}
                    onClick={() => toggleContact(contact._id)}
                    className="flex items-center gap-3 py-1.5 px-2 hover:bg-surface-100 rounded-lg cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedContactIds.includes(contact._id)}
                      readOnly
                      className="w-4 h-4 text-navy-600 border-surface-300 rounded focus:ring-navy-500"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-charcoal-800 truncate">
                        {contact.name}
                      </p>
                      <p className="text-[10px] text-charcoal-400 truncate">
                        {contact.relation} &bull; {contact.phone}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button
            onClick={handleStartWalk}
            variant="primary"
            fullWidth
            leftIcon={<Navigation className="w-4 h-4" />}
            disabled={isLoading}
          >
            Start Live Walk
          </Button>
        </div>
      </div>
    </Card>
  );
};
