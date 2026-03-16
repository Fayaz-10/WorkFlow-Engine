'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Zap, Workflow, Play, BarChart3, LogOut, User, ArrowLeft, Clock, CheckCircle, XCircle, AlertCircle, Filter } from 'lucide-react';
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
      // Fetch executions for filter dropdown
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

      // Fetch audit logs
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
        return <AlertCircle className="w-4 h-4 text-yellow-500" />;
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
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc' }}>
      {/* Header */}
      <header style={{ backgroundColor: 'white', borderBottom: '1px solid #e2e8f0', padding: '16px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button onClick={() => router.push('/dashboard')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '8px' }}>
              <ArrowLeft style={{ width: '20px', height: '20px', color: '#64748b' }} />
            </button>
            <div style={{ width: '40px', height: '40px', backgroundColor: '#4f46e5', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Zap style={{ width: '24px', height: '24px', color: 'white' }} />
            </div>
            <span style={{ fontSize: '20px', fontWeight: 'bold', color: '#0f172a' }}>FlowForge</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <Link href="/login" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', textDecoration: 'none' }}>
              <LogOut style={{ width: '20px', height: '20px' }} />
              <span>Logout</span>
            </Link>
          </div>
        </div>
      </header>

      <div style={{ display: 'flex' }}>
        {/* Sidebar */}
        <aside style={{ width: '256px', backgroundColor: 'white', borderRight: '1px solid #e2e8f0', minHeight: '100vh', padding: '16px' }}>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <Link href="/dashboard" style={{
              display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px',
              color: '#64748b', borderRadius: '8px', fontWeight: 500, border: 'none', cursor: 'pointer', textDecoration: 'none', backgroundColor: 'transparent'
            }}>
              <Workflow style={{ width: '20px', height: '20px' }} />
              <span>Workflows</span>
            </Link>
            <Link href="/dashboard?tab=executions" style={{
              display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px',
              color: '#64748b', borderRadius: '8px', fontWeight: 500, border: 'none', cursor: 'pointer', textDecoration: 'none', backgroundColor: 'transparent'
            }}>
              <Play style={{ width: '20px', height: '20px' }} />
              <span>Executions</span>
            </Link>
            <Link href="/audit" style={{
              display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px',
              backgroundColor: '#eef2ff', color: '#4f46e5', borderRadius: '8px', fontWeight: 500, border: 'none', cursor: 'pointer', textDecoration: 'none'
            }}>
              <BarChart3 style={{ width: '20px', height: '20px' }} />
              <span>Audit Logs</span>
            </Link>
          </nav>
        </aside>

        {/* Main Content */}
        <main style={{ flex: 1, padding: '32px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#0f172a' }}>Audit Logs</h1>
          </div>

          {/* Filters */}
          <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
            <div style={{ flex: 1, maxWidth: '400px' }}>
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
              style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '14px' }}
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
            <div style={{ backgroundColor: '#fee2e2', color: '#991b1b', padding: '12px 16px', borderRadius: '8px', marginBottom: '24px' }}>
              {error}
            </div>
          )}

          {/* Loading */}
          {loading ? (
            <div style={{ textAlign: 'center', padding: '48px' }}>
              <div style={{ width: '40px', height: '40px', border: '3px solid #e2e8f0', borderTopColor: '#4f46e5', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto' }}></div>
              <p style={{ color: '#64748b', marginTop: '16px' }}>Loading audit logs...</p>
            </div>
          ) : filteredLogs.length === 0 ? (
            <EmptyState
              icon="search"
              title="No audit logs found"
              description={searchTerm || statusFilter !== 'all' ? "Try adjusting your filters" : "Run some workflows to see audit logs"}
            />
          ) : (
            <div style={{ backgroundColor: 'white', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
                    <th style={{ textAlign: 'left', padding: '12px 16px', color: '#64748b', fontWeight: 500, fontSize: '13px' }}>Timestamp</th>
                    <th style={{ textAlign: 'left', padding: '12px 16px', color: '#64748b', fontWeight: 500, fontSize: '13px' }}>Event</th>
                    <th style={{ textAlign: 'left', padding: '12px 16px', color: '#64748b', fontWeight: 500, fontSize: '13px' }}>Step</th>
                    <th style={{ textAlign: 'left', padding: '12px 16px', color: '#64748b', fontWeight: 500, fontSize: '13px' }}>Message</th>
                    <th style={{ textAlign: 'left', padding: '12px 16px', color: '#64748b', fontWeight: 500, fontSize: '13px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((log) => (
                    <tr key={log.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '12px 16px', fontSize: '13px', color: '#64748b' }}>
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ fontSize: '13px', fontWeight: 500, color: '#0f172a' }}>
                          {getEventTypeLabel(log.eventType)}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: '13px', color: '#64748b' }}>
                        {log.stepName || '-'}
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: '13px', color: '#334155', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {log.message}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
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
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
