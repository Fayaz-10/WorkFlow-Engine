'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Zap, Workflow, Play, BarChart3, Settings, LogOut, User, Plus, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import api from '@/lib/axios';
import { WorkflowBuilder } from '@/components/workflow-builder';
import { useToast } from '@/providers/toast-provider';

interface WorkflowData {
  id: string;
  name: string;
  status: string;
  runs: number;
}

interface Execution {
  id: string;
  workflowName: string;
  status: string;
  startedAt: string;
  duration: string;
}

const mapExecutionStatus = (status: string): string => {
  const statusMap: Record<string, string> = {
    pending: 'pending',
    in_progress: 'running',
    waiting_approval: 'waiting',
    completed: 'completed',
    failed: 'failed',
    canceled: 'canceled'
  };
  return statusMap[status] || status;
};

export default function DashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('workflows');
  const [workflows, setWorkflows] = useState<WorkflowData[]>([]);
  const [executions, setExecutions] = useState<Execution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [runningWorkflowId, setRunningWorkflowId] = useState<string | null>(null);
  const [showWorkflowBuilder, setShowWorkflowBuilder] = useState(false);
  const { success, error: showError } = useToast();
  const [currentUser, setCurrentUser] = useState<{ name: string; email: string } | null>(null);

  // Fetch user data
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = localStorage.getItem('token');
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const user = JSON.parse(storedUser);
          setCurrentUser({ name: user.name, email: user.email });
        } else if (token) {
          const response = await api.get('/auth/me');
          setCurrentUser({ name: response.data.data.name, email: response.data.data.email });
        }
      } catch (err) {
        console.error('Failed to fetch user:', err);
      }
    };
    fetchUser();
  }, []);

  // Fetch data from API - separate effect for initial load
  useEffect(() => {
    let isMounted = true;
    
    const loadData = async () => {
      console.log('[Dashboard] fetching workflows...');
      setLoading(true);
      setError(null);
      
      try {
        if (activeTab === 'workflows') {
          console.log('[Dashboard] Calling GET /workflows');
          const response = await api.get('/workflows');
          console.log('[Dashboard] workflows response:', response.status, response.data);
          
          let workflowData: any[] = [];
          
          // Handle response: { success, data: { workflows: [...] } }
          if (response.data?.data?.workflows) {
            workflowData = response.data.data.workflows;
          } else if (Array.isArray(response.data)) {
            workflowData = response.data;
          } else if (Array.isArray(response.data?.data)) {
            workflowData = response.data.data;
          }
          
          console.log('[Dashboard] Workflow data parsed:', workflowData.length, 'items');
          
          if (!isMounted) return;
          
          const transformed = Array.isArray(workflowData) ? workflowData.map((w: any) => ({
            id: w.id,
            name: w.name,
            status: w.isActive ? 'Active' : 'Paused',
            runs: w._count?.executions ?? 0
          })) : [];
          
          console.log('[Dashboard] Transformed workflows:', transformed.length);
          setWorkflows(transformed);
        } else if (activeTab === 'executions') {
          const response = await api.get('/executions');
          console.log('[Dashboard] executions response:', response.status);
          
          let executionData: any[] = [];
          
          if (response.data?.data?.executions) {
            executionData = response.data.data.executions;
          } else if (Array.isArray(response.data?.data)) {
            executionData = response.data.data;
          } else if (Array.isArray(response.data)) {
            executionData = response.data;
          }
          
          const transformed = Array.isArray(executionData) ? executionData.map((e: any) => ({
            id: e.id,
            workflowName: e.workflow?.name || 'Unknown',
            status: mapExecutionStatus(e.status),
            startedAt: e.startedAt ? new Date(e.startedAt).toLocaleString() : 'N/A',
            duration: e.endedAt && e.startedAt 
              ? ((new Date(e.endedAt).getTime() - new Date(e.startedAt).getTime()) / 1000).toFixed(1) + 's'
              : '-'
          })) : [];
          
          if (!isMounted) return;
          setExecutions(transformed);
        }
      } catch (err: any) {
        console.error('[Dashboard] workflows error:', err);
        console.error('[Dashboard] Error details:', {
          message: err.message,
          status: err.response?.status,
          data: err.response?.data,
          request: err.request ? 'Request made but no response' : 'No request'
        });
        
        if (!isMounted) return;
        
        const errorMsg = err.response?.data?.message || err.message || 'Failed to load data';
        setError(errorMsg);
        
        if (activeTab === 'workflows') {
          setWorkflows([]);
        } else {
          setExecutions([]);
        }
      } finally {
        console.log('[Dashboard] Setting loading to false');
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    
    loadData();
    
    return () => {
      isMounted = false;
    };
  }, [activeTab]);

  // Refresh data after workflow creation
  const refreshData = () => {
    setActiveTab('workflows');
  };

  const handleWorkflowBuilderSuccess = () => {
    success('Workflow created successfully!');
    setShowWorkflowBuilder(false);
    refreshData();
  };

  const handleRunWorkflow = async (workflowId: string) => {
    console.log("[Run] clicked workflow:", workflowId);
    
    setRunningWorkflowId(workflowId);
    
    try {
      console.log("[Run] fetching workflow details...");
      const workflowResponse = await api.get(`/workflows/${workflowId}`);
      const workflow = workflowResponse.data.data;
      
      console.log("[Run] Workflow details:", workflow);
      console.log("[Run] Input schema:", workflow.inputSchema);
      
      const hasRequiredInput = workflow.inputSchema && 
        Array.isArray(workflow.inputSchema) && 
        workflow.inputSchema.some((field: any) => field.required);
      
      if (hasRequiredInput) {
        console.log("[Run] Workflow requires input - redirecting to detail page");
        router.push(`/workflows/${workflowId}`);
        return;
      }
      
      console.log("[Run] calling execute endpoint...");
      const response = await api.post(`/workflows/${workflowId}/execute`, {});
      console.log("[Run] execute response:", response.data);
      
      const executionId = response.data.data?.id;
      if (executionId) {
        success('Workflow execution started!');
        router.push(`/execution/${executionId}`);
      } else {
        const execResponse = await api.get('/executions');
        const execData = execResponse.data?.data?.executions || [];
        const transformedExec = execData.map((e: any) => ({
          id: e.id,
          workflowName: e.workflow?.name || 'Unknown',
          status: mapExecutionStatus(e.status),
          startedAt: e.startedAt ? new Date(e.startedAt).toLocaleString() : 'N/A',
          duration: e.endedAt && e.startedAt 
            ? Math.round((new Date(e.endedAt).getTime() - new Date(e.startedAt).getTime()) / 1000) + 's'
            : 'N/A'
        }));
        setExecutions(transformedExec);
        setActiveTab('executions');
        success('Workflow execution started!');
      }
    } catch (err: any) {
      console.error("[Run] execute error:", err);
      console.error("[Run] Error details:", {
        message: err.message,
        status: err.response?.status,
        data: err.response?.data
      });
      const errorMsg = err.response?.data?.message || err.message || 'Unknown error';
      showError('Failed to run workflow: ' + errorMsg);
    } finally {
      setRunningWorkflowId(null);
    }
  };

  const stats = [
    { label: 'Total Workflows', value: workflows.length, icon: Workflow, color: '#3b82f6' },
    { label: 'Active Executions', value: executions.filter(e => e.status === 'running' || e.status === 'pending' || e.status === 'in_progress').length, icon: Play, color: '#22c55e' },
    { label: 'Total Runs', value: workflows.reduce((sum, w) => sum + w.runs, 0), icon: Zap, color: '#a855f7' },
    { label: 'Success Rate', value: executions.length > 0 ? ((executions.filter(e => e.status === 'completed').length / executions.length) * 100).toFixed(1) + '%' : 'N/A', icon: BarChart3, color: '#f97316' },
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle style={{ width: '16px', height: '16px', color: '#22c55e' }} />;
      case 'failed':
        return <XCircle style={{ width: '16px', height: '16px', color: '#ef4444' }} />;
      case 'running':
      case 'in_progress':
        return <Clock style={{ width: '16px', height: '16px', color: '#f59e0b' }} />;
      case 'pending':
      case 'waiting':
      case 'waiting_approval':
        return <Clock style={{ width: '16px', height: '16px', color: '#3b82f6' }} />;
      case 'canceled':
        return <XCircle style={{ width: '16px', height: '16px', color: '#64748b' }} />;
      default:
        return <AlertCircle style={{ width: '16px', height: '16px', color: '#64748b' }} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
      case 'Active':
        return { bg: '#dcfce7', color: '#166534' };
      case 'failed':
        return { bg: '#fee2e2', color: '#991b1b' };
      case 'running':
      case 'in_progress':
        return { bg: '#fef3c7', color: '#92400e' };
      case 'pending':
      case 'waiting':
      case 'waiting_approval':
        return { bg: '#dbeafe', color: '#1e40af' };
      case 'canceled':
        return { bg: '#f1f5f9', color: '#475569' };
      default:
        return { bg: '#f1f5f9', color: '#475569' };
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc' }}>
      {/* Header */}
      <header style={{ backgroundColor: 'white', borderBottom: '1px solid #e2e8f0', padding: '16px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '40px', height: '40px', backgroundColor: '#4f46e5', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Zap style={{ width: '24px', height: '24px', color: 'white' }} />
            </div>
            <span style={{ fontSize: '20px', fontWeight: 'bold', color: '#0f172a' }}>FlowForge</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b' }}>
              <User style={{ width: '20px', height: '20px' }} />
              <span style={{ fontWeight: 500 }}>{currentUser?.name || 'User'}</span>
            </div>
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
            <button onClick={() => setActiveTab('workflows')} style={{
              display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px',
              backgroundColor: activeTab === 'workflows' ? '#eef2ff' : 'transparent',
              color: activeTab === 'workflows' ? '#4f46e5' : '#64748b',
              borderRadius: '8px', fontWeight: 500, border: 'none', cursor: 'pointer', textAlign: 'left'
            }}>
              <Workflow style={{ width: '20px', height: '20px' }} />
              <span>Workflows</span>
            </button>
            <button onClick={() => setActiveTab('executions')} style={{
              display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px',
              backgroundColor: activeTab === 'executions' ? '#eef2ff' : 'transparent',
              color: activeTab === 'executions' ? '#4f46e5' : '#64748b',
              borderRadius: '8px', fontWeight: 500, border: 'none', cursor: 'pointer', textAlign: 'left'
            }}>
              <Play style={{ width: '20px', height: '20px' }} />
              <span>Executions</span>
            </button>
            <button onClick={() => setActiveTab('analytics')} style={{
              display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px',
              backgroundColor: activeTab === 'analytics' ? '#eef2ff' : 'transparent',
              color: activeTab === 'analytics' ? '#4f46e5' : '#64748b',
              borderRadius: '8px', fontWeight: 500, border: 'none', cursor: 'pointer', textAlign: 'left'
            }}>
              <BarChart3 style={{ width: '20px', height: '20px' }} />
              <span>Analytics</span>
            </button>
            <button onClick={() => setActiveTab('settings')} style={{
              display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px',
              backgroundColor: activeTab === 'settings' ? '#eef2ff' : 'transparent',
              color: activeTab === 'settings' ? '#4f46e5' : '#64748b',
              borderRadius: '8px', fontWeight: 500, border: 'none', cursor: 'pointer', textAlign: 'left'
            }}>
              <Settings style={{ width: '20px', height: '20px' }} />
              <span>Settings</span>
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main style={{ flex: 1, padding: '32px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#0f172a' }}>
              {activeTab === 'workflows' && 'Workflows'}
              {activeTab === 'executions' && 'Executions'}
              {activeTab === 'analytics' && 'Analytics'}
              {activeTab === 'settings' && 'Settings'}
            </h1>
            {activeTab === 'workflows' && (
              <button onClick={() => setShowWorkflowBuilder(true)} style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                backgroundColor: '#4f46e5', color: 'white', padding: '10px 20px',
                borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 500
              }}>
                <Plus style={{ width: '20px', height: '20px' }} />
                Create Workflow
              </button>
            )}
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
              <p style={{ color: '#64748b', marginTop: '16px' }}>Loading...</p>
            </div>
          ) : activeTab === 'workflows' ? (
            /* Workflows Table */
            workflows.length === 0 ? (
              <div style={{ backgroundColor: 'white', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '48px', textAlign: 'center' }}>
                <Workflow style={{ width: '48px', height: '48px', color: '#94a3b8', margin: '0 auto 16px' }} />
                <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#475569', marginBottom: '8px' }}>No workflows found</h3>
                <p style={{ color: '#64748b', marginBottom: '24px' }}>Create your first workflow to get started</p>
                <button onClick={() => setShowWorkflowBuilder(true)} style={{
                  display: 'inline-flex', alignItems: 'center', gap: '8px',
                  backgroundColor: '#4f46e5', color: 'white', padding: '10px 20px',
                  borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 500
                }}>
                  <Plus style={{ width: '20px', height: '20px' }} />
                  Create Workflow
                </button>
              </div>
            ) : (
              <div style={{ backgroundColor: 'white', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <th style={{ textAlign: 'left', padding: '16px 24px', color: '#64748b', fontWeight: 500, fontSize: '14px' }}>Name</th>
                      <th style={{ textAlign: 'left', padding: '16px 24px', color: '#64748b', fontWeight: 500, fontSize: '14px' }}>Status</th>
                      <th style={{ textAlign: 'left', padding: '16px 24px', color: '#64748b', fontWeight: 500, fontSize: '14px' }}>Runs</th>
                      <th style={{ textAlign: 'right', padding: '16px 24px', color: '#64748b', fontWeight: 500, fontSize: '14px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workflows.map((workflow) => (
                      <tr key={workflow.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '16px 24px', fontWeight: 500, color: '#0f172a' }}>{workflow.name}</td>
                        <td style={{ padding: '16px 24px' }}>
                          <span style={{
                            padding: '4px 12px', borderRadius: '9999px', fontSize: '12px', fontWeight: 500,
                            backgroundColor: getStatusColor(workflow.status).bg, color: getStatusColor(workflow.status).color
                          }}>
                            {workflow.status}
                          </span>
                        </td>
                        <td style={{ padding: '16px 24px', color: '#64748b' }}>{workflow.runs}</td>
                        <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                          <button 
                            onClick={() => handleRunWorkflow(workflow.id)} 
                            disabled={runningWorkflowId === workflow.id}
                            style={{
                              backgroundColor: runningWorkflowId === workflow.id ? '#a5a5a5' : '#4f46e5', 
                              color: 'white', padding: '8px 16px', borderRadius: '6px',
                              border: 'none', cursor: runningWorkflowId === workflow.id ? 'not-allowed' : 'pointer', 
                              fontSize: '14px', fontWeight: 500
                            }}
                          >
                            {runningWorkflowId === workflow.id ? 'Running...' : 'Run'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : activeTab === 'executions' ? (
            /* Executions Table */
            <div style={{ backgroundColor: 'white', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ textAlign: 'left', padding: '16px 24px', color: '#64748b', fontWeight: 500, fontSize: '14px' }}>Workflow</th>
                    <th style={{ textAlign: 'left', padding: '16px 24px', color: '#64748b', fontWeight: 500, fontSize: '14px' }}>Status</th>
                    <th style={{ textAlign: 'left', padding: '16px 24px', color: '#64748b', fontWeight: 500, fontSize: '14px' }}>Started</th>
                    <th style={{ textAlign: 'left', padding: '16px 24px', color: '#64748b', fontWeight: 500, fontSize: '14px' }}>Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {executions.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ padding: '48px', textAlign: 'center', color: '#64748b' }}>
                        No executions yet. Run a workflow to see execution history.
                      </td>
                    </tr>
                  ) : (
                    executions.map((execution) => (
                      <tr 
                        key={execution.id} 
                        style={{ borderBottom: '1px solid #e2e8f0', cursor: 'pointer' }}
                        className="hover:bg-slate-50"
                        onClick={() => router.push(`/execution/${execution.id}`)}
                      >
                        <td style={{ padding: '16px 24px', fontWeight: 500, color: '#0f172a' }}>{execution.workflowName}</td>
                        <td style={{ padding: '16px 24px' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {getStatusIcon(execution.status)}
                            <span style={{
                              padding: '4px 12px', borderRadius: '9999px', fontSize: '12px', fontWeight: 500,
                              backgroundColor: getStatusColor(execution.status).bg, color: getStatusColor(execution.status).color
                            }}>
                              {execution.status}
                            </span>
                          </span>
                        </td>
                        <td style={{ padding: '16px 24px', color: '#64748b' }}>{execution.startedAt}</td>
                        <td style={{ padding: '16px 24px', color: '#64748b' }}>{execution.duration}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : activeTab === 'analytics' ? (
            /* Analytics */
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '24px' }}>
              {stats.map((stat, index) => (
                <div key={index} style={{ backgroundColor: 'white', borderRadius: '12px', padding: '24px', border: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div style={{ width: '48px', height: '48px', backgroundColor: stat.color, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <stat.icon style={{ width: '24px', height: '24px', color: 'white' }} />
                    </div>
                  </div>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#0f172a', marginBottom: '4px' }}>{stat.value}</div>
                  <div style={{ fontSize: '14px', color: '#64748b' }}>{stat.label}</div>
                </div>
              ))}
            </div>
          ) : (
            /* Settings */
            <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '24px', border: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>Settings</h3>
              <p style={{ color: '#64748b' }}>Settings panel - coming soon!</p>
            </div>
          )}
        </main>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      
      <WorkflowBuilder
        isOpen={showWorkflowBuilder}
        onClose={() => setShowWorkflowBuilder(false)}
        onSuccess={handleWorkflowBuilderSuccess}
      />
    </div>
  );
}
