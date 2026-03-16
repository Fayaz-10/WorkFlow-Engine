import prisma from '../config/db';

export class WorkflowVersioning {
  async createVersion(workflowId: string) {
    const currentWorkflow = await prisma.workflow.findUnique({
      where: { id: workflowId },
      include: {
        steps: {
          include: {
            rules: true,
          },
        },
      },
    });

    if (!currentWorkflow) {
      throw new Error('Workflow not found');
    }

    const newVersion = currentWorkflow.version + 1;

    const newWorkflow = await prisma.workflow.create({
      data: {
        name: currentWorkflow.name,
        description: currentWorkflow.description,
        version: newVersion,
        isActive: false,
        inputSchema: currentWorkflow.inputSchema as any,
        startStepId: currentWorkflow.startStepId,
      },
    });

    const stepIdMap = new Map<string, string>();

    for (const step of currentWorkflow.steps) {
      const stepConfig = (step as any).config || {};
      const newStep = await prisma.step.create({
        data: {
          workflowId: newWorkflow.id,
          name: step.name,
          stepType: step.stepType,
          order: step.order,
          // @ts-ignore - config field exists in schema
          config: stepConfig,
        },
      });
      stepIdMap.set(step.id, newStep.id);
    }

    for (const step of currentWorkflow.steps) {
      const newStepId = stepIdMap.get(step.id);
      if (!newStepId) continue;

      for (const rule of step.rules) {
        await prisma.rule.create({
          data: {
            stepId: newStepId,
            condition: rule.condition,
            nextStepId: rule.nextStepId ? stepIdMap.get(rule.nextStepId) || null : null,
            priority: rule.priority,
          },
        });
      }
    }

    if (currentWorkflow.startStepId) {
      const newStartStepId = stepIdMap.get(currentWorkflow.startStepId);
      if (newStartStepId) {
        await prisma.workflow.update({
          where: { id: newWorkflow.id },
          data: { startStepId: newStartStepId },
        });
      }
    }

    return newWorkflow;
  }

  async getVersion(workflowId: string, version: number) {
    return prisma.workflow.findFirst({
      where: {
        id: workflowId,
        version,
      },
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

  async getAllVersions(workflowId: string) {
    return prisma.workflow.findMany({
      where: { id: workflowId },
      orderBy: { version: 'desc' },
      select: {
        id: true,
        name: true,
        description: true,
        version: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        inputSchema: true,
        startStepId: true,
      },
    });
  }

  async setActiveVersion(workflowId: string, version: number): Promise<void> {
    await prisma.workflow.updateMany({
      where: { id: workflowId },
      data: { isActive: false },
    });

    const targetVersion = await prisma.workflow.findFirst({
      where: { id: workflowId, version },
    });

    if (!targetVersion) {
      throw new Error('Version not found');
    }

    await prisma.workflow.update({
      where: { id: targetVersion.id },
      data: { isActive: true },
    });
  }
}

export default new WorkflowVersioning();
