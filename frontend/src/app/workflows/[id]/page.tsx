'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Zap, Workflow, Play, BarChart3, LogOut, User, ArrowLeft, Plus, Trash2, Edit, Check, X, ChevronRight } from 'lucide-react';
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
  
  const [workflow, setWorkflow] = useState<WorkflowDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showExecuteModal, setShowExecuteModal] = useState(false);
  const [executionData, setExecutionData] = useState<Record<string, unknown>>({});
  const [executing, setExecuting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  
  const { success, error: showError } = useToast();
  const { handleError } = useApiError();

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
    try {
      await api.delete(`/workflows/${workflowId}`);
      success('Workflow deleted successfully');
      router.push('/dashboard');
    } catch (err: any) {
      handleError(err, 'Failed to delete workflow');
    }
  };

  const getStepTypeColor = (type: string) => {
    switch (type) {
      case 'task': return { bg: '#dbeafe', color: '#1e40af' };
      case 'approval': return { bg: '#fef3c7', color: '#92400e' };
      case 'notification': return { bg: '#dcfce7', color: '#166534' };
      default: return { bg: '#f1f5f9', color: '#475569' };
    }
  };

  const getStepById = (stepId: string) => {
    return workflow?.steps.find(s => s.id === stepId);
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid #e2e8f0', borderTopColor: '#4f46e5', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
      </div>
    );
  }

  if (error || !workflow) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', padding: '32px' }}>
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
              color: '#64748b', borderRadius: '8px', fontWeight: 500, border: 'none', cursor: 'pointer', textDecoration: 'none', backgroundColor: 'transparent'
            }}>
              <BarChart3 style={{ width: '20px', height: '20px' }} />
              <span>Audit Logs</span>
            </Link>
          </nav>
        </aside>

        {/* Main Content */}
        <main style={{ flex: 1, padding: '32px' }}>
          {/* Workflow Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                <h1 style={{ fontSize: '28px', fontWeight: 'bold', color: '#0f172a' }}>{workflow.name}</h1>
                <Badge variant={workflow.isActive ? 'success' : 'default'}>
                  {workflow.isActive ? 'Active' : 'Inactive'}
                </Badge>
                <span style={{ fontSize: '14px', color: '#64748b' }}>v{workflow.version}</span>
              </div>
              {workflow.description && (
                <p style={{ color: '#64748b', fontSize: '14px' }}>{workflow.description}</p>
              )}
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setShowDeleteConfirm(true)}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: 'white', color: '#ef4444', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}
              >
                <Trash2 style={{ width: '16px', height: '16px' }} />
                Delete
              </button>
              <button
                onClick={() => setShowExecuteModal(true)}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', borderRadius: '8px', border: 'none', backgroundColor: '#4f46e5', color: 'white', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}
              >
                <Play style={{ width: '16px', height: '16px' }} />
                Execute
              </button>
            </div>
          </div>

          {/* Input Schema */}
          {workflow.inputSchema && workflow.inputSchema.length > 0 && (
            <div style={{ backgroundColor: 'white', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px', marginBottom: '24px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#0f172a', marginBottom: '16px' }}>Input Schema</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px' }}>
                {workflow.inputSchema.map((field, idx) => (
                  <div key={idx} style={{ padding: '12px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '14px', fontWeight: '500', color: '#0f172a' }}>{field.name}</div>
                    <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                      {field.type} {field.required && <Badge variant="info">Required</Badge>}
                    </div>
                    {field.description && (
                      <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>{field.description}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Steps Flow */}
          <div style={{ backgroundColor: 'white', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#0f172a', marginBottom: '16px' }}>Workflow Steps</h3>
            {workflow.steps.length === 0 ? (
              <EmptyState
                icon="inbox"
                title="No steps defined"
                description="Add steps to this workflow to define the execution flow"
                action={{ label: 'Add Step', onClick: () => {} }}
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {workflow.steps.map((step, idx) => (
                  <div key={step.id} style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    {/* Step Card */}
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '16px', padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '600', fontSize: '14px',
                        backgroundColor: step.stepType === 'task' ? '#dbeafe' : step.stepType === 'approval' ? '#fef3c7' : '#dcfce7',
                        color: step.stepType === 'task' ? '#1e40af' : step.stepType === 'approval' ? '#92400e' : '#166534'
                      }}>
                        {idx + 1}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '15px', fontWeight: '600', color: '#0f172a' }}>{step.name}</div>
                        <div style={{ fontSize: '13px', color: '#64748b', marginTop: '2px' }}>
                          <Badge variant={step.stepType === 'task' ? 'info' : step.stepType === 'approval' ? 'warning' : 'success'}>
                            {step.stepType}
                          </Badge>
                        </div>
                      </div>
                      {/* Rules count */}
                      {step.rules && step.rules.length > 0 && (
                        <div style={{ fontSize: '12px', color: '#64748b' }}>
                          {step.rules.length} rule{step.rules.length !== 1 ? 's' : ''}
                        </div>
                      )}
                    </div>
                    
                    {/* Arrow or Terminal */}
                    {idx < workflow.steps.length - 1 ? (
                      <ChevronRight style={{ width: '20px', height: '20px', color: '#94a3b8' }} />
                    ) : (
                      <div style={{ padding: '8px', color: '#94a3b8', fontSize: '12px', fontWeight: 500 }}>END</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Rules Details */}
          {workflow.steps.some(s => s.rules && s.rules.length > 0) && (
            <div style={{ backgroundColor: 'white', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px', marginTop: '24px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#0f172a', marginBottom: '16px' }}>Rules</h3>
              {workflow.steps.filter(s => s.rules && s.rules.length > 0).map(step => (
                <div key={step.id} style={{ marginBottom: '16px' }}>
                  <div style={{ fontSize: '14px', fontWeight: '500', color: '#0f172a', marginBottom: '8px' }}>Step: {step.name}</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingLeft: '16px' }}>
                    {step.rules?.map(rule => (
                      <div key={rule.id} style={{ padding: '12px', backgroundColor: '#f8fafc', borderRadius: '8px', fontSize: '13px' }}>
                        <span style={{ color: '#64748b' }}>Priority {rule.priority}:</span>{' '}
                        <code style={{ backgroundColor: '#e2e8f0', padding: '2px 6px', borderRadius: '4px', fontSize: '12px' }}>{rule.condition}</code>
                        {' → '}
                        <span style={{ color: '#0f172a' }}>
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
        <div style={{ padding: '24px' }}>
          <p style={{ color: '#64748b', marginBottom: '16px' }}>
            Enter the input data for this workflow execution:
          </p>
          {workflow.inputSchema && workflow.inputSchema.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {workflow.inputSchema.map((field, idx) => (
                <div key={idx}>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#0f172a', marginBottom: '6px' }}>
                    {field.name}
                    {field.required && <span style={{ color: '#ef4444' }}> *</span>}
                    <span style={{ fontWeight: 400, color: '#64748b', marginLeft: '8px' }}>({field.type})</span>
                  </label>
                  {field.type === 'boolean' ? (
                    <input
                      type="checkbox"
                      onChange={(e) => setExecutionData({ ...executionData, [field.name]: e.target.checked })}
                      style={{ width: '18px', height: '18px' }}
                    />
                  ) : field.type === 'enum' && field.allowed_values ? (
                    <select
                      onChange={(e) => setExecutionData({ ...executionData, [field.name]: e.target.value })}
                      style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}
                    >
                      <option value="">Select {field.name}</option>
                      {field.allowed_values.map(v => (
                        <option key={v} value={v}>{v}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={field.type === 'number' ? 'number' : 'text'}
                      onChange={(e) => setExecutionData({ ...executionData, [field.name]: field.type === 'number' ? Number(e.target.value) : e.target.value })}
                      placeholder={field.description || `Enter ${field.name}`}
                      style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}
                    />
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
              This workflow does not require any input data.
            </div>
          )}
          
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
            <button
              onClick={() => setShowExecuteModal(false)}
              style={{ padding: '10px 20px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: 'white', color: '#64748b', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}
            >
              Cancel
            </button>
            <button
              onClick={handleExecute}
              disabled={executing}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', borderRadius: '8px', border: 'none', backgroundColor: '#4f46e5', color: 'white', cursor: executing ? 'not-allowed' : 'pointer', fontSize: '14px', fontWeight: 500, opacity: executing ? 0.7 : 1 }}
            >
              {executing ? 'Executing...' : 'Execute Workflow'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={showDeleteConfirm} onClose={() => setShowDeleteConfirm(false)} title="Delete Workflow" size="sm">
        <div style={{ padding: '24px' }}>
          <p style={{ color: '#64748b', marginBottom: '24px' }}>
            Are you sure you want to delete <strong>{workflow.name}</strong>? This action cannot be undone.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button
              onClick={() => setShowDeleteConfirm(false)}
              style={{ padding: '10px 20px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: 'white', color: '#64748b', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', backgroundColor: '#ef4444', color: 'white', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}
            >
              Delete
            </button>
          </div>
        </div>
      </Modal>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
