'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Play, 
  Pause, 
  RotateCcw, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertCircle,
  Zap,
  Workflow,
  User,
  Calendar,
  Activity,
  FileText,
  ChevronRight,
  Check,
  Shield,
  Bell
} from 'lucide-react';
import executionService from '@/services/execution.service';
import { Execution, ExecutionLog, ExecutionStep } from '@/types/execution.types';
import useApiError from '@/hooks/use-api-error';
import { useToast } from '@/providers/toast-provider';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Badge } from '@/components/ui/badge';

const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
  pending: { label: 'Pending', color: '#3b82f6', bg: '#dbeafe' },
  in_progress: { label: 'In Progress', color: '#f59e0b', bg: '#fef3c7' },
  waiting_approval: { label: 'Waiting Approval', color: '#8b5cf6', bg: '#ede9fe' },
  completed: { label: 'Completed', color: '#22c55e', bg: '#dcfce7' },
  failed: { label: 'Failed', color: '#ef4444', bg: '#fee2e2' },
  canceled: { label: 'Canceled', color: '#64748b', bg: '#f1f5f9' },
};

const eventTypeLabels: Record<string, string> = {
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
  execution_completed: 'Execution Completed',
  execution_failed: 'Execution Failed',
  execution_canceled: 'Execution Canceled',
  retry_started: 'Retry Started',
};

