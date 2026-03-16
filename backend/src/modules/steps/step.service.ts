import { StepRepository } from './step.repository';
import { WorkflowRepository } from '../workflows/workflow.repository';
import { NotFoundError, ValidationError } from '../../utils/app-error';
import { Step } from '@prisma/client';

export class StepService {
  private stepRepository: StepRepository;
  private workflowRepository: WorkflowRepository;

  constructor() {
    this.stepRepository = new StepRepository();
    this.workflowRepository = new WorkflowRepository();
  }

  async findByWorkflowId(workflowId: string) {
    const workflow = await this.workflowRepository.findById(workflowId);
    if (!workflow) {
      throw new NotFoundError('Workflow not found');
    }
    return this.stepRepository.findByWorkflowId(workflowId);
  }

  async findById(id: string) {
    const step = await this.stepRepository.findById(id);
    if (!step) {
      throw new NotFoundError('Step not found');
    }
    return step;
  }

  async create(data: {
    workflowId: string;
    name: string;
    stepType: 'task' | 'approval' | 'notification';
    config?: Record<string, any>;
  }) {
    console.log('[StepService] Creating step with data:', JSON.stringify(data));
    const workflow = await this.workflowRepository.findById(data.workflowId);
    if (!workflow) {
      throw new NotFoundError('Workflow not found');
    }

    this.validateStepType(data.stepType, data.config);

    const maxOrder = await this.stepRepository.getMaxOrder(data.workflowId);

    return this.stepRepository.create({
      workflowId: data.workflowId,
      name: data.name,
      stepType: data.stepType,
      order: maxOrder + 1,
      config: data.config || {},
    });
  }

  async update(id: string, data: {
    name?: string;
    stepType?: 'task' | 'approval' | 'notification';
    order?: number;
    config?: Record<string, any>;
  }) {
    console.log('[StepService] Updating step:', id, 'with data:', JSON.stringify(data));
    const step = await this.stepRepository.findById(id);
    if (!step) {
      throw new NotFoundError('Step not found');
    }

    if (data.stepType) {
      const stepConfig = data.config || (step.config as Record<string, any>) || {};
      this.validateStepType(data.stepType, stepConfig);
    }

    return this.stepRepository.update(id, {
      name: data.name,
      stepType: data.stepType,
      order: data.order,
      config: data.config,
    });
  }

  async delete(id: string) {
    const step = await this.stepRepository.findById(id);
    if (!step) {
      throw new NotFoundError('Step not found');
    }
    await this.stepRepository.delete(id);
  }

  private validateStepType(stepType: string, config?: Record<string, any>) {
    console.log('[StepService] Validating stepType:', stepType, 'config:', JSON.stringify(config));
    const validStepTypes = ['task', 'approval', 'notification'];
    if (!validStepTypes.includes(stepType)) {
      throw new ValidationError(`Invalid step type: ${stepType}. Must be one of: ${validStepTypes.join(', ')}`);
    }

    if (stepType === 'task') {
      if (config?.approval_timeout_hours) {
        throw new ValidationError('Approval timeout is only valid for approval steps');
      }
    }

    if (stepType === 'approval') {
      if (!config?.instructions && !config?.description) {
        console.log('[StepService] Approval step without instructions - allowing for backward compatibility');
      }
    }

    if (stepType === 'notification') {
      if (!config?.notification_channel && !config?.emailTo && !config?.template) {
        console.log('[StepService] Notification step without channel - allowing for backward compatibility');
      }
    }
  }
}

export default new StepService();
