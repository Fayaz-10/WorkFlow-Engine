import prisma from '../../config/db';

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
    startedAt: Date;
    duration: number;
  }[];
}

class AnalyticsService {
  private cache: Map<string, { data: unknown; timestamp: number }> = new Map();
  private readonly CACHE_TTL = 60000; // 1 minute cache

  private getCache<T>(key: string): T | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data as T;
    }
    return null;
  }

  private setCache(key: string, data: unknown): void {
    this.cache.set(key, { data, timestamp: Date.now() });
  }

  clearCache(): void {
    this.cache.clear();
  }

  async getDashboardAnalytics(): Promise<DashboardAnalytics> {
    const cacheKey = 'dashboard-analytics';
    const cached = this.getCache<DashboardAnalytics>(cacheKey);
    if (cached) {
      return cached;
    }

    const [
      totalWorkflows,
      activeWorkflows,
      totalExecutions,
      statusCounts,
      avgDurationResult,
      executionsPerWorkflow,
      recentExecutions,
    ] = await Promise.all([
      prisma.workflow.count(),
      prisma.workflow.count({ where: { isActive: true } }),
      prisma.execution.count(),
      prisma.execution.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
      prisma.execution.aggregate({
        _avg: {},
        where: {
          endedAt: { not: null },
        },
      }),
      prisma.execution.groupBy({
        by: ['workflowId'],
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 10,
      }),
      prisma.execution.findMany({
        take: 10,
        orderBy: { startedAt: 'desc' },
        include: {
          workflow: { select: { name: true } },
        },
      }),
    ]);

    const statusMap = statusCounts.reduce((acc, curr) => {
      acc[curr.status] = curr._count.status;
      return acc;
    }, {} as Record<string, number>);

    const pendingExecutions = (statusMap.pending || 0) + (statusMap.in_progress || 0);
    const completedExecutions = statusMap.completed || 0;
    const failedExecutions = (statusMap.failed || 0) + (statusMap.canceled || 0);

    const successRate = totalExecutions > 0
      ? ((completedExecutions / totalExecutions) * 100)
      : 0;

    // Calculate average duration
    let averageDuration = 0;
    if (recentExecutions.length > 0) {
      const durations = recentExecutions
        .filter(e => e.endedAt && e.startedAt)
        .map(e => (e.endedAt!.getTime() - e.startedAt.getTime()) / 1000);
      if (durations.length > 0) {
        averageDuration = durations.reduce((a, b) => a + b, 0) / durations.length;
      }
    }

    // Get workflow names for executions per workflow
    const workflowIds = executionsPerWorkflow.map(e => e.workflowId);
    const workflows = await prisma.workflow.findMany({
      where: { id: { in: workflowIds } },
      select: { id: true, name: true },
    });
    const workflowMap = workflows.reduce((acc, w) => {
      acc[w.id] = w.name;
      return acc;
    }, {} as Record<string, string>);

    const analytics: DashboardAnalytics = {
      totalWorkflows,
      activeWorkflows,
      totalExecutions,
      pendingExecutions,
      completedExecutions,
      failedExecutions,
      successRate: Math.round(successRate * 10) / 10,
      averageDuration: Math.round(averageDuration * 10) / 10,
      executionsPerWorkflow: executionsPerWorkflow.map(e => ({
        workflowId: e.workflowId,
        workflowName: workflowMap[e.workflowId] || 'Unknown',
        executionCount: e._count.id,
      })),
      recentExecutions: recentExecutions.map(e => ({
        id: e.id,
        workflowName: e.workflow.name,
        status: e.status,
        startedAt: e.startedAt,
        duration: e.endedAt
          ? (e.endedAt.getTime() - e.startedAt.getTime()) / 1000
          : 0,
      })),
    };

    this.setCache(cacheKey, analytics);
    return analytics;
  }

  async getWorkflowAnalytics(workflowId: string) {
    const executions = await prisma.execution.findMany({
      where: { workflowId },
      orderBy: { startedAt: 'desc' },
      take: 100,
    });

    const total = executions.length;
    const completed = executions.filter(e => e.status === 'completed').length;
    const failed = executions.filter(e => e.status === 'failed').length;
    const pending = executions.filter(e => ['pending', 'in_progress'].includes(e.status)).length;

    const durations = executions
      .filter(e => e.endedAt)
      .map(e => (e.endedAt!.getTime() - e.startedAt.getTime()) / 1000);

    const avgDuration = durations.length > 0
      ? durations.reduce((a, b) => a + b, 0) / durations.length
      : 0;

    return {
      totalExecutions: total,
      completed,
      failed,
      pending,
      successRate: total > 0 ? Math.round((completed / total) * 1000) / 10 : 0,
      averageDuration: Math.round(avgDuration * 10) / 10,
      minDuration: durations.length > 0 ? Math.round(Math.min(...durations) * 10) / 10 : 0,
      maxDuration: durations.length > 0 ? Math.round(Math.max(...durations) * 10) / 10 : 0,
    };
  }
}

export const analyticsService = new AnalyticsService();
export default analyticsService;