import prisma from '../../config/db';
import { Rule } from '@prisma/client';

export class RuleRepository {
  async findByStepId(stepId: string): Promise<Rule[]> {
    return prisma.rule.findMany({
      where: { stepId },
      orderBy: { priority: 'asc' },
    });
  }

  async findById(id: string): Promise<Rule | null> {
    return prisma.rule.findUnique({
      where: { id },
    });
  }

  async create(data: {
    stepId: string;
    condition: string;
    nextStepId?: string;
    priority: number;
  }): Promise<Rule> {
    return prisma.rule.create({
      data,
    });
  }

  async update(id: string, data: Partial<Pick<Rule, 'condition' | 'nextStepId' | 'priority'>>): Promise<Rule> {
    return prisma.rule.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.rule.delete({
      where: { id },
    });
  }

  async getMaxPriority(stepId: string): Promise<number> {
    const result = await prisma.rule.aggregate({
      where: { stepId },
      _max: { priority: true },
    });
    return result._max.priority || 0;
  }
}

export default new RuleRepository();
