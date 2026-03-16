import { ExecutionRepository } from '../modules/executions/execution.repository';
import { WorkflowRepository } from '../modules/workflows/workflow.repository';
import { APP_CONSTANTS } from '../constants/app.constants';
import { findNextStep } from './rule-engine';
import { StepMetadata, WorkflowData } from '../types/workflow.types';
import logger from '../utils/logger';

interface WorkflowWithSteps {
  id: string;
  name: string;
  version: number;
  startStepId: string | null;
  steps: {
    id: string;
    name: string;
    stepType: string;
    order: number;
    metadata: unknown;
    rules: {
      id: string;
      condition: string;
      nextStepId: string | null;
      priority: number;
    }[];
  }[];
}

export class ExecutionEngine {
  private executionRepository: ExecutionRepository;
  private workflowRepository: WorkflowRepository;

  constructor() {
    this.executionRepository = new ExecutionRepository();
    this.workflowRepository = new WorkflowRepository();
  }

  async runExecution(executionId: string): Promise<void> {
    const execution = await this.executionRepository.findById(executionId);
    if (!execution) {
      throw new Error('Execution not found');
    }

    const workflow = await this.workflowRepository.findById(execution.workflowId) as WorkflowWithSteps | null;
    if (!workflow) {
      throw new Error('Workflow not found');
    }

    let currentStepId = execution.currentStepId;
    let iterations = 0;
    const maxIterations = APP_CONSTANTS.EXECUTION.MAX_ITERATIONS;

    await this.executionRepository.update(executionId, {
      status: 'in_progress',
    });

    while (currentStepId && iterations < maxIterations) {
      iterations++;

      const step = workflow.steps.find(s => s.id === currentStepId);
      if (!step) {
        await this.failExecution(executionId, `Step not found: ${currentStepId}`);
        return;
      }

      await this.executeStep(execution, workflow, step);

      const executionUpdated = await this.executionRepository.findById(executionId);
      
      if (!executionUpdated) {
        return;
      }

      if (executionUpdated.status === 'waiting_approval') {
        logger.info('Execution paused for approval', { executionId, stepId: currentStepId });
        return;
      }

      if (executionUpdated.status === 'canceled') {
        logger.info('Execution was canceled', { executionId });
        return;
      }

      const rules = step.rules;
      try {
        currentStepId = findNextStep(rules, execution.data as WorkflowData, {
          id: step.id,
          name: step.name,
          stepType: step.stepType,
        });

        await this.executionRepository.update(executionId, {
          currentStepId,
        });
      } catch (error) {
        await this.failExecution(executionId, `No matching rule: ${error}`);
        return;
      }
    }

    if (iterations >= maxIterations) {
      await this.failExecution(executionId, 'Maximum iterations exceeded');
      return;
    }

    await this.executionRepository.update(executionId, {
      status: 'completed',
      endedAt: new Date(),
    });

    await this.executionRepository.addLog(executionId, {
      eventType: APP_CONSTANTS.AUDIT_EVENTS.EXECUTION_COMPLETED,
      message: 'Execution completed successfully',
      status: 'success',
    });
  }

  private async executeStep(execution: any, workflow: WorkflowWithSteps, step: any): Promise<void> {
    const metadata = step.metadata as StepMetadata;

    await this.executionRepository.addLog(execution.id, {
      stepId: step.id,
      stepName: step.name,
      eventType: APP_CONSTANTS.AUDIT_EVENTS.STEP_STARTED,
      message: `Starting step: ${step.name}`,
      status: 'info',
    });

    switch (step.stepType) {
      case 'task':
        await this.executeTaskStep(execution, step, metadata);
        break;
      case 'approval':
        await this.executeApprovalStep(execution, step, metadata);
        break;
      case 'notification':
        await this.executeNotificationStep(execution, step, metadata);
        break;
    }
  }

  private async executeTaskStep(
    execution: any,
    step: any,
    metadata: StepMetadata
  ): Promise<void> {
    if (metadata.simulate_failure) {
      await this.executionRepository.addLog(execution.id, {
        stepId: step.id,
        stepName: step.name,
        eventType: APP_CONSTANTS.AUDIT_EVENTS.STEP_FAILED,
        message: `Task failed (simulated): ${metadata.instructions || 'No instructions'}`,
        status: 'error',
      });

      await this.executionRepository.update(execution.id, {
        status: 'failed',
        endedAt: new Date(),
      });
      return;
    }

    if (metadata.simulated_duration_ms) {
      await new Promise(resolve => setTimeout(resolve, metadata.simulated_duration_ms));
    }

    const autoComplete = metadata.auto_complete ?? true;

    if (!autoComplete) {
      await this.executionRepository.addLog(execution.id, {
        stepId: step.id,
        stepName: step.name,
        eventType: APP_CONSTANTS.AUDIT_EVENTS.STEP_COMPLETED,
        message: `Task requires manual completion: ${metadata.instructions || 'No instructions'}`,
        status: 'warning',
      });
      return;
    }

    await this.executionRepository.addLog(execution.id, {
      stepId: step.id,
      stepName: step.name,
      eventType: APP_CONSTANTS.AUDIT_EVENTS.STEP_COMPLETED,
      message: `Task completed: ${metadata.instructions || 'No instructions'}`,
      status: 'success',
    });
  }

  private async executeApprovalStep(
    execution: any,
    step: any,
    metadata: StepMetadata
  ): Promise<void> {
    await this.executionRepository.addLog(execution.id, {
      stepId: step.id,
      stepName: step.name,
      eventType: APP_CONSTANTS.AUDIT_EVENTS.APPROVAL_WAITING,
      message: `Approval required: ${metadata.instructions || 'No instructions'}`,
      status: 'warning',
    });

    await this.executionRepository.update(execution.id, {
      status: 'waiting_approval',
      currentStepId: step.id,
    });
  }

  private async executeNotificationStep(
    execution: any,
    step: any,
    metadata: StepMetadata
  ): Promise<void> {
    const channel = metadata.notification_channel || 'ui';
    const message = metadata.notification_message || 'Notification sent';

    await this.executionRepository.addLog(execution.id, {
      stepId: step.id,
      stepName: step.name,
      eventType: APP_CONSTANTS.AUDIT_EVENTS.NOTIFICATION_SENT,
      message: `Notification sent via ${channel}: ${message}`,
      status: 'success',
      metadata: { channel, message },
    });
  }

  private async failExecution(executionId: string, reason: string): Promise<void> {
    await this.executionRepository.update(executionId, {
      status: 'failed',
      endedAt: new Date(),
    });

    await this.executionRepository.addLog(executionId, {
      eventType: APP_CONSTANTS.AUDIT_EVENTS.EXECUTION_FAILED,
      message: `Execution failed: ${reason}`,
      status: 'error',
    });
  }
}

export default new ExecutionEngine();
