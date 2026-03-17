'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Zap, Workflow, Play, BarChart3, LogOut, User, ArrowLeft, Clock, CheckCircle, XCircle, AlertCircle, Filter, Search } from 'lucide-react';
import api from '@/lib/axios';
import { Badge } from '@/components/ui/badge';
import { SearchInput } from '@/components/ui/search-input';
import { EmptyState } from '@/components/ui/empty-state';

interface AuditLog {
  id: string;
  executionId: string;
  stepId: string | null;
  stepName: string | null;
  eventType: string;
  message: string;
  metadata: Record<string, unknown>;
  status: string;
  createdAt: string;
}

interface ExecutionSummary {
  id: string;
  workflowName: string;
  workflowVersion: number;
  status: string;
  startedAt: string;
  endedAt: string | null;
}

export default function AuditLogPage() {
  const router = useRouter();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [executions, setExecutions] = useState<ExecutionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const execResponse = await api.get('/executions?limit=100');
      const execData = execResponse.data?.data?.executions || [];
      setExecutions(execData.map((e: any) => ({
        id: e.id,
        workflowName: e.workflow?.name || 'Unknown',
        workflowVersion: e.workflowVersion,
        status: e.status,
        startedAt: e.startedAt,
        endedAt: e.endedAt,
      })));

      const response = await api.get('/audit?limit=100');
      const logData = response.data?.data?.logs || [];
      setLogs(logData);
    } catch (err: any) {
      console.error('Failed to fetch audit logs:', err);
      setError(err.response?.data?.message || 'Failed to fetch audit logs');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'warning':
        return <AlertCircle className="w-4 h-4 text-amber-500" />;
      default:
        return <Clock className="w-4 h-4 text-blue-500" />;
    }
  };

  const getEventTypeLabel = (eventType: string) => {
    const labels: Record<string, string> = {
      execution_started: 'Execution Started',
      step_started: 'Step Started',
      step_completed: 'Step Completed',
      step_failed: 'Step Failed',
      rule_evaluated: 'Rule Evaluated',
      rule_selected: 'Rule Selected',
      approval_waiting: 'Approval Waiting',
      approval_approved: 'Approved',
      approval_rejected: 'Rejected',
      notification_sent: 'Notification Sent',
      execution_completed: 'Completed',
      execution_failed: 'Failed',
      execution_canceled: 'Canceled',
      retry_started: 'Retry Started',
    };
    return labels[eventType] || eventType;
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch = searchTerm === '' || 
      log.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.stepName?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || log.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'success': return 'success';
      case 'error': return 'error';
      case 'warning': return 'warning';
      case 'info': return 'info';
      default: return 'default';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200/50">
        <div className="px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push('/dashboard')} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
              <ArrowLeft className="w-5 h-5 text-slate-500" />
            </button>
            <div className="w-9 h-9 bg-gradient-to-br from-slate-900 to-slate-800 rounded-xl flex items-center justify-center shadow-lg shadow-slate-900/20">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-900">FlowForge</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="flex items-center gap-2 px-3 py-1.5 text-sm text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-all">
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </Link>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="w-60 bg-white border-r border-slate-200/50 min-h-[calc(100vh-65px)] p-4">
          <nav className="space-y-1.5">
            <Link href="/dashboard" className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-all">
              <Workflow className="w-5 h-5" />
              <span>Workflows</span>
            </Link>
            <Link href="/dashboard?tab=executions" className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-all">
              <Play className="w-5 h-5" />
              <span>Executions</span>
            </Link>
            <Link href="/audit" className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium bg-slate-900 text-white shadow-lg shadow-slate-900/20">
              <BarChart3 className="w-5 h-5" />
              <span>Audit Logs</span>
            </Link>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-8">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Audit Logs</h1>
              <p className="text-slate-500 mt-1">Track and monitor all workflow execution events</p>
            </div>
          </div>

          {/* Filters */}
          <div className="flex gap-4 mb-6">
            <div className="flex-1 max-w-md">
              <SearchInput
                placeholder="Search logs by message or step name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onClear={() => setSearchTerm('')}
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-modern w-auto"
            >
              <option value="all">All Status</option>
              <option value="info">Info</option>
              <option value="success">Success</option>
              <option value="warning">Warning</option>
              <option value="error">Error</option>
            </select>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3.5 rounded-xl mb-6 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              {error}
            </div>
          )}

          {/* Loading */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="spinner spinner-lg text-primary mb-4"></div>
              <p className="text-slate-500 font-medium">Loading audit logs...</p>
            </div>
          ) : filteredLogs.length === 0 ? (
            <EmptyState
              icon="search"
              title="No audit logs found"
              description={searchTerm || statusFilter !== 'all' ? "Try adjusting your filters" : "Run some workflows to see audit logs"}
            />
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <table className="table-modern">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Event</th>
                    <th>Step</th>
                    <th>Message</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="text-sm text-slate-500 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td>
                        <span className="text-sm font-medium text-slate-900">
                          {getEventTypeLabel(log.eventType)}
                        </span>
                      </td>
                      <td className="text-sm text-slate-500">
                        {log.stepName || '-'}
                      </td>
                      <td className="text-sm text-slate-600 max-w-xs truncate">
                        {log.message}
                      </td>
                      <td>
                        <Badge variant={getStatusBadgeVariant(log.status)}>
                          {log.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
