import api from '@/lib/axios';

export interface DashboardAnalytics {
  totalWorkflows: number;
  activeWorkflows: number;
  totalExecutions: number;
  pendingExecutions: number;
  completedExecutions: number;
  failedExecutions: number;
  successRate: number;
  averageDuration: number;
  executionsPerWorkflow: {
    workflowId: string;
    workflowName: string;
    executionCount: number;
  }[];
  recentExecutions: {
    id: string;
    workflowName: string;
    status: string;
    startedAt: string;
    duration: number;
  }[];
}

export interface WorkflowAnalytics {
  totalExecutions: number;
  completed: number;
  failed: number;
  pending: number;
  successRate: number;
  averageDuration: number;
  minDuration: number;
  maxDuration: number;
}

export const analyticsService = {
  getDashboard: async (): Promise<DashboardAnalytics> => {
    const response = await api.get('/analytics/dashboard');
    return response.data.data;
  },

  getWorkflowAnalytics: async (workflowId: string): Promise<WorkflowAnalytics> => {
    const response = await api.get(`/analytics/workflow/${workflowId}`);
    return response.data.data;
  },

  clearCache: async (): Promise<void> => {
    await api.post('/analytics/clear-cache');
  },
};

export default analyticsService;