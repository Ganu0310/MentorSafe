import React, { useState, useEffect, useCallback } from 'react';
import { Users, Search, AlertTriangle, ShieldCheck, UserX, UserCheck, ShieldAlert, ArrowLeft, ArrowRight } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import { adminService } from '@/services/admin.service';
import type { User } from '@/types';
import { formatRelativeTime } from '@/utils/formatters';

const UserManagementPage: React.FC = () => {
  const { addToast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'SUSPENDED'>('ALL');
  
  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const limit = 10;

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Record<string, string | number> = {
        page,
        limit,
      };
      if (statusFilter !== 'ALL') {
        params.status = statusFilter;
      }
      const response = await adminService.getUsers(params);
      setUsers(response.items || []);
      setTotalPages(response.pages || response.totalPages || 1);
      setTotalCount(response.total || 0);
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Fetch Failed',
        description: err.response?.data?.message || err.message || 'Could not load users list.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter, addToast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleToggleStatus = async (userId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await adminService.updateUserStatus(userId, nextStatus);
      addToast({
        type: 'success',
        title: 'Status Updated',
        description: `User account is now ${nextStatus.toLowerCase()}.`,
      });
      fetchUsers();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Action Failed',
        description: err.response?.data?.message || err.message || 'Could not update user status.',
      });
    }
  };

  // Local search filter
  const filteredUsers = searchQuery.trim()
    ? users.filter((u) => {
        const query = searchQuery.toLowerCase();
        return (
          u.fullName?.toLowerCase().includes(query) ||
          u.email?.toLowerCase().includes(query) ||
          u.phone?.toLowerCase().includes(query) ||
          u.role?.toLowerCase().includes(query)
        );
      })
    : users;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-charcoal-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-navy-600" /> User Management
          </h1>
          <p className="text-charcoal-500 mt-1">Suspend, activate, and manage platform roles for victim users and responders</p>
        </div>
        <div className="flex gap-2">
          {(['ALL', 'ACTIVE', 'SUSPENDED'] as const).map((status) => (
            <button
              type="button"
              key={status}
              onClick={() => {
                setStatusFilter(status);
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                statusFilter === status
                  ? 'bg-navy-950 border-navy-950 text-white shadow-xs'
                  : 'bg-white border-surface-200 text-charcoal-600 hover:bg-surface-50'
              }`}
            >
              {status === 'ALL' ? 'All Users' : status.charAt(0) + status.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="p-4 border-b border-surface-200 bg-surface-50 flex items-center gap-3">
          <div className="flex-1 max-w-md">
            <Input
              placeholder="Search current page..."
              value={searchQuery}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="w-4 h-4 text-charcoal-400" />}
            />
          </div>
          <div className="text-xs text-charcoal-400 font-medium ml-auto">
            Showing {filteredUsers.length} of {totalCount} total users
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-200 bg-surface-50/50">
                <th className="text-left p-4 text-xs font-bold text-charcoal-500 uppercase tracking-wider">User</th>
                <th className="text-left p-4 text-xs font-bold text-charcoal-500 uppercase tracking-wider">Contact Info</th>
                <th className="text-left p-4 text-xs font-bold text-charcoal-500 uppercase tracking-wider">Role</th>
                <th className="text-left p-4 text-xs font-bold text-charcoal-500 uppercase tracking-wider">Status</th>
                <th className="text-left p-4 text-xs font-bold text-charcoal-500 uppercase tracking-wider">Joined</th>
                <th className="text-right p-4 text-xs font-bold text-charcoal-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-charcoal-400">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-navy-600 mx-auto"></div>
                    <p className="text-sm mt-3">Loading users list...</p>
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-charcoal-400">
                    <Users className="w-8 h-8 mx-auto mb-2 text-charcoal-350" />
                    <p className="text-sm font-semibold">No users found</p>
                    <p className="text-xs text-charcoal-400 mt-0.5">Try widening your filters or search terms.</p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((item) => (
                  <tr key={item._id} className="border-b border-surface-150 hover:bg-surface-50/30 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-navy-100 rounded-full flex items-center justify-center text-navy-700 font-bold text-sm">
                          {item.fullName?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || 'U'}
                        </div>
                        <div>
                          <p className="font-semibold text-charcoal-800 text-sm">{item.fullName || 'N/A'}</p>
                          {item.profile?.defaultCity && (
                            <p className="text-xs text-charcoal-400">{item.profile.defaultCity}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-charcoal-700 text-sm">
                      <p>{item.email || '—'}</p>
                      <p className="text-xs text-charcoal-400 mt-0.5">{item.phone || '—'}</p>
                    </td>
                    <td className="p-4">
                      <Badge variant={item.role === 'RESPONDER' ? 'navy' : item.role === 'USER' ? 'navy' : 'amber'}>
                        {item.role}
                      </Badge>
                    </td>
                    <td className="p-4">
                      <Badge variant={item.status === 'ACTIVE' ? 'green' : 'red'}>
                        {item.status === 'ACTIVE' ? 'Active' : 'Suspended'}
                      </Badge>
                    </td>
                    <td className="p-4 text-charcoal-450 text-xs">
                      {formatRelativeTime(item.createdAt)}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {item.status === 'ACTIVE' ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="!py-1 !px-2.5 !text-xs !text-emergency-600 hover:!bg-emergency-50 border-emergency-200"
                            leftIcon={<UserX className="w-3.5 h-3.5" />}
                            onClick={() => handleToggleStatus(item._id, item.status)}
                          >
                            Suspend
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            className="!py-1 !px-2.5 !text-xs !text-success-700 hover:!bg-success-50 border-success-200"
                            leftIcon={<UserCheck className="w-3.5 h-3.5" />}
                            onClick={() => handleToggleStatus(item._id, item.status)}
                          >
                            Activate
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="p-4 bg-surface-50 border-t border-surface-200 flex items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1 || isLoading}
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              leftIcon={<ArrowLeft className="w-4 h-4" />}
            >
              Previous
            </Button>
            <div className="text-xs text-charcoal-500 font-semibold">
              Page {page} of {totalPages}
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={page === totalPages || isLoading}
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Next
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
};

export default UserManagementPage;
