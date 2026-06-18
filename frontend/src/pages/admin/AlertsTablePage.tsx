import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { m } from 'framer-motion';
import { AlertTriangle, Search, Filter, Clock, MapPin, Eye, User } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { StatusChip } from '@/components/ui/StatusChip';
import { adminService } from '@/services/admin.service';
import type { Alert } from '@/types';
import { formatRelativeTime } from '@/utils/formatters';

const AlertsTablePage: React.FC = () => {
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Filtering & Pagination
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [totalPages, setTotalPages] = useState(1);

  const fetchAlerts = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await adminService.getAlerts({
        page,
        limit,
        status: statusFilter || undefined
      });
      setAlerts(response.items || []);
      setTotalPages(response.totalPages || 1);
    } catch (err: any) {
      console.error('Error fetching alerts registry:', err);
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, statusFilter]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setPage(1); // Reset to first page
  };

  const handleFilterChange = (status: string) => {
    setStatusFilter(status);
    setPage(1); // Reset to first page
  };

  // Local filtering for searches
  const filteredAlerts = alerts.filter(alert => {
    const userObj = alert.userId as any;
    const userName = userObj?.fullName || '';
    const query = searchQuery.toLowerCase();
    return (
      alert._id.toLowerCase().includes(query) ||
      userName.toLowerCase().includes(query) ||
      alert.addressText?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-charcoal-900">Alerts Registry</h1>
          <p className="text-charcoal-500 mt-1">Review, coordinate, and browse all platform emergency alerts</p>
        </div>
        <div className="flex flex-wrap gap-1.5 bg-white border border-surface-200 p-1 rounded-xl">
          {[
            { label: 'All Alerts', value: '' },
            { label: 'Active', value: 'ACTIVE' },
            { label: 'Assigned', value: 'RESPONDER_ASSIGNED' },
            { label: 'On Way', value: 'ON_THE_WAY' },
            { label: 'Reached', value: 'REACHED' },
            { label: 'Closed', value: 'CLOSED' },
            { label: 'False Alarm', value: 'FALSE_ALARM' },
          ].map((tab) => (
            <button
              type="button"
              key={tab.value}
              onClick={() => handleFilterChange(tab.value)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                statusFilter === tab.value
                  ? 'bg-navy-900 text-white shadow-sm'
                  : 'text-charcoal-500 hover:text-charcoal-800 hover:bg-surface-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <Card>
        <div className="p-4 border-b border-surface-200 bg-surface-50">
          <Input
            placeholder="Search alerts database by alert ID, user name, or address location..."
            value={searchQuery}
            onChange={handleSearchChange}
            leftIcon={<Search className="w-4 h-4 text-charcoal-400" />}
          />
        </div>

        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex justify-center py-16">
              <div className="w-8 h-8 border-3 border-navy-200 border-t-navy-600 rounded-full animate-spin" />
            </div>
          ) : filteredAlerts.length > 0 ? (
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-surface-200 bg-surface-50/50 text-left">
                  <th className="p-4 text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Alert ID</th>
                  <th className="p-4 text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Victim User</th>
                  <th className="p-4 text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Status</th>
                  <th className="p-4 text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Severity</th>
                  <th className="p-4 text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Created Date</th>
                  <th className="p-4 text-xs font-semibold text-charcoal-500 uppercase tracking-wider">Assigned Responder</th>
                  <th className="p-4 text-xs font-semibold text-charcoal-500 tracking-wider text-right uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredAlerts.map((alert) => {
                  const victim = alert.userId as any;
                  const responder = alert.assignedResponderId as any;
                  return (
                    <m.tr
                      key={alert._id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-surface-50/40 text-sm"
                    >
                      <td className="p-4 font-mono font-medium text-xs text-charcoal-500">
                        #{alert._id.slice(-6)}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 bg-surface-100 rounded-full flex items-center justify-center text-charcoal-600">
                            <User className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="font-semibold text-charcoal-800">{victim?.fullName || 'N/A'}</p>
                            <p className="text-xs text-charcoal-400">{victim?.phone || 'No phone'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <StatusChip status={alert.status} />
                      </td>
                      <td className="p-4">
                        <Badge
                          variant={
                            alert.severity === 'CRITICAL' ? 'red' : alert.severity === 'HIGH' ? 'amber' : 'gray'
                          }
                          className="font-bold tracking-wide text-[10px]"
                        >
                          {alert.severity}
                        </Badge>
                      </td>
                      <td className="p-4 text-charcoal-500 text-xs">
                        <div className="flex flex-col">
                          <span className="font-medium">{new Date(alert.createdAt).toLocaleDateString()}</span>
                          <span className="text-[10px] text-charcoal-400 mt-0.5">{formatRelativeTime(alert.createdAt)}</span>
                        </div>
                      </td>
                      <td className="p-4 text-charcoal-600">
                        {responder ? (
                          <div>
                            <p className="font-semibold text-charcoal-800">{responder.fullName}</p>
                            <p className="text-xs text-charcoal-400">{responder.phone || 'No phone'}</p>
                          </div>
                        ) : (
                          <span className="text-xs text-charcoal-400 italic">Unassigned</span>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                          onClick={() => navigate(`/admin/alerts/${alert._id}`)}
                        >
                          Manage
                        </Button>
                      </td>
                    </m.tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center text-charcoal-400">
              <AlertTriangle className="w-12 h-12 text-charcoal-300 mb-3" />
              <h3 className="text-lg font-semibold text-charcoal-700 mb-1">No alerts found</h3>
              <p className="text-sm text-charcoal-400 max-w-sm">There are no matching incidents in the platform history registry.</p>
            </div>
          )}
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-surface-200 bg-surface-50 flex items-center justify-between">
            <span className="text-xs text-charcoal-500">Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage(prev => Math.max(1, prev - 1))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage(prev => Math.min(totalPages, prev + 1))}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default AlertsTablePage;
