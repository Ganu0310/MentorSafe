import React, { useState, useEffect, useCallback } from 'react';
import { FileText, Search, ShieldAlert, CheckCircle2, XCircle, ArrowLeft, ArrowRight, Activity } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import { adminService } from '@/services/admin.service';
import type { AuditLog } from '@/types';
import { formatRelativeTime } from '@/utils/formatters';

const AuditLogsPage: React.FC = () => {
  const { addToast } = useToast();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const limit = 15;

  const fetchLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await adminService.getAuditLogs({ page, limit });
      setLogs(response.items || []);
      setTotalPages(response.pages || response.totalPages || 1);
      setTotalCount(response.total || 0);
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Fetch Failed',
        description: err.response?.data?.message || err.message || 'Could not load audit logs.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [page, addToast]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // Local filter for search query
  const filteredLogs = searchQuery.trim()
    ? logs.filter((log) => {
        const query = searchQuery.toLowerCase();
        return (
          log.action?.toLowerCase().includes(query) ||
          log.target?.toLowerCase().includes(query) ||
          log.actorId?.toLowerCase().includes(query) ||
          log.result?.toLowerCase().includes(query) ||
          log.ipAddress?.toLowerCase().includes(query)
        );
      })
    : logs;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-charcoal-900 flex items-center gap-2">
            <FileText className="w-6 h-6 text-navy-600" /> Audit Logs
          </h1>
          <p className="text-charcoal-500 mt-1">Platform-wide safety and management audit trails</p>
        </div>
        <Badge variant="gray">
          {totalCount} Logs Total
        </Badge>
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
            Showing {filteredLogs.length} logs
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-200 bg-surface-50/50">
                <th className="text-left p-4 text-xs font-bold text-charcoal-500 uppercase tracking-wider">Timestamp</th>
                <th className="text-left p-4 text-xs font-bold text-charcoal-500 uppercase tracking-wider">Actor ID / Role</th>
                <th className="text-left p-4 text-xs font-bold text-charcoal-500 uppercase tracking-wider">Action</th>
                <th className="text-left p-4 text-xs font-bold text-charcoal-500 uppercase tracking-wider">Target</th>
                <th className="text-left p-4 text-xs font-bold text-charcoal-500 uppercase tracking-wider">Result</th>
                <th className="text-left p-4 text-xs font-bold text-charcoal-500 uppercase tracking-wider">IP Address</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-charcoal-400">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-navy-600 mx-auto"></div>
                    <p className="text-sm mt-3">Loading logs list...</p>
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-charcoal-400">
                    <FileText className="w-8 h-8 mx-auto mb-2 text-charcoal-350" />
                    <p className="text-sm font-semibold">No logs recorded</p>
                    <p className="text-xs text-charcoal-400 mt-0.5">Logs appear as platform activities occur.</p>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((item) => {
                  const hasSucceeded = item.result === 'SUCCESS';
                  return (
                    <tr key={item._id} className="border-b border-surface-150 hover:bg-surface-50/30 transition-colors text-sm">
                      <td className="p-4 text-charcoal-450 whitespace-nowrap text-xs">
                        {new Date(item.timestamp || (item as any).createdAt).toLocaleString()}
                        <span className="block text-[10px] text-charcoal-400 mt-0.5">
                          {formatRelativeTime(item.timestamp || (item as any).createdAt)}
                        </span>
                      </td>
                      <td className="p-4 font-mono text-xs text-charcoal-600">
                        <span className="font-semibold block text-charcoal-700">{item.actorId || 'SYSTEM'}</span>
                        <span className="text-[10px] text-charcoal-450 font-sans uppercase font-bold tracking-wide">
                          {(item as any).actorRole || 'System'}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5 font-semibold text-charcoal-800 text-xs tracking-wide uppercase">
                          <Activity className="w-3.5 h-3.5 text-navy-500" />
                          {item.action?.replace(/_/g, ' ')}
                        </div>
                      </td>
                      <td className="p-4 text-charcoal-600 text-xs">
                        <span className="font-semibold">{item.target || '—'}</span>
                        {(item as any).targetId && (
                          <span className="block font-mono text-[10px] text-charcoal-400 mt-0.5">{(item as any).targetId}</span>
                        )}
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${
                          hasSucceeded ? 'bg-success-100 text-success-850' : 'bg-emergency-100 text-emergency-850'
                        }`}>
                          {hasSucceeded ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-success-700" /> Success
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5 text-emergency-700" /> Failure
                            </>
                          )}
                        </span>
                      </td>
                      <td className="p-4 text-charcoal-500 font-mono text-xs">
                        {item.ipAddress || '—'}
                      </td>
                    </tr>
                  );
                })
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

export default AuditLogsPage;
