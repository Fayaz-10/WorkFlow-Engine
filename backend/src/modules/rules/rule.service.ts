import { RuleRepository } from './rule.repository';
import { StepRepository } from '../steps/step.repository';
import { NotFoundError, ValidationError } from '../../utils/app-error';
import { Rule } from '@prisma/client';
import { APP_CONSTANTS } from '../../constants/app.constants';

export class RuleService {
  private ruleRepository: RuleRepository;
  private stepRepository: StepRepository;

  constructor() {
    this.ruleRepository = new RuleRepository();
    this.stepRepository = new StepRepository();
  }

  async findByStepId(stepId: string) {
    const step = await this.stepRepository.findById(stepId);
    if (!step) {
      throw new NotFoundError('Step not found');
    }
    return this.ruleRepository.findByStepId(stepId);
  }

  async findById(id: string) {
    const rule = await this.ruleRepository.findById(id);
    if (!rule) {
      throw new NotFoundError('Rule not found');
    }
    return rule;
  }

  async create(data: {
    stepId: string;
    condition: string;
    nextStepId?: string;
    priority?: number;
  }) {
    const step = await this.stepRepository.findById(data.stepId);
    if (!step) {
      throw new NotFoundError('Step not found');
    }

    this.validateCondition(data.condition);

    const priority = data.priority ?? (await this.ruleRepository.getMaxPriority(data.stepId)) + 1;

    return this.ruleRepository.create({
      stepId: data.stepId,
      condition: data.condition,
      nextStepId: data.nextStepId,
      priority,
    });
  }

  async update(id: string, data: {
    condition?: string;
    nextStepId?: string;
    priority?: number;
  }) {
    const rule = await this.ruleRepository.findById(id);
    if (!rule) {
      throw new NotFoundError('Rule not found');
    }

    if (data.condition) {
      this.validateCondition(data.condition);
    }

    return this.ruleRepository.update(id, data as Partial<Pick<Rule, 'condition' | 'nextStepId' | 'priority'>>);
  }

  async delete(id: string) {
    const rule = await this.ruleRepository.findById(id);
    if (!rule) {
      throw new NotFoundError('Rule not found');
    }
    await this.ruleRepository.delete(id);
  }

  private validateCondition(condition: string) {
    if (!condition || condition.trim().length === 0) {
      throw new ValidationError('Condition is required');
    }

    const hasValidOperators = APP_CONSTANTS.RULE_ENGINE.OPERATORS.some(op => 
      condition.includes(op)
    );
    
    const hasValidFunctions = APP_CONSTANTS.RULE_ENGINE.FUNCTIONS.some(fn => 
      condition.includes(fn + '(')
    );

    const isDefault = condition.trim().toUpperCase() === APP_CONSTANTS.RULE_ENGINE.DEFAULT_KEYWORD;

    if (!hasValidOperators && !hasValidFunctions && !isDefault) {
      throw new ValidationError('Invalid condition: must contain valid operators or functions');
    }
  }
}

export default new RuleService();
