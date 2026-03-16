import api from '@/lib/axios';
import {
  Execution,
  ExecutionListItem,
  CreateExecutionInput,
  PaginatedExecutions,
} from '@/types/execution.types';

export const executionService = {
  getAll: async (page = 1, limit = 20, status?: string): Promise<PaginatedExecutions> => {
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('limit', limit.toString());
    if (status) {
      params.append('status', status);
    }
    const response = await api.get(`/executions?${params}`);
    return response.data.data;
  },

  getById: async (id: string): Promise<Execution> => {
    const response = await api.get(`/executions/${id}`);
    return response.data.data;
  },

  // Challenge requirement: POST /workflows/:workflow_id/execute
  execute: async (workflowId: string, data: CreateExecutionInput): Promise<Execution> => {
    const response = await api.post(`/workflows/${workflowId}/execute`, data);
    return response.data.data;
  },

  cancel: async (id: string): Promise<Execution> => {
    const response = await api.post(`/executions/${id}/cancel`);
    return response.data.data;
  },

  retry: async (id: string): Promise<Execution> => {
    const response = await api.post(`/executions/${id}/retry`);
    return response.data.data;
  },

  approve: async (id: string): Promise<Execution> => {
    const response = await api.post(`/executions/${id}/approve`);
    return response.data.data;
  },

  reject: async (id: string): Promise<Execution> => {
    const response = await api.post(`/executions/${id}/reject`);
    return response.data.data;
  },
};

export default executionService;
