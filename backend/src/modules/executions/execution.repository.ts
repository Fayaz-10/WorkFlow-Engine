import prisma from '../../config/db';

export class ExecutionRepository {
  async findAll(page: number = 1, limit: number = 20, status?: string, workflowId?: string) {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (status) where.status = status;
    if (workflowId) where.workflowId = workflowId;

    const [executions, total] = await Promise.all([
      prisma.execution.findMany({
        where,
        skip,
        take: limit,
        orderBy: { startedAt: 'desc' },
        include: {
          workflow: {
            select: { id: true, name: true },
          },
        },
      }),
      prisma.execution.count({ where }),
    ]);

    return { executions, total };
  }

  async findById(id: string) {
    return prisma.execution.findUnique({
      where: { id },
      include: {
        workflow: {
          include: {
            steps: {
              orderBy: { order: 'asc' },
              include: {
                rules: {
                  orderBy: { priority: 'asc' },
                },
              },
            },
          },
        },
        logs: {
          orderBy: { createdAt: 'asc' },
        },
        steps: {
          orderBy: { stepOrder: 'asc' },
        },
      },
    });
  }

  async create(data: {
    workflowId: string;
    workflowVersion: number;
    data: unknown;
    triggeredBy: string;
    currentStepId?: string;
    status?: string;
  }) {
    return prisma.execution.create({
      data: {
        workflowId: data.workflowId,
        workflowVersion: data.workflowVersion,
        data: data.data as any,
        triggeredBy: data.triggeredBy,
        currentStepId: data.currentStepId,
        status: (data.status || 'pending') as any,
        retries: 0,
      },
    });
  }

  async update(id: string, data: {
    status?: string;
    data?: unknown;
    currentStepId?: string | null;
    retries?: number;
    endedAt?: Date;
  }) {
    return prisma.execution.update({
      where: { id },
      data: {
        status: data.status as any,
        data: data.data as any,
        currentStepId: data.currentStepId,
        retries: data.retries,
        endedAt: data.endedAt,
      },
    });
  }

  async addLog(executionId: string, data: {
    stepId?: string;
    stepName?: string;
    eventType: string;
    message: string;
    metadata?: unknown;
    status: string;
  }) {
    return prisma.executionLog.create({
      data: {
        executionId,
        stepId: data.stepId,
        stepName: data.stepName,
        eventType: data.eventType as any,
        message: data.message,
        metadata: data.metadata as any,
        status: data.status as any,
      },
    });
  }

  async getLogs(executionId: string) {
    return prisma.executionLog.findMany({
      where: { executionId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async createStep(data: {
    executionId: string;
    stepId: string;
    stepName: string;
    stepType: string;
    stepOrder: number;
    input?: unknown;
  }) {
    return prisma.executionStep.create({
      data: {
        executionId: data.executionId,
        stepId: data.stepId,
        stepName: data.stepName,
        stepType: data.stepType as any,
        stepOrder: data.stepOrder,
        input: data.input as any || {},
        status: 'pending',
      },
    });
  }

  async updateStep(id: string, data: {
    status?: string;
    output?: unknown;
    errorMessage?: string;
    startedAt?: Date;
    completedAt?: Date;
  }) {
    return prisma.executionStep.update({
      where: { id },
      data: {
        status: data.status as any,
        output: data.output as any,
        errorMessage: data.errorMessage,
        startedAt: data.startedAt,
        completedAt: data.completedAt,
      },
    });
  }

  async getSteps(executionId: string) {
    return prisma.executionStep.findMany({
      where: { executionId },
      orderBy: { stepOrder: 'asc' },
    });
  }
}

export default new ExecutionRepository();
