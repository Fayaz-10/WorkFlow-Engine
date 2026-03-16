import api from '@/lib/axios';
import { ExecutionLog, PaginatedLogs } from '@/types/execution.types';

export const auditService = {
  getAll: async (page = 1, limit = 20, executionId?: string): Promise<PaginatedLogs> => {
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('limit', limit.toString());
    if (executionId) {
      params.append('executionId', executionId);
    }
    const response = await api.get(`/audit?${params}`);
    return response.data.data;
  },

  getByExecutionId: async (executionId: string): Promise<ExecutionLog[]> => {
    const response = await api.get(`/audit/execution/${executionId}`);
    return response.data.data;
  },
};

export default auditService;
