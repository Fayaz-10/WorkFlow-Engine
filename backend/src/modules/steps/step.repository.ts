import prisma from '../../config/db';

export class StepRepository {
  async findAll(workflowId: string) {
    return prisma.step.findMany({
      where: { workflowId },
      orderBy: { order: 'asc' },
      include: {
        rules: {
          orderBy: { priority: 'asc' },
        },
      },
    });
  }

  async findByWorkflowId(workflowId: string) {
    return prisma.step.findMany({
      where: { workflowId },
      orderBy: { order: 'asc' },
      include: {
        rules: {
          orderBy: { priority: 'asc' },
        },
      },
    });
  }

  async findById(id: string) {
    return prisma.step.findUnique({
      where: { id },
      include: {
        rules: {
          orderBy: { priority: 'asc' },
        },
        workflow: true,
      },
    });
  }

  async create(data: {
    workflowId: string;
    name: string;
    stepType: 'task' | 'approval' | 'notification';
    order: number;
    config?: unknown;
  }) {
    console.log('[StepRepository] Creating step with data:', JSON.stringify(data, null, 2));
    try {
      const stepConfig = data.config || {};
      console.log('[StepRepository] Step config being saved:', JSON.stringify(stepConfig));
      const result = await prisma.step.create({
        data: {
          workflowId: data.workflowId,
          name: data.name,
          stepType: data.stepType,
          order: data.order,
          // @ts-ignore - config field exists in schema but not in generated types
          config: stepConfig,
        },
      });
      console.log('[StepRepository] Step created successfully:', result.id);
      return result;
    } catch (error: any) {
      console.error('[StepRepository] Error creating step:', error);
      console.error('[StepRepository] Error message:', error.message);
      console.error('[StepRepository] Error code:', error.code);
      throw error;
    }
  }

  async update(id: string, data: {
    name?: string;
    stepType?: 'task' | 'approval' | 'notification';
    order?: number;
    config?: unknown;
  }) {
    console.log('[StepRepository] Updating step:', id, 'with data:', JSON.stringify(data));
    return prisma.step.update({
      where: { id },
      data: {
        name: data.name,
        stepType: data.stepType,
        order: data.order,
        // @ts-ignore - config field exists in schema but not in generated types
        config: data.config,
      },
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.step.delete({
      where: { id },
    });
  }

  async getMaxOrder(workflowId: string): Promise<number> {
    const step = await prisma.step.findFirst({
      where: { workflowId },
      orderBy: { order: 'desc' },
      select: { order: true },
    });
    return step?.order || 0;
  }

  async getRules(stepId: string) {
    return prisma.rule.findMany({
      where: { stepId },
      orderBy: { priority: 'asc' },
    });
  }

  async addRule(data: {
    stepId: string;
    condition: string;
    nextStepId?: string;
    priority: number;
  }) {
    return prisma.rule.create({
      data: {
        stepId: data.stepId,
        condition: data.condition,
        nextStepId: data.nextStepId,
        priority: data.priority,
      },
    });
  }

  async updateRule(id: string, data: {
    condition?: string;
    nextStepId?: string | null;
    priority?: number;
  }) {
    return prisma.rule.update({
      where: { id },
      data: {
        condition: data.condition,
        nextStepId: data.nextStepId,
        priority: data.priority,
      },
    });
  }

  async deleteRule(id: string): Promise<void> {
    await prisma.rule.delete({
      where: { id },
    });
  }
}

export default new StepRepository();
