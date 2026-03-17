'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Zap, Workflow, Play, BarChart3, LogOut, User, Plus, Clock, CheckCircle, XCircle, AlertCircle, ArrowRight, HelpCircle, BookOpen, Rocket, Sparkles, X } from 'lucide-react';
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
  const [showHelp, setShowHelp] = useState(false);
  const { success, error: showError } = useToast();
  const [currentUser, setCurrentUser] = useState<{ name: string; email: string; role?: string } | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = localStorage.getItem('token');
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const user = JSON.parse(storedUser);
          console.log('[RoleCheck] stored user:', user);
          console.log('[RoleCheck] current role:', user.role);
          setCurrentUser({ name: user.name, email: user.email, role: user.role });
        } else if (token) {
          const response = await api.get('/auth/me');
          setCurrentUser({ name: response.data.data.name, email: response.data.data.email, role: response.data.data.role });
        }
      } catch (err) {
        console.error('Failed to fetch user:', err);
      }
    };
    fetchUser();
  }, []);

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
    { label: 'Total Workflows', value: workflows.length, icon: Workflow, color: 'from-blue-500 to-blue-600', bg: 'bg-blue-50' },
    { label: 'Active Runs', value: executions.filter(e => e.status === 'running' || e.status === 'pending' || e.status === 'in_progress').length, icon: Play, color: 'from-green-500 to-green-600', bg: 'bg-green-50' },
    { label: 'Total Executions', value: executions.length, icon: Zap, color: 'from-violet-500 to-violet-600', bg: 'bg-violet-50' },
    { label: 'Success Rate', value: executions.length > 0 ? ((executions.filter(e => e.status === 'completed').length / executions.length) * 100).toFixed(0) + '%' : 'N/A', icon: BarChart3, color: 'from-amber-500 to-amber-600', bg: 'bg-amber-50' },
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'running':
      case 'in_progress':
        return <Clock className="w-4 h-4 text-amber-500" />;
      case 'pending':
      case 'waiting':
      case 'waiting_approval':
        return <Clock className="w-4 h-4 text-blue-500" />;
      case 'canceled':
        return <XCircle className="w-4 h-4 text-slate-400" />;
      default:
        return <AlertCircle className="w-4 h-4 text-slate-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
      case 'Active':
        return 'bg-green-100 text-green-700';
      case 'failed':
        return 'bg-red-100 text-red-700';
      case 'running':
      case 'in_progress':
        return 'bg-amber-100 text-amber-700';
      case 'pending':
      case 'waiting':
      case 'waiting_approval':
        return 'bg-blue-100 text-blue-700';
      case 'canceled':
        return 'bg-slate-100 text-slate-600';
      default:
        return 'bg-slate-100 text-slate-600';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50 sticky top-0 z-50">
        <div className="px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-gradient-to-br from-slate-900 to-slate-800 rounded-xl flex items-center justify-center shadow-lg shadow-slate-900/20">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-900 tracking-tight">FlowForge</span>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowHelp(true)}
              className="flex items-center gap-2 px-3 py-1.5 text-sm text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-all"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Help</span>
            </button>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-full">
              <div className="w-7 h-7 bg-gradient-to-br from-slate-700 to-slate-800 rounded-full flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
              <span className="text-sm font-medium text-slate-700">{currentUser?.name || 'User'}</span>
            </div>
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
            <button onClick={() => setActiveTab('workflows')} className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              activeTab === 'workflows' 
                ? 'bg-slate-900 text-white shadow-lg shadow-slate-900/20' 
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}>
              <Workflow className="w-5 h-5" />
              <span>Workflows</span>
            </button>
            <button onClick={() => setActiveTab('executions')} className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              activeTab === 'executions' 
                ? 'bg-slate-900 text-white shadow-lg shadow-slate-900/20' 
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}>
              <Play className="w-5 h-5" />
              <span>Executions</span>
            </button>
            <button onClick={() => router.push('/audit')} className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-all">
              <BarChart3 className="w-5 h-5" />
              <span>Audit Logs</span>
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-8">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {stats.map((stat, index) => (
              <div key={index} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-xl ${stat.bg} flex items-center justify-center`}>
                    <stat.icon className={`w-6 h-6 bg-gradient-to-br ${stat.color} text-white`} />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500 font-medium">{stat.label}</p>
                    <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                {activeTab === 'workflows' && 'Workflows'}
                {activeTab === 'executions' && 'Executions'}
              </h1>
              <p className="text-slate-500 mt-1">
                {activeTab === 'workflows' ? 'Manage and run your automation workflows' : 'Track and monitor workflow executions'}
              </p>
            </div>
            {activeTab === 'workflows' && currentUser?.role !== 'admin' && (
              <button onClick={() => setShowWorkflowBuilder(true)} className="btn-primary gap-2">
                <Plus className="w-5 h-5" />
                Create Workflow
              </button>
            )}
            {activeTab === 'workflows' && currentUser?.role === 'admin' && (
              <div className="text-sm text-slate-400 italic">
                Admins are restricted to approval and oversight actions.
              </div>
            )}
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
              <p className="text-slate-500 font-medium">Loading...</p>
            </div>
          ) : activeTab === 'workflows' ? (
            /* Workflows Table */
            workflows.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center shadow-sm">
                <div className="w-24 h-24 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Rocket className="w-12 h-12 text-blue-500" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">Welcome to FlowForge!</h3>
                <p className="text-slate-500 mb-2 max-w-md mx-auto">
                  Create your first workflow to automate your business processes. 
                  Workflows help you streamline approvals, notifications, and tasks.
                </p>
                <p className="text-sm text-slate-400 mb-6">
                  Tip: Try the pre-built "Expense Approval" workflow to see how it works!
                </p>
                <div className="flex gap-3 justify-center">
                  {currentUser?.role !== 'admin' ? (
                    <button onClick={() => setShowWorkflowBuilder(true)} className="btn-primary gap-2">
                      <Plus className="w-5 h-5" />
                      Create Workflow
                    </button>
                  ) : (
                    <button onClick={() => setShowHelp(true)} className="btn-secondary gap-2">
                      <BookOpen className="w-4 h-4" />
                      Learn More
                    </button>
                  )}
                  {currentUser?.role !== 'admin' && (
                    <button onClick={() => setShowHelp(true)} className="btn-secondary gap-2">
                      <BookOpen className="w-4 h-4" />
                      Learn More
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <table className="table-modern">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Status</th>
                      <th>Runs</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workflows.map((workflow) => (
                      <tr key={workflow.id} className="group">
                        <td className="font-medium text-slate-900">{workflow.name}</td>
                        <td>
                          <span className={`badge-modern ${getStatusColor(workflow.status)}`}>
                            {workflow.status}
                          </span>
                        </td>
                        <td className="text-slate-500">{workflow.runs}</td>
                        <td className="text-right">
                          <button 
                            onClick={() => handleRunWorkflow(workflow.id)}
                            disabled={runningWorkflowId === workflow.id}
                            className="btn-primary py-2 px-4 text-sm"
                          >
                            {runningWorkflowId === workflow.id ? (
                              <>
                                <div className="spinner spinner-sm mr-2"></div>
                                Running...
                              </>
                            ) : (
                              <>
                                <Play className="w-4 h-4 mr-1.5" />
                                Run
                              </>
                            )}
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
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <table className="table-modern">
                <thead>
                  <tr>
                    <th>Workflow</th>
                    <th>Status</th>
                    <th>Started</th>
                    <th>Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {executions.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-16 text-center text-slate-500">
                        No executions yet. Run a workflow to see execution history.
                      </td>
                    </tr>
                  ) : (
                    executions.map((execution) => (
                      <tr 
                        key={execution.id}
                        className="cursor-pointer group"
                        onClick={() => router.push(`/execution/${execution.id}`)}
                      >
                        <td className="font-medium text-slate-900">{execution.workflowName}</td>
                        <td>
                          <span className="flex items-center gap-2">
                            {getStatusIcon(execution.status)}
                            <span className={`badge-modern ${getStatusColor(execution.status)}`}>
                              {execution.status}
                            </span>
                          </span>
                        </td>
                        <td className="text-slate-500">{execution.startedAt}</td>
                        <td className="text-slate-500">{execution.duration}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : null}
        </main>
      </div>
      
      <WorkflowBuilder
        isOpen={showWorkflowBuilder}
        onClose={() => setShowWorkflowBuilder(false)}
        onSuccess={handleWorkflowBuilderSuccess}
      />

      {/* Help Modal */}
      {showHelp && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setShowHelp(false)} />
          <div className="flex min-h-full items-center justify-center p-4">
            <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[80vh] overflow-hidden animate-scale-in">
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                    <HelpCircle className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Getting Started with FlowForge</h2>
                    <p className="text-sm text-slate-500">Learn how to automate your workflows</p>
                  </div>
                </div>
                <button onClick={() => setShowHelp(false)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
                  <XCircle className="w-5 h-5 text-slate-500" />
                </button>
              </div>
              <div className="p-6 overflow-y-auto max-h-[calc(80vh-80px)]">
                <div className="space-y-6">
                  {/* What is FlowForge */}
                  <div className="flex gap-4">
                    <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Sparkles className="w-5 h-5 text-indigo-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900 mb-1">What is FlowForge?</h3>
                      <p className="text-slate-600">
                        FlowForge is a workflow automation platform that helps you create, manage, and track automated business processes. 
                        Build workflows with steps like approvals, notifications, and tasks.
                      </p>
                    </div>
                  </div>

                  {/* Creating a Workflow */}
                  <div className="flex gap-4">
                    <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Plus className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900 mb-1">Creating a Workflow</h3>
                      <p className="text-slate-600 mb-2">
                        Click "Create Workflow" to build a new automation. Give it a name, add input fields for data collection, 
                        and define steps that execute in order.
                      </p>
                      <ul className="text-sm text-slate-500 space-y-1">
                        <li>• <strong>Task Steps:</strong> Execute custom logic or actions</li>
                        <li>• <strong>Approval Steps:</strong> Require manual approval before continuing</li>
                        <li>• <strong>Notification Steps:</strong> Send emails or alerts</li>
                      </ul>
                    </div>
                  </div>

                  {/* Input Fields */}
                  <div className="flex gap-4">
                    <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <BookOpen className="w-5 h-5 text-amber-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900 mb-1">Input Fields</h3>
                      <p className="text-slate-600">
                        Define input fields to collect data when running a workflow. You can set field types like text, number, 
                        yes/no, or dropdown selections. Mark fields as required to ensure data is provided.
                      </p>
                    </div>
                  </div>

                  {/* Running Workflows */}
                  <div className="flex gap-4">
                    <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Play className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900 mb-1">Running a Workflow</h3>
                      <p className="text-slate-600">
                        Click "Run" on any workflow to execute it. If the workflow has required input fields, you'll be 
                        redirected to provide the data. Watch execution progress in real-time!
                      </p>
                    </div>
                  </div>

                  {/* Demo Workflows */}
                  <div className="flex gap-4">
                    <div className="w-10 h-10 bg-violet-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Zap className="w-5 h-5 text-violet-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900 mb-1">Try the Demo Workflows</h3>
                      <p className="text-slate-600 mb-2">
                        FlowForge comes with pre-built example workflows you can try:
                      </p>
                      <ul className="text-sm text-slate-500 space-y-1">
                        <li>• <strong>Expense Approval:</strong> Multi-level approval based on amount</li>
                        <li>• <strong>Leave Request:</strong> Employee leave management workflow</li>
                      </ul>
                      <p className="text-sm text-slate-400 mt-2">
                        Simply click "Run" on any example workflow to see how it works!
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="px-6 py-4 border-t border-slate-200 bg-slate-50">
                <button onClick={() => setShowHelp(false)} className="btn-primary w-full">
                  Got it, let's go!
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
