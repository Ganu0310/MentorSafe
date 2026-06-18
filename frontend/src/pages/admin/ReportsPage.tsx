import React, { useState, useEffect, useCallback } from 'react';
import { BarChart3, Calendar, Download, RefreshCw, AlertTriangle, Users, ShieldAlert, Clock, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { adminService } from '@/services/admin.service';

interface ReportData {
  period: { from: string; to: string };
  totalAlerts: number;
  cancelledAlerts: number;
  respondedAlerts: number;
  averageAcceptanceMs: number | null;
  averageClosureMs: number | null;
  cancellationRate: number;
  responseRate: number;
  statusDistribution: { _id: string; count: number }[];
  responderVerificationDistribution: { _id: string; count: number }[];
}

// Status mapping colors for custom visuals
const statusColors: Record<string, string> = {
  ACTIVE: 'bg-emergency-500',
  RESPONDER_ASSIGNED: 'bg-indigo-500',
  ON_THE_WAY: 'bg-amber-500',
  REACHED: 'bg-teal-500',
  ESCALATED: 'bg-rose-600',
  CLOSED: 'bg-green-500',
  CANCELLED: 'bg-charcoal-400',
  FALSE_ALARM: 'bg-purple-500',
};

const statusLabel: Record<string, string> = {
  ACTIVE: 'Active SOS',
  RESPONDER_ASSIGNED: 'Assigned',
  ON_THE_WAY: 'On the Way',
  REACHED: 'Reached Victim',
  ESCALATED: 'Escalated',
  CLOSED: 'Closed (Resolved)',
  CANCELLED: 'Cancelled',
  FALSE_ALARM: 'False Alarm',
};

const responderStatusColors: Record<string, string> = {
  VERIFIED: 'bg-green-500',
  PENDING: 'bg-amber-500',
  REJECTED: 'bg-emergency-500',
  SUSPENDED: 'bg-charcoal-500',
};

const ReportsPage: React.FC = () => {
  const { addToast } = useToast();
  const [report, setReport] = useState<ReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Date Filters
  const [fromDate, setFromDate] = useState<string>(
    new Date(Date.now() - 30 * 86_400_000).toISOString().split('T')[0]
  );
  const [toDate, setToDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );

  const fetchReport = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await adminService.getReports({
        from: new Date(fromDate).toISOString(),
        to: new Date(toDate).toISOString(),
      });
      // response is ApiResponse<unknown> where response.data is the report object
      setReport((response as any).data || null);
    } catch (error) {
      console.error('[ReportsPage] Error fetching reports:', error);
      addToast({
        type: 'error',
        title: 'Error Loading Report',
        description: 'Failed to generate metrics overview. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [fromDate, toDate, addToast]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleExportCSV = () => {
    if (!report) return;

    try {
      const headers = ['Metric', 'Value'];
      const rows = [
        ['Total SOS Alerts', report.totalAlerts],
        ['Responded SOS Alerts', report.respondedAlerts],
        ['Cancelled SOS Alerts', report.cancelledAlerts],
        ['Response Rate', `${(report.responseRate * 100).toFixed(1)}%`],
        ['Cancellation Rate', `${(report.cancellationRate * 100).toFixed(1)}%`],
        [
          'Average Acceptance Time (min)',
          report.averageAcceptanceMs
            ? (report.averageAcceptanceMs / 60_000).toFixed(2)
            : 'N/A',
        ],
        [
          'Average Closure Time (min)',
          report.averageClosureMs
            ? (report.averageClosureMs / 60_000).toFixed(2)
            : 'N/A',
        ],
      ];

      // Add status distribution
      rows.push([]);
      rows.push(['SOS Status Distribution', 'Count']);
      report.statusDistribution.forEach((item) => {
        rows.push([item._id || 'UNKNOWN', item.count]);
      });

      // Add responder distribution
      rows.push([]);
      rows.push(['Responder Verification Distribution', 'Count']);
      report.responderVerificationDistribution.forEach((item) => {
        rows.push([item._id || 'UNKNOWN', item.count]);
      });

      const csvContent =
        'data:text/csv;charset=utf-8,' +
        [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute(
        'download',
        `mentorsafe_report_${fromDate}_to_${toDate}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      addToast({
        type: 'success',
        title: 'Export Successful',
        description: 'CSV report downloaded successfully.',
      });
    } catch (err) {
      console.error('[ReportsPage] Export error:', err);
      addToast({
        type: 'error',
        title: 'Export Failed',
        description: 'Could not export reports data.',
      });
    }
  };

  const formatMinutes = (ms: number | null): string => {
    if (ms === null || isNaN(ms)) return 'N/A';
    const minutes = Math.floor(ms / 60_000);
    const seconds = Math.floor((ms % 60_000) / 1000);
    return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
  };

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-charcoal-900 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-navy-900" /> Platform Reports & Analytics
          </h1>
          <p className="text-charcoal-500 mt-1">
            Analyze SOS response times, coordinator verification queues, and platform health aggregates
          </p>
        </div>
        {report && (
          <Button
            onClick={handleExportCSV}
            leftIcon={<Download className="w-4 h-4" />}
            variant="secondary"
          >
            Export CSV
          </Button>
        )}
      </div>

      {/* Date Picker Controls */}
      <Card className="p-4 flex flex-col sm:flex-row gap-4 items-center justify-between bg-surface-50/50">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-charcoal-400" />
            <span className="text-xs font-semibold text-charcoal-600 uppercase">Period:</span>
          </div>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="px-3.5 py-1.5 bg-white border border-surface-200 rounded-xl text-xs font-medium text-charcoal-700 focus:outline-none focus:ring-1 focus:ring-navy-500"
          />
          <span className="text-xs text-charcoal-400">to</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="px-3.5 py-1.5 bg-white border border-surface-200 rounded-xl text-xs font-medium text-charcoal-700 focus:outline-none focus:ring-1 focus:ring-navy-500"
          />
        </div>
        <div className="flex gap-2 w-full sm:w-auto justify-end">
          <Button
            onClick={fetchReport}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            variant="secondary"
            size="sm"
            disabled={isLoading}
          >
            Refresh
          </Button>
        </div>
      </Card>

      {isLoading ? (
        <div className="flex justify-center py-32">
          <div className="flex flex-col items-center gap-4">
            <LoaderComponent />
            <p className="text-sm text-charcoal-400 animate-pulse">Analyzing dashboard metrics...</p>
          </div>
        </div>
      ) : !report ? (
        <Card className="p-16 text-center text-charcoal-400">
          <AlertTriangle className="w-10 h-10 mx-auto mb-3 text-charcoal-300" />
          <p className="font-semibold text-charcoal-700">No report generated</p>
          <p className="text-xs text-charcoal-400 mt-1">Please select an active date range.</p>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Metrics summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-5 flex items-center gap-4 relative overflow-hidden">
              <div className="w-12 h-12 rounded-2xl bg-navy-50 border border-navy-100 flex items-center justify-center text-navy-600">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <p className="text-2xs font-semibold text-charcoal-400 uppercase tracking-wider">Total Alerts</p>
                <p className="text-2xl font-bold text-charcoal-900 mt-1">{report.totalAlerts}</p>
              </div>
              <div className="absolute right-0 bottom-0 translate-x-1/4 translate-y-1/4 w-24 h-24 bg-navy-50/20 rounded-full -z-10" />
            </Card>

            <Card className="p-5 flex items-center gap-4 relative overflow-hidden">
              <div className="w-12 h-12 rounded-2xl bg-green-50 border border-green-100 flex items-center justify-center text-green-600">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-2xs font-semibold text-charcoal-400 uppercase tracking-wider">Acceptance Rate</p>
                <p className="text-2xl font-bold text-charcoal-900 mt-1">
                  {(report.responseRate * 100).toFixed(1)}%
                </p>
              </div>
              <div className="absolute right-0 bottom-0 translate-x-1/4 translate-y-1/4 w-24 h-24 bg-green-50/20 rounded-full -z-10" />
            </Card>

            <Card className="p-5 flex items-center gap-4 relative overflow-hidden">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <p className="text-2xs font-semibold text-charcoal-400 uppercase tracking-wider">Avg Response Speed</p>
                <p className="text-lg font-bold text-charcoal-900 mt-1 truncate">
                  {formatMinutes(report.averageAcceptanceMs)}
                </p>
              </div>
              <div className="absolute right-0 bottom-0 translate-x-1/4 translate-y-1/4 w-24 h-24 bg-amber-50/20 rounded-full -z-10" />
            </Card>

            <Card className="p-5 flex items-center gap-4 relative overflow-hidden">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <p className="text-2xs font-semibold text-charcoal-400 uppercase tracking-wider">Avg Closure Speed</p>
                <p className="text-lg font-bold text-charcoal-900 mt-1 truncate">
                  {formatMinutes(report.averageClosureMs)}
                </p>
              </div>
              <div className="absolute right-0 bottom-0 translate-x-1/4 translate-y-1/4 w-24 h-24 bg-indigo-50/20 rounded-full -z-10" />
            </Card>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Status Distribution Horizontal Chart */}
            <Card className="p-6">
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-charcoal-800 uppercase tracking-wider">
                  SOS Incident Status Distribution
                </h3>
                <p className="text-xs text-charcoal-400 mt-0.5">
                  Breakdown of alerts generated in the current period by final or current status
                </p>
              </div>

              {report.statusDistribution.length === 0 ? (
                <div className="py-20 text-center text-charcoal-400 text-xs">
                  No alerts recorded in this period.
                </div>
              ) : (
                <div className="space-y-4">
                  {report.statusDistribution.map((item) => {
                    const percentage = report.totalAlerts
                      ? (item.count / report.totalAlerts) * 100
                      : 0;
                    const color = statusColors[item._id] || 'bg-charcoal-300';
                    const label = statusLabel[item._id] || item._id || 'Unknown';
                    return (
                      <div key={item._id} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-charcoal-700">{label}</span>
                          <span className="text-charcoal-500">
                            {item.count} ({percentage.toFixed(0)}%)
                          </span>
                        </div>
                        <div className="h-3 w-full bg-surface-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-555 ${color}`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* Responder Verification Distribution Chart */}
            <Card className="p-6">
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-charcoal-800 uppercase tracking-wider">
                  Responder Database Overview
                </h3>
                <p className="text-xs text-charcoal-400 mt-0.5">
                  Distribution of registered volunteer profiles in verification cycles
                </p>
              </div>

              {report.responderVerificationDistribution.length === 0 ? (
                <div className="py-20 text-center text-charcoal-400 text-xs">
                  No responders registered.
                </div>
              ) : (
                <div className="space-y-4">
                  {(() => {
                    const totalResponders = report.responderVerificationDistribution.reduce(
                      (acc, curr) => acc + curr.count,
                      0
                    );
                    return report.responderVerificationDistribution.map((item) => {
                      const percentage = totalResponders
                        ? (item.count / totalResponders) * 100
                        : 0;
                      const color =
                        responderStatusColors[item._id] || 'bg-charcoal-300';
                      return (
                        <div key={item._id} className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold">
                            <span className="text-charcoal-700 capitalize">
                              {item._id?.toLowerCase() || 'Unknown'}
                            </span>
                            <span className="text-charcoal-500">
                              {item.count} ({percentage.toFixed(0)}%)
                            </span>
                          </div>
                          <div className="h-3 w-full bg-surface-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-555 ${color}`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};

const LoaderComponent = () => (
  <div className="w-8 h-8 border-3 border-navy-200 border-t-navy-600 rounded-full animate-spin" />
);

export default ReportsPage;
