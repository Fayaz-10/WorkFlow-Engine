import prisma from '../../config/db';

export class WorkflowRepository {
  async findAll(page: number = 1, limit: number = 20, isActive?: boolean) {
    const skip = (page - 1) * limit;
    const where = isActive !== undefined ? { isActive } : {};

    const [workflows, total] = await Promise.all([
      prisma.workflow.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          steps: {
            orderBy: { order: 'asc' },
          },
          _count: {
            select: { executions: true },
          },
        },
      }),
      prisma.workflow.count({ where }),
    ]);

    return { workflows, total };
  }

  async findById(id: string) {
    return prisma.workflow.findUnique({
      where: { id },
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
    });
  }

  async create(data: {
    name: string;
    description?: string;
    inputSchema?: unknown;
    startStepId?: string;
    isActive?: boolean;
    triggerType?: string;
  }) {
    console.log('[WorkflowRepository] Creating workflow with:', JSON.stringify(data, null, 2));
    try {
      const result = await prisma.workflow.create({
        data: {
          name: data.name,
          description: data.description,
          inputSchema: data.inputSchema as any,
          startStepId: data.startStepId,
          isActive: data.isActive ?? true,
          // @ts-ignore - triggerType field exists in schema but not in generated types
          triggerType: data.triggerType || 'manual',
        },
      });
      console.log('[WorkflowRepository] Workflow created:', result.id);
      return result;
    } catch (error: any) {
      console.error('[WorkflowRepository] Error creating workflow:', error);
      console.error('[WorkflowRepository] Error message:', error.message);
      console.error('[WorkflowRepository] Error code:', error.code);
      throw error;
    }
  }

  async update(id: string, data: {
    name?: string;
    description?: string | null;
    inputSchema?: unknown;
    startStepId?: string | null;
    isActive?: boolean;
    triggerType?: string;
  }) {
    return prisma.workflow.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        inputSchema: data.inputSchema as any,
        startStepId: data.startStepId,
        isActive: data.isActive,
        // @ts-ignore - triggerType field exists in schema but not in generated types
        triggerType: data.triggerType,
      },
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.workflow.delete({
      where: { id },
    });
  }

  async getLatestVersion(id: string): Promise<number> {
    const workflow = await prisma.workflow.findUnique({
      where: { id },
      select: { version: true },
    });
    return workflow?.version || 1;
  }

  async createVersion(id: string) {
    const currentVersion = await this.getLatestVersion(id);
    return prisma.workflow.update({
      where: { id },
      data: {
        version: currentVersion + 1,
      },
    });
  }
}

export default new WorkflowRepository();