export default function ExecutionDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const executionId = params.id as string;
  const { handleError } = useApiError();
  const { success, error: showError } = useToast();

  const [execution, setExecution] = useState<Execution | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'steps' | 'logs' | 'input' | 'output'>('details');
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showRejectConfirm, setShowRejectConfirm] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState<string>('user');

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    console.log('[Approval RoleCheck] userStr from localStorage:', userStr);
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        console.log('[Approval RoleCheck] parsed user:', user);
        console.log('[Approval RoleCheck] current role:', user.role);
        setCurrentUserRole(user.role || 'user');
      } catch {
        console.log('[Approval RoleCheck] error parsing user');
        setCurrentUserRole('user');
      }
    } else {
      console.log('[Approval RoleCheck] no user in localStorage');
    }
  }, []);

  useEffect(() => {
    fetchExecution();
  }, [executionId]);

  const fetchExecution = async () => {
    try {
      setLoading(true);
      const data = await executionService.getById(executionId);
      setExecution(data);
    } catch (err) {
      handleError(err, 'Failed to load execution details');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    setShowCancelConfirm(false);
    console.log("[Execution Action] cancel clicked:", executionId);
    
    try {
      setActionLoading(true);
      console.log("[Execution Action] calling cancel endpoint...");
      const response = await executionService.cancel(executionId);
      console.log("[Execution Action] response:", response);
      success('Execution cancelled successfully');
      fetchExecution();
    } catch (err: any) {
      console.error("[Execution Action] error:", err);
      handleError(err, 'Failed to cancel execution');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRetry = async () => {
    console.log("[Execution Action] retry clicked:", executionId);
    
    try {
      setActionLoading(true);
      console.log("[Execution Action] calling retry endpoint...");
      const response = await executionService.retry(executionId);
      console.log("[Execution Action] response:", response);
      success('Execution retry started');
      router.push('/dashboard');
    } catch (err: any) {
      console.error("[Execution Action] error:", err);
      handleError(err, 'Failed to retry execution');
    } finally {
      setActionLoading(false);
    }
  };

  const handleApprove = async () => {
    console.log("[Execution Action] approve clicked:", executionId);
    
    try {
      setActionLoading(true);
      console.log("[Execution Action] calling approve endpoint...");
      const response = await executionService.approve(executionId);
      console.log("[Execution Action] response:", response);
      success('Execution approved');
      fetchExecution();
    } catch (err: any) {
      console.error("[Execution Action] error:", err);
      handleError(err, 'Failed to approve execution');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    setShowRejectConfirm(false);
    console.log("[Execution Action] reject clicked:", executionId);
    
    try {
      setActionLoading(true);
      console.log("[Execution Action] calling reject endpoint...");
      const response = await executionService.reject(executionId);
      console.log("[Execution Action] response:", response);
      success('Execution rejected');
      fetchExecution();
    } catch (err: any) {
      console.error("[Execution Action] error:", err);
      handleError(err, 'Failed to reject execution');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-5 h-5" style={{ color: '#22c55e' }} />;
      case 'failed': return <XCircle className="w-5 h-5" style={{ color: '#ef4444' }} />;
      case 'in_progress': return <Play className="w-5 h-5" style={{ color: '#f59e0b' }} />;
      case 'pending': return <Clock className="w-5 h-5" style={{ color: '#3b82f6' }} />;
      case 'canceled': return <Pause className="w-5 h-5" style={{ color: '#64748b' }} />;
      default: return <AlertCircle className="w-5 h-5" style={{ color: '#64748b' }} />;
    }
  };

  const formatDuration = (startedAt: string, endedAt: string | null) => {
    if (!endedAt) return 'In progress...';
    const seconds = (new Date(endedAt).getTime() - new Date(startedAt).getTime()) / 1000;
    if (seconds < 60) return `${seconds.toFixed(1)}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${Math.floor(seconds % 60)}s`;
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
  };

  const getLogIcon = (status: string) => {
    switch (status) {
      case 'success': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'warning': return <AlertCircle className="w-4 h-4 text-amber-500" />;
      default: return <Activity className="w-4 h-4 text-blue-500" />;
    }
  };

  const getStepStatusConfig = (status: string): { label: string; color: string; bg: string } => {
    switch (status) {
      case 'completed':
        return { label: 'Completed', color: '#166534', bg: '#dcfce7' };
      case 'running':
        return { label: 'Running', color: '#92400e', bg: '#fef3c7' };
      case 'failed':
        return { label: 'Failed', color: '#991b1b', bg: '#fee2e2' };
      case 'skipped':
        return { label: 'Skipped', color: '#475569', bg: '#f1f5f9' };
      default:
        return { label: 'Pending', color: '#1e40af', bg: '#dbeafe' };
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="spinner spinner-lg text-primary mb-4"></div>
          <p className="text-slate-500 font-medium">Loading execution details...</p>
        </div>
      </div>
    );
  }

  if (!execution) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <XCircle className="w-8 h-8 text-red-500" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 mb-2">Execution Not Found</h1>
          <p className="text-slate-500 mb-4">The execution you're looking for doesn't exist.</p>
          <Link href="/dashboard" className="text-primary hover:underline font-medium">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const status = statusConfig[execution.status] || statusConfig.pending;

  return (
    <div className="min-h-screen bg-slate-50/50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200/50">
        <div className="px-6 py-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link 
                href="/dashboard" 
                className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                Back
              </Link>
              <div className="h-6 w-px bg-slate-200"></div>
              <div className="flex items-center gap-3">
                {getStatusIcon(execution.status)}
                <div>
                  <h1 className="text-xl font-bold text-slate-900">
                    Execution #{execution.id.slice(0, 8)}
                  </h1>
                  <p className="text-sm text-slate-500">
                    {execution.workflow?.name || 'Unknown Workflow'}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <span 
                className="px-3 py-1.5 rounded-full text-sm font-semibold"
                style={{ backgroundColor: status.bg, color: status.color }}
              >
                {status.label}
              </span>
              
              {execution.status === 'pending' || execution.status === 'in_progress' ? (
                <button
                  onClick={() => setShowCancelConfirm(true)}
                  disabled={actionLoading}
                  className="btn-secondary"
                >
                  <Pause className="w-4 h-4 mr-2" />
                  Cancel
                </button>
              ) : null}
              
              {execution.status === 'failed' && (
                <button
                  onClick={handleRetry}
                  disabled={actionLoading}
                  className="btn-primary"
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Retry
                </button>
              )}
              
              {execution.status === 'waiting_approval' && currentUserRole === 'admin' && (
                <>
                  <button
                    onClick={handleApprove}
                    disabled={actionLoading}
                    className="btn-primary bg-green-600 hover:bg-green-700"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Approve
                  </button>
                  <button
                    onClick={() => setShowRejectConfirm(true)}
                    disabled={actionLoading}
                    className="btn-danger"
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject
                  </button>
                </>
              )}
              {execution.status === 'waiting_approval' && currentUserRole !== 'admin' && (
                <div className="text-sm text-slate-400 italic">
                  Only admins can approve or reject.
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="bg-white border-b border-slate-200/50">
        <div className="px-6">
          <nav className="flex gap-1">
            {[
              { id: 'details', label: 'Details', icon: FileText },
              { id: 'steps', label: 'Steps', icon: Activity },
              { id: 'logs', label: 'Logs', icon: Activity },
              { id: 'input', label: 'Input', icon: FileText },
              { id: 'output', label: 'Output', icon: FileText },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`flex items-center gap-2 px-4 py-3.5 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-primary text-primary'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="p-8">
        {activeTab === 'details' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Info */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900 mb-6">Execution Information</h2>
                <dl className="grid grid-cols-2 gap-6">
                  <div>
                    <dt className="text-sm font-medium text-slate-500 mb-1">Workflow</dt>
                    <dd className="text-sm text-slate-900 flex items-center gap-2">
                      <Workflow className="w-4 h-4 text-slate-400" />
                      {execution.workflow?.name || 'Unknown'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-slate-500 mb-1">Version</dt>
                    <dd className="text-sm text-slate-900">v{execution.workflowVersion || 1}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-slate-500 mb-1">Started</dt>
                    <dd className="text-sm text-slate-900 flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      {new Date(execution.startedAt).toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-slate-500 mb-1">Duration</dt>
                    <dd className="text-sm text-slate-900 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-slate-400" />
                      {formatDuration(execution.startedAt, execution.endedAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-slate-500 mb-1">Retries</dt>
                    <dd className="text-sm text-slate-900">{execution.retries || 0}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-slate-500 mb-1">Triggered By</dt>
                    <dd className="text-sm text-slate-900 flex items-center gap-2">
                      <User className="w-4 h-4 text-slate-400" />
                      {execution.triggerer?.name || 'System'}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Sidebar Stats */}
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900 mb-6">Statistics</h2>
                <div className="space-y-4">
                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <span className="text-sm text-slate-500">Status</span>
                    <span 
                      className="px-2.5 py-1 rounded-full text-xs font-semibold"
                      style={{ backgroundColor: status.bg, color: status.color }}
                    >
                      {status.label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <span className="text-sm text-slate-500">Duration</span>
                    <span className="text-sm font-semibold text-slate-900">
                      {formatDuration(execution.startedAt, execution.endedAt)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <span className="text-sm text-slate-500">Steps</span>
                    <span className="text-sm font-semibold text-slate-900">
                      {execution.steps?.length || 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm text-slate-500">Logs</span>
                    <span className="text-sm font-semibold text-slate-900">
                      {execution.logs?.length || 0}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'steps' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Execution Steps</h2>
              <p className="text-sm text-slate-500 mt-1">Step-by-step execution progress</p>
            </div>
            <div className="divide-y divide-slate-100">
              {execution.steps && execution.steps.length > 0 ? (
                execution.steps.map((step: ExecutionStep, index: number) => {
                  const stepStatusConfig = getStepStatusConfig(step.status);
                  const duration = step.completedAt && step.startedAt 
                    ? ((new Date(step.completedAt).getTime() - new Date(step.startedAt).getTime()) / 1000).toFixed(2) + 's'
                    : step.status === 'running' 
                      ? 'In progress...'
                      : '-';

                  return (
                    <div key={step.id} className="p-6">
                      <div className="flex items-start gap-4">
                        {/* Step Number Circle */}
                        <div 
                          className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm"
                          style={{ 
                            backgroundColor: stepStatusConfig.bg,
                            color: stepStatusConfig.color,
                            border: `2px solid ${stepStatusConfig.color}`
                          }}
                        >
                          {step.status === 'completed' ? (
                            <CheckCircle className="w-5 h-5" />
                          ) : step.status === 'failed' ? (
                            <XCircle className="w-5 h-5" />
                          ) : step.status === 'running' ? (
                            <Play className="w-4 h-4 animate-pulse" />
                          ) : (
                            index + 1
                          )}
                        </div>
                        
                        {/* Step Details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <h3 className="text-base font-semibold text-slate-900">{step.stepName}</h3>
                              <span 
                                className="badge-modern capitalize"
                                style={{ backgroundColor: stepStatusConfig.bg, color: stepStatusConfig.color }}
                              >
                                {step.stepType}
                              </span>
                              <span 
                                className="badge-modern"
                                style={{ backgroundColor: stepStatusConfig.bg, color: stepStatusConfig.color }}
                              >
                                {stepStatusConfig.label}
                              </span>
                            </div>
                            <span className="text-sm font-medium text-slate-500">{duration}</span>
                          </div>
                          
                          {/* Timing Info */}
                          <div className="flex items-center gap-4 text-sm text-slate-500 mb-2">
                            <span>Order: {step.stepOrder}</span>
                            {step.startedAt && (
                              <span>Started: {new Date(step.startedAt).toLocaleString()}</span>
                            )}
                            {step.completedAt && (
                              <span>Completed: {new Date(step.completedAt).toLocaleString()}</span>
                            )}
                          </div>
                          
                          {/* Error Message */}
                          {step.errorMessage && (
                            <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                              <p className="text-sm text-red-700 font-medium">Error:</p>
                              <p className="text-sm text-red-600">{step.errorMessage}</p>
                            </div>
                          )}
                          
                          {/* Output (if completed) */}
                          {step.output && Object.keys(step.output).length > 0 && (
                            <div className="mt-3">
                              <p className="text-xs font-medium text-slate-500 mb-1">Output:</p>
                              <pre className="bg-slate-50 rounded-lg p-3 text-xs text-slate-700 overflow-x-auto">
                                {JSON.stringify(step.output, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-12 text-center text-slate-500">
                  No steps recorded for this execution
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'logs' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Execution Logs</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {execution.logs && execution.logs.length > 0 ? (
                execution.logs.map((log: ExecutionLog) => (
                  <div key={log.id} className="p-4 flex items-start gap-4 hover:bg-slate-50 transition-colors">
                    <div className="flex-shrink-0 mt-0.5">
                      {getLogIcon(log.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium text-slate-900">
                          {eventTypeLabels[log.eventType] || log.eventType}
                        </span>
                        {log.stepName && (
                          <span className="text-xs px-2 py-0.5 bg-slate-100 rounded text-slate-600">
                            {log.stepName}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-600">{log.message}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        {new Date(log.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-12 text-center text-slate-500">
                  No logs available for this execution
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'input' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Input Data</h2>
            </div>
            <div className="p-6">
              {execution.data && Object.keys(execution.data).length > 0 ? (
                <pre className="bg-slate-50 rounded-lg p-4 text-sm text-slate-700 overflow-x-auto">
                  {JSON.stringify(execution.data, null, 2)}
                </pre>
              ) : (
                <p className="text-slate-500">No input data provided</p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'output' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Output Data</h2>
            </div>
            <div className="p-6">
              <p className="text-slate-500">
                {execution.status === 'completed' 
                  ? 'Output data will be available after execution completes' 
                  : 'Execution not yet completed'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Confirm Cancel Dialog */}
      <ConfirmDialog
        isOpen={showCancelConfirm}
        title="Cancel Execution"
        message="Are you sure you want to cancel this execution? This action cannot be undone."
        confirmLabel="Cancel Execution"
        onConfirm={handleCancel}
        onCancel={() => setShowCancelConfirm(false)}
        loading={actionLoading}
        variant="danger"
      />

      {/* Confirm Reject Dialog */}
      <ConfirmDialog
        isOpen={showRejectConfirm}
        title="Reject Execution"
        message="Are you sure you want to reject this execution? This action cannot be undone."
        confirmLabel="Reject"
        onConfirm={handleReject}
        onCancel={() => setShowRejectConfirm(false)}
        loading={actionLoading}
        variant="danger"
      />
    </div>
  );
}
