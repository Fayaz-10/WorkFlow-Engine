import api from '@/lib/axios';
import {
  Workflow,
  WorkflowListItem,
  CreateWorkflowInput,
  UpdateWorkflowInput,
  CreateStepInput,
  UpdateStepInput,
  CreateRuleInput,
  UpdateRuleInput,
  Step,
  Rule,
  PaginatedWorkflows,
} from '@/types/workflow.types';

export const workflowService = {
  getAll: async (page = 1, limit = 20, isActive?: boolean): Promise<PaginatedWorkflows> => {
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('limit', limit.toString());
    if (isActive !== undefined) {
      params.append('isActive', isActive.toString());
    }
    const response = await api.get(`/workflows?${params}`);
    return response.data.data;
  },

  getById: async (id: string): Promise<Workflow> => {
    const response = await api.get(`/workflows/${id}`);
    return response.data.data;
  },

  create: async (data: CreateWorkflowInput): Promise<Workflow> => {
    const response = await api.post('/workflows', data);
    return response.data.data;
  },

  update: async (id: string, data: UpdateWorkflowInput): Promise<Workflow> => {
    const response = await api.put(`/workflows/${id}`, data);
    return response.data.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/workflows/${id}`);
  },

  // Step routes - Challenge requirement: /workflows/:workflow_id/steps
  getSteps: async (workflowId: string): Promise<Step[]> => {
    const response = await api.get(`/workflows/${workflowId}/steps`);
    return response.data.data;
  },

  createStep: async (workflowId: string, data: CreateStepInput): Promise<Step> => {
    const response = await api.post(`/workflows/${workflowId}/steps`, data);
    return response.data.data;
  },

  updateStep: async (id: string, data: UpdateStepInput): Promise<Step> => {
    const response = await api.put(`/steps/${id}`, data);
    return response.data.data;
  },

  deleteStep: async (id: string): Promise<void> => {
    await api.delete(`/steps/${id}`);
  },

  // Rule routes - Challenge requirement: /steps/:step_id/rules
  getRules: async (stepId: string): Promise<Rule[]> => {
    const response = await api.get(`/steps/${stepId}/rules`);
    return response.data.data;
  },

  createRule: async (stepId: string, data: CreateRuleInput): Promise<Rule> => {
    const response = await api.post(`/steps/${stepId}/rules`, data);
    return response.data.data;
  },

  updateRule: async (id: string, data: UpdateRuleInput): Promise<Rule> => {
    const response = await api.put(`/rules/${id}`, data);
    return response.data.data;
  },

  deleteRule: async (id: string): Promise<void> => {
    await api.delete(`/rules/${id}`);
  },
};

export default workflowService;
