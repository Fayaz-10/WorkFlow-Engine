import prisma from '../../config/db';

export class AuditRepository {
  async findAll(page: number = 1, limit: number = 20, executionId?: string) {
    const skip = (page - 1) * limit;
    const where = executionId ? { executionId } : {};

    const [logs, total] = await Promise.all([
      prisma.executionLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          execution: {
            select: { id: true, workflowId: true },
          },
          step: {
            select: { id: true, name: true },
          },
        },
      }),
      prisma.executionLog.count({ where }),
    ]);

    return { logs, total };
  }

  async findByExecutionId(executionId: string) {
    return prisma.executionLog.findMany({
      where: { executionId },
      orderBy: { createdAt: 'asc' },
      include: {
        step: {
          select: { id: true, name: true },
        },
      },
    });
  }
}

export default new AuditRepository();
