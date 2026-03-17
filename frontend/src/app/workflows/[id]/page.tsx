'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Zap, Workflow, Play, BarChart3, LogOut, User, ArrowLeft, Plus, Trash2, Edit, Check, X, ChevronRight, FileText } from 'lucide-react';
import api from '@/lib/axios';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from '@/providers/toast-provider';
import { useApiError, getErrorMessage } from '@/hooks/use-api-error';

interface Step {
  id: string;
  name: string;
  stepType: 'task' | 'approval' | 'notification';
  order: number;
  config: Record<string, unknown>;
  rules?: Rule[];
}

interface Rule {
  id: string;
  condition: string;
  nextStepId: string | null;
  priority: number;
}

interface WorkflowDetail {
  id: string;
  name: string;
  description: string | null;
  version: number;
  isActive: boolean;
  inputSchema: Array<{
    name: string;
    type: string;
    required: boolean;
    allowed_values?: string[];
    default_value?: string;
    description?: string;
  }>;
  startStepId: string | null;
  steps: Step[];
  createdAt: string;
  updatedAt: string;
}

export default function WorkflowDetailPage() {
  const params = useParams();
  const router = useRouter();
  const workflowId = params.id as string;
  console.log('[WorkflowDetail] workflowId from params:', workflowId);
  
  const [workflow, setWorkflow] = useState<WorkflowDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showExecuteModal, setShowExecuteModal] = useState(false);
  const [executionData, setExecutionData] = useState<Record<string, unknown>>({});
  const [executing, setExecuting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  
  const { success, error: showError } = useToast();
  const { handleError } = useApiError();
  const [currentUserRole, setCurrentUserRole] = useState<string>('user');

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    console.log('[WorkflowDetail] userStr from localStorage:', userStr);
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        console.log('[WorkflowDetail] parsed user:', user);
        console.log('[WorkflowDetail] user.role:', user.role);
        setCurrentUserRole(user.role || 'user');
      } catch {
        console.log('[WorkflowDetail] error parsing user');
        setCurrentUserRole('user');
      }
    } else {
      console.log('[WorkflowDetail] no user in localStorage');
    }
  }, []);

  useEffect(() => {
    if (workflowId) {
      fetchWorkflow();
    }
  }, [workflowId]);

  const fetchWorkflow = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(`/workflows/${workflowId}`);
      setWorkflow(response.data.data);
    } catch (err: any) {
      const msg = handleError(err, 'Failed to fetch workflow');
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleExecute = async () => {
    setExecuting(true);
    try {
      const response = await api.post(`/workflows/${workflowId}/execute`, executionData);
      success('Workflow execution started!');
      setShowExecuteModal(false);
      router.push(`/execution/${response.data.data.id}`);
    } catch (err: any) {
      handleError(err, 'Failed to execute workflow');
    } finally {
      setExecuting(false);
    }
  };

  const handleDelete = async () => {
    console.log('[Delete] confirm clicked');
    console.log('[Delete] workflow id:', workflowId);
    setDeleting(true);
    try {
      console.log('[Delete] sending DELETE request to /workflows/', workflowId);
      const response = await api.delete(`/workflows/${workflowId}`);
      console.log('[Delete] response status:', response.status);
      console.log('[Delete] response data:', response.data);
      setShowDeleteConfirm(false);
      success('Workflow deleted successfully');
      console.log('[Delete] about to redirect to dashboard');
      setTimeout(() => {
        router.push('/dashboard');
      }, 100);
    } catch (err: any) {
      console.log('[Delete] error caught:', err);
      console.log('[Delete] error response:', err.response);
      console.log('[Delete] error status:', err.response?.status);
      console.log('[Delete] error data:', err.response?.data);
      handleError(err, 'Failed to delete workflow');
    } finally {
      setDeleting(false);
    }
  };

  const getStepTypeColor = (type: string) => {
    switch (type) {
      case 'task': return { bg: 'bg-blue-100', color: 'text-blue-700' };
      case 'approval': return { bg: 'bg-amber-100', color: 'text-amber-700' };
      case 'notification': return { bg: 'bg-green-100', color: 'text-green-700' };
      default: return { bg: 'bg-slate-100', color: 'text-slate-700' };
    }
  };

  const getStepById = (stepId: string) => {
    return workflow?.steps.find(s => s.id === stepId);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="spinner spinner-lg text-primary mb-4"></div>
          <p className="text-slate-500 font-medium">Loading workflow...</p>
        </div>
      </div>
    );
  }

  if (error || !workflow) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <EmptyState
          icon="search"
          title="Workflow not found"
          description={error || 'The workflow you are looking for does not exist'}
          action={{ label: 'Back to Dashboard', href: '/dashboard' }}
        />
      </div>
    );
  }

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
            <Link href="/audit" className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-all">
              <BarChart3 className="w-5 h-5" />
              <span>Audit Logs</span>
            </Link>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-8">
          {/* Workflow Header */}
          <div className="flex justify-between items-start mb-8">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-slate-900">{workflow.name}</h1>
                <Badge variant={workflow.isActive ? 'success' : 'default'}>
                  {workflow.isActive ? 'Active' : 'Inactive'}
                </Badge>
                <span className="text-sm text-slate-500">v{workflow.version}</span>
              </div>
              {workflow.description && (
                <p className="text-slate-500">{workflow.description}</p>
              )}
            </div>
            <div className="flex gap-3">
              {currentUserRole === 'admin' && (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="btn-secondary text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </button>
              )}
              <button
                onClick={() => setShowExecuteModal(true)}
                className="btn-primary"
              >
                <Play className="w-4 h-4 mr-2" />
                Execute
              </button>
            </div>
          </div>

          {/* Input Schema */}
          {workflow.inputSchema && workflow.inputSchema.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-6 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-slate-500" />
                Input Schema
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {workflow.inputSchema.map((field, idx) => (
                  <div key={idx} className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-slate-900">{field.name}</span>
                      {field.required && <span className="text-xs px-1.5 py-0.5 bg-red-100 text-red-600 rounded">Required</span>}
                    </div>
                    <div className="text-sm text-slate-500 capitalize">{field.type}</div>
                    {field.description && (
                      <div className="text-sm text-slate-500 mt-1">{field.description}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Steps Flow */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900 mb-6 flex items-center gap-2">
              <Workflow className="w-5 h-5 text-slate-500" />
              Workflow Steps
            </h3>
            {workflow.steps.length === 0 ? (
              <EmptyState
                icon="inbox"
                title="No steps defined"
                description="Add steps to this workflow to define the execution flow"
                action={{ label: 'Add Step', onClick: () => {} }}
              />
            ) : (
              <div className="space-y-4">
                {workflow.steps.map((step, idx) => (
                  <div key={step.id} className="flex items-center gap-4">
                    {/* Step Card */}
                    <div className="flex-1 flex items-center gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${getStepTypeColor(step.stepType).bg} ${getStepTypeColor(step.stepType).color}`}>
                        {idx + 1}
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold text-slate-900">{step.name}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`badge-modern ${getStepTypeColor(step.stepType).bg} ${getStepTypeColor(step.stepType).color}`}>
                            {step.stepType}
                          </span>
                          {step.rules && step.rules.length > 0 && (
                            <span className="text-sm text-slate-500">{step.rules.length} rule{step.rules.length !== 1 ? 's' : ''}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {/* Arrow or Terminal */}
                    {idx < workflow.steps.length - 1 ? (
                      <ChevronRight className="w-5 h-5 text-slate-400" />
                    ) : (
                      <div className="px-3 py-1.5 text-xs font-semibold text-slate-400 bg-slate-100 rounded-lg">END</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Rules Details */}
          {workflow.steps.some(s => s.rules && s.rules.length > 0) && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 mt-6 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">Rules</h3>
              {workflow.steps.filter(s => s.rules && s.rules.length > 0).map(step => (
                <div key={step.id} className="mb-6 last:mb-0">
                  <div className="font-medium text-slate-800 mb-3">Step: {step.name}</div>
                  <div className="space-y-2 pl-4">
                    {step.rules?.map(rule => (
                      <div key={rule.id} className="p-3 bg-slate-50 rounded-lg text-sm">
                        <span className="text-slate-500 mr-2">Priority {rule.priority}:</span>
                        <code className="px-1.5 py-0.5 bg-slate-200 rounded text-xs">{rule.condition}</code>
                        <span className="text-slate-500 mx-2">→</span>
                        <span className="text-slate-700">
                          {rule.nextStepId ? getStepById(rule.nextStepId)?.name || 'Next Step' : 'Terminate'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Execute Modal */}
      <Modal isOpen={showExecuteModal} onClose={() => setShowExecuteModal(false)} title={`Execute: ${workflow.name}`} size="md">
        <div className="p-6">
          <p className="text-slate-500 mb-6">
            Enter the input data for this workflow execution:
          </p>
          {workflow.inputSchema && workflow.inputSchema.length > 0 ? (
            <div className="space-y-5">
              {workflow.inputSchema.map((field, idx) => (
                <div key={idx}>
                  <label className="input-label">
                    {field.description || field.name}
                    {field.required && <span className="text-red-500 ml-1">*</span>}
                    <span className="font-normal text-slate-400 ml-2">({field.type})</span>
                  </label>
                  {field.type === 'boolean' ? (
                    <input
                      type="checkbox"
                      checked={!!executionData[field.name]}
                      onChange={(e) => setExecutionData({ ...executionData, [field.name]: e.target.checked })}
                      className="w-5 h-5 rounded border-slate-300"
                    />
                  ) : field.type === 'enum' && field.allowed_values ? (
                    <select
                      value={(executionData[field.name] as string) || ''}
                      onChange={(e) => setExecutionData({ ...executionData, [field.name]: e.target.value })}
                      className="input-modern"
                    >
                      <option value="">Select {field.description || field.name}</option>
                      {field.allowed_values.map(v => (
                        <option key={v} value={v}>{v}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                      value={(executionData[field.name] as string | number) || ''}
                      onChange={(e) => setExecutionData({ ...executionData, [field.name]: field.type === 'number' ? Number(e.target.value) : e.target.value })}
                      placeholder={field.default_value || `Enter ${field.description || field.name}`}
                      className="input-modern"
                    />
                  )}
                  {field.default_value && (
                    <p className="text-sm text-slate-400 mt-1.5">Example: {field.default_value}</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-slate-500">
              This workflow does not require any input data.
            </div>
          )}
          
          <div className="flex gap-3 justify-end mt-6 pt-4 border-t border-slate-200">
            <button
              onClick={() => setShowExecuteModal(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              onClick={handleExecute}
              disabled={executing || (workflow.inputSchema?.some(f => f.required && !executionData[f.name]))}
              className="btn-primary"
            >
              {executing ? (
                <>
                  <div className="spinner spinner-sm mr-2"></div>
                  Executing...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Execute Workflow
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={showDeleteConfirm} onClose={() => setShowDeleteConfirm(false)} title="Delete Workflow" size="sm">
        <div className="p-6">
          <p className="text-slate-500 mb-6">
            Are you sure you want to delete <strong className="text-slate-900">{workflow.name}</strong>? This action cannot be undone.
          </p>
          <div className="flex gap-3 justify-end">
            <button
              onClick={() => setShowDeleteConfirm(false)}
              className="btn-secondary"
              disabled={deleting}
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="btn-danger"
            >
              {deleting ? (
                <>
                  <div className="spinner spinner-sm mr-2"></div>
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
