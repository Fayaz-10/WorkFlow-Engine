import { ExecutionRepository } from './execution.repository';
import { WorkflowRepository } from '../workflows/workflow.repository';
import { NotFoundError, ValidationError, ConflictError } from '../../utils/app-error';
import { APP_CONSTANTS } from '../../constants/app.constants';
import { InputSchema, WorkflowData } from '../../types/workflow.types';
import { validateInput, getDefaultValues } from '../../engines/schema-validator';
import { findNextStep } from '../../engines/rule-engine';
import prisma from '../../config/db';

export class ExecutionService {
  private executionRepository: ExecutionRepository;
  private workflowRepository: WorkflowRepository;

  constructor() {
    this.executionRepository = new ExecutionRepository();
    this.workflowRepository = new WorkflowRepository();
  }

  private async getOrCreateSystemUser(): Promise<string> {
    let systemUser = await prisma.user.findFirst({
      where: { email: 'system@flowforge.local' },
    });
    
    if (!systemUser) {
      systemUser = await prisma.user.create({
        data: {
          name: 'System',
          email: 'system@flowforge.local',
          passwordHash: '$2a$10$system', // dummy hash
        },
      });
    }
    
    return systemUser.id;
  }

  async findAll(page: number = 1, limit: number = 20, status?: string) {
    return this.executionRepository.findAll(page, limit, status);
  }

  async findById(id: string) {
    const execution = await this.executionRepository.findById(id);
    if (!execution) {
      throw new NotFoundError('Execution not found');
    }
    return execution;
  }

  async execute(workflowId: string, data: WorkflowData, userId: string) {
    console.log('[ExecutionService] Starting execution for workflow:', workflowId);
    console.log('[ExecutionService] Input data:', data);
    console.log('[ExecutionService] User ID:', userId);

    const workflow = await this.workflowRepository.findById(workflowId);
    if (!workflow) {
      throw new NotFoundError(`Workflow with ID ${workflowId} not found`);
    }

    console.log('[ExecutionService] Workflow found:', workflow.name, 'isActive:', workflow.isActive, 'version:', workflow.version);

    if (!workflow.isActive) {
      throw new ValidationError('Cannot execute inactive workflow');
    }

    // Handle input schema validation safely
    let inputSchema: InputSchema = [];
    if (workflow.inputSchema) {
      try {
        inputSchema = Array.isArray(workflow.inputSchema) 
          ? workflow.inputSchema 
          : typeof workflow.inputSchema === 'string' 
            ? JSON.parse(workflow.inputSchema) 
            : [];
      } catch (e) {
        console.warn('[ExecutionService] Failed to parse inputSchema:', e);
        inputSchema = [];
      }
    }

    console.log('[ExecutionService] Input schema validation:', inputSchema.length, 'fields');

    // Validate input against schema (skip if schema is empty)
    if (inputSchema.length > 0) {
      const defaultValues = getDefaultValues(inputSchema);
      const mergedData = { ...defaultValues, ...data };
      validateInput(mergedData, inputSchema);
    }

    // Get or create system user for triggeredBy
    const actualUserId = await this.getOrCreateSystemUser();

    // Create execution record
    console.log('[ExecutionService] creating execution record...');
    const execution = await this.executionRepository.create({
      workflowId: workflow.id,
      workflowVersion: workflow.version,
      data: data || {},
      currentStepId: workflow.startStepId || undefined,
      triggeredBy: actualUserId,
      status: 'pending',
    });

    console.log('[ExecutionService] execution created:', execution.id);

    await this.executionRepository.addLog(execution.id, {
      eventType: APP_CONSTANTS.AUDIT_EVENTS.EXECUTION_STARTED,
      message: `Execution started for workflow ${workflow.name} (version ${workflow.version})`,
      status: 'info',
    });

    try {
      // Get workflow steps
      const steps = await prisma.step.findMany({
        where: { workflowId: workflow.id },
        orderBy: { order: 'asc' },
        include: { rules: { orderBy: { priority: 'asc' } } },
      });

      console.log('[ExecutionService] Found', steps.length, 'steps to execute');

      // Create execution step records for each step
      for (const step of steps) {
        await this.executionRepository.createStep({
          executionId: execution.id,
          stepId: step.id,
          stepName: step.name,
          stepType: step.stepType,
          stepOrder: step.order,
          input: data || {},
        });
      }

      // Execute each step using rule engine for dynamic routing
      // If startStepId is not set, use the first step by order
      let currentStepId = workflow.startStepId || (steps.length > 0 ? steps[0].id : null);
      let stepExecutionData = { ...data };
      let lastExecutedStepName: string | null = null;

      console.log('[ExecutionService] Starting execution with data:', JSON.stringify(stepExecutionData));
      console.log('[ExecutionService] First step ID:', currentStepId);

      if (!currentStepId) {
        console.log('[ExecutionService] No steps to execute - workflow has no steps');
        await this.executionRepository.addLog(execution.id, {
          eventType: APP_CONSTANTS.AUDIT_EVENTS.EXECUTION_COMPLETED,
          message: 'Workflow has no steps to execute',
          status: 'warning',
        });
        
        await this.executionRepository.update(execution.id, {
          status: 'completed',
          endedAt: new Date(),
        });
        
        return this.findById(execution.id);
      }

      while (currentStepId) {
        // Find the current step in our steps array
        const step = steps.find(s => s.id === currentStepId);
        
        if (!step) {
          console.log('[ExecutionService] No step found for ID:', currentStepId, '- Workflow terminated');
          await this.executionRepository.addLog(execution.id, {
            eventType: APP_CONSTANTS.AUDIT_EVENTS.EXECUTION_COMPLETED,
            message: `Workflow terminated: Step not found (${currentStepId})`,
            status: 'success',
          });
          break;
        }

        console.log('[ExecutionService] Executing step:', step.name, '(order:', step.order, ')');
        
        // Get the execution step record
        const executionSteps = await prisma.executionStep.findMany({
          where: { executionId: execution.id, stepId: step.id },
        });
        
        if (executionSteps.length === 0) {
          console.warn('[ExecutionService] No execution step found for step:', step.id);
          currentStepId = null;
          break;
        }
        
        const executionStep = executionSteps[0];

        // Update step to running
        await this.executionRepository.updateStep(executionStep.id, {
          status: 'running',
          startedAt: new Date(),
        });

        await this.executionRepository.addLog(execution.id, {
          stepId: step.id,
          stepName: step.name,
          eventType: APP_CONSTANTS.AUDIT_EVENTS.STEP_STARTED,
          message: `Step "${step.name}" started`,
          status: 'info',
        });

        try {
          // Simulate step execution based on step type
          let stepOutput: Record<string, unknown> = {};
          
          switch (step.stepType) {
            case 'task':
              // Execute task step
              stepOutput = { result: `Task "${step.name}" executed successfully`, timestamp: new Date().toISOString() };
              break;
            case 'approval':
              // For approval steps, mark as waiting - STOP execution here
              stepOutput = { result: 'Approval required', timestamp: new Date().toISOString() };
              await this.executionRepository.update(execution.id, { 
                status: 'waiting_approval',
                currentStepId: step.id 
              });
              await this.executionRepository.updateStep(executionStep.id, {
                status: 'running',
                startedAt: new Date(),
                output: stepOutput,
              });
              await this.executionRepository.addLog(execution.id, {
                stepId: step.id,
                stepName: step.name,
                eventType: APP_CONSTANTS.AUDIT_EVENTS.APPROVAL_WAITING,
                message: `Step "${step.name}" requires approval - execution paused`,
                status: 'warning',
              });
              
              console.log('[ExecutionService] Approval step reached - execution paused at step:', step.name);
              
              // Return the execution in waiting_approval status - DO NOT CONTINUE
              return this.findById(execution.id);
            case 'notification':
              // Execute notification step
              stepOutput = { result: `Notification sent for "${step.name}"`, timestamp: new Date().toISOString() };
              break;
          }

          // Update task/notification step to completed
          await this.executionRepository.updateStep(executionStep.id, {
            status: 'completed',
            output: stepOutput,
            completedAt: new Date(),
          });

          await this.executionRepository.addLog(execution.id, {
            stepId: step.id,
            stepName: step.name,
            eventType: APP_CONSTANTS.AUDIT_EVENTS.STEP_COMPLETED,
            message: `Step "${step.name}" completed`,
            status: 'success',
          });

          // Update execution current step
          await this.executionRepository.update(execution.id, {
            currentStepId: step.id,
          });

          // Track the last executed step name
          lastExecutedStepName = step.name;

          // Update execution data with step output (for rule evaluation)
          stepExecutionData = { ...stepExecutionData, ...stepOutput };

          // === RULE ENGINE INTEGRATION ===
          // Determine next step using rules
          const rules = step.rules || [];
          
          console.log('[ExecutionService] Step:', step.name, 'Step type:', step.stepType);
          console.log('[ExecutionService] Current data for evaluation:', JSON.stringify(stepExecutionData));
          console.log('[ExecutionService] Rules found:', rules.length);
          
          if (rules.length > 0) {
            console.log('[ExecutionService] Evaluating', rules.length, 'rules for step:', step.name);
            console.log('[ExecutionService] Rules:', JSON.stringify(rules.map(r => ({ condition: r.condition, nextStepId: r.nextStepId, priority: r.priority }))));
            
            // Log the rules being evaluated
            await this.executionRepository.addLog(execution.id, {
              stepId: step.id,
              stepName: step.name,
              eventType: APP_CONSTANTS.AUDIT_EVENTS.RULE_EVALUATED,
              message: `Evaluating ${rules.length} rule(s) for step "${step.name}"`,
              metadata: {
                rules: rules.map(r => ({
                  id: r.id,
                  condition: r.condition,
                  priority: r.priority,
                  nextStepId: r.nextStepId
                })),
                inputData: stepExecutionData
              },
              status: 'info',
            });

            try {
              const nextStepId = findNextStep(
                rules.map(r => ({
                  id: r.id,
                  condition: r.condition,
                  nextStepId: r.nextStepId,
                  priority: r.priority
                })),
                stepExecutionData as WorkflowData,
                { id: step.id, name: step.name, stepType: step.stepType }
              );

              console.log('[ExecutionService] Rule engine selected next step:', nextStepId);

              // Log the selected next step
              await this.executionRepository.addLog(execution.id, {
                stepId: step.id,
                stepName: step.name,
                eventType: APP_CONSTANTS.AUDIT_EVENTS.RULE_SELECTED,
                message: nextStepId 
                  ? `Rule selected next step: ${steps.find(s => s.id === nextStepId)?.name || nextStepId}`
                  : 'Workflow terminated (no next step)',
                metadata: {
                  nextStepId,
                  nextStepName: nextStepId ? steps.find(s => s.id === nextStepId)?.name : null
                },
                status: 'info',
              });

              currentStepId = nextStepId;
            } catch (ruleError: any) {
              console.warn('[ExecutionService] Rule evaluation error:', ruleError.message);
              
              // Check if there's a DEFAULT rule as fallback
              const defaultRule = rules.find(r => 
                r.condition.trim().toUpperCase() === APP_CONSTANTS.RULE_ENGINE.DEFAULT_KEYWORD
              );
              
              if (defaultRule) {
                currentStepId = defaultRule.nextStepId;
                await this.executionRepository.addLog(execution.id, {
                  stepId: step.id,
                  stepName: step.name,
                  eventType: APP_CONSTANTS.AUDIT_EVENTS.RULE_SELECTED,
                  message: `DEFAULT rule selected: ${currentStepId ? steps.find(s => s.id === currentStepId)?.name : 'terminate workflow'}`,
                  metadata: { nextStepId: currentStepId, fallback: true },
                  status: 'info',
                });
              } else {
                // No matching rule and no DEFAULT - terminate workflow
                currentStepId = null;
                await this.executionRepository.addLog(execution.id, {
                  stepId: step.id,
                  stepName: step.name,
                  eventType: APP_CONSTANTS.AUDIT_EVENTS.EXECUTION_COMPLETED,
                  message: `Workflow completed: No matching rule and no DEFAULT rule`,
                  status: 'warning',
                });
              }
            }
          } else {
            // No rules defined - use default sequential execution (backward compatibility)
            console.log('[ExecutionService] No rules for step:', step.name, '- using sequential execution');
            
            // Find next step by order
            const currentIndex = steps.findIndex(s => s.id === step.id);
            const nextStep = steps[currentIndex + 1];
            currentStepId = nextStep ? nextStep.id : null;
            
            await this.executionRepository.addLog(execution.id, {
              stepId: step.id,
              stepName: step.name,
              eventType: APP_CONSTANTS.AUDIT_EVENTS.RULE_SELECTED,
              message: currentStepId 
                ? `Sequential execution: next step is "${nextStep.name}"`
                : 'Sequential execution: no more steps - workflow completed',
              metadata: { mode: 'sequential', nextStepId: currentStepId },
              status: 'info',
            });
          }

        } catch (stepError: any) {
          console.error('[ExecutionService] Step execution failed:', stepError);
          
          // Update step to failed
          await this.executionRepository.updateStep(executionStep.id, {
            status: 'failed',
            errorMessage: stepError.message || 'Step execution failed',
            completedAt: new Date(),
          });

          await this.executionRepository.addLog(execution.id, {
            stepId: step.id,
            stepName: step.name,
            eventType: APP_CONSTANTS.AUDIT_EVENTS.STEP_FAILED,
            message: `Step "${step.name}" failed: ${stepError.message}`,
            status: 'error',
          });

          // Mark execution as failed
          await this.executionRepository.update(execution.id, {
            status: 'failed',
            endedAt: new Date(),
          });

          await this.executionRepository.addLog(execution.id, {
            eventType: APP_CONSTANTS.AUDIT_EVENTS.EXECUTION_FAILED,
            message: `Execution failed at step "${step.name}": ${stepError.message}`,
            status: 'error',
          });

          // Return the failed execution
          return this.findById(execution.id);
        }
      }

      // Workflow execution completed (either all steps done or terminated)
      await this.executionRepository.update(execution.id, {
        status: 'completed',
        endedAt: new Date(),
      });

      await this.executionRepository.addLog(execution.id, {
        eventType: APP_CONSTANTS.AUDIT_EVENTS.EXECUTION_COMPLETED,
        message: currentStepId 
          ? `Execution completed successfully for workflow ${workflow.name}`
          : `Workflow terminated after step "${lastExecutedStepName || 'unknown'}"`,
        status: 'success',
      });

      return this.findById(execution.id);
    } catch (error: any) {
      console.error('[ExecutionService] execution start failed:', error.message);
      console.error('[ExecutionService] Execution error stack:', error.stack);
      
      // Mark execution as failed
      try {
        await this.executionRepository.update(execution.id, {
          status: 'failed',
          endedAt: new Date(),
        });

        await this.executionRepository.addLog(execution.id, {
          eventType: APP_CONSTANTS.AUDIT_EVENTS.EXECUTION_FAILED,
          message: `Execution failed: ${error.message}`,
          status: 'error',
        });
      } catch (updateError) {
        console.error('[ExecutionService] Failed to update execution status:', updateError);
      }

      throw error;
    }
  }

  async cancel(id: string) {
    console.log('[ExecutionService] cancel requested for execution:', id);
    const execution = await this.executionRepository.findById(id);
    if (!execution) {
      throw new NotFoundError('Execution not found');
    }

    const terminalStatuses = ['completed', 'failed', 'canceled'];
    if (terminalStatuses.includes(execution.status)) {
      throw new ConflictError(APP_CONSTANTS.ERROR_MESSAGES.CANNOT_CANCEL_EXECUTION);
    }

    const updated = await this.executionRepository.update(id, {
      status: 'canceled',
      endedAt: new Date(),
    });

    await this.executionRepository.addLog(id, {
      eventType: APP_CONSTANTS.AUDIT_EVENTS.EXECUTION_CANCELED,
      message: 'Execution was canceled by user',
      status: 'warning',
    });

    console.log('[ExecutionService] execution canceled, status updated to canceled');
    return updated;
  }

  async retry(id: string) {
    console.log('[ExecutionService] retry requested for execution:', id);
    const execution = await this.executionRepository.findById(id);
    if (!execution) {
      throw new NotFoundError('Execution not found');
    }

    if (execution.status !== 'failed') {
      throw new ConflictError(APP_CONSTANTS.ERROR_MESSAGES.CANNOT_RETRY_EXECUTION);
    }

    if (execution.retries >= APP_CONSTANTS.EXECUTION.MAX_RETRIES) {
      throw new ConflictError(APP_CONSTANTS.ERROR_MESSAGES.MAX_RETRIES_EXCEEDED);
    }

    const workflow = await this.workflowRepository.findById(execution.workflowId);
    
    const updated = await this.executionRepository.update(id, {
      status: 'pending',
      retries: execution.retries + 1,
      currentStepId: workflow?.startStepId || undefined,
    });

    await this.executionRepository.addLog(id, {
      eventType: APP_CONSTANTS.AUDIT_EVENTS.RETRY_STARTED,
      message: `Execution retry started (attempt ${execution.retries + 1})`,
      status: 'info',
    });

    console.log('[ExecutionService] execution retry started, attempt:', execution.retries + 1);
    return updated;
  }

  async approve(id: string) {
    console.log('[ExecutionService] approve requested for execution:', id);
    const execution = await this.executionRepository.findById(id);
    if (!execution) {
      throw new NotFoundError('Execution not found');
    }

    if (execution.status !== 'waiting_approval') {
      throw new ValidationError('Execution is not waiting for approval');
    }

    // Update execution to continue (set back to in_progress)
    const updated = await this.executionRepository.update(id, {
      status: 'in_progress',
    });

    await this.executionRepository.addLog(id, {
      stepId: execution.currentStepId || undefined,
      eventType: APP_CONSTANTS.AUDIT_EVENTS.APPROVAL_APPROVED,
      message: 'Step approved - execution resumed',
      status: 'success',
    });

    console.log('[ExecutionService] execution approved, status updated to in_progress');
    return updated;
  }

  async reject(id: string) {
    console.log('[ExecutionService] reject requested for execution:', id);
    const execution = await this.executionRepository.findById(id);
    if (!execution) {
      throw new NotFoundError('Execution not found');
    }

    if (execution.status !== 'waiting_approval') {
      throw new ValidationError('Execution is not waiting for approval');
    }

    const updated = await this.executionRepository.update(id, {
      status: 'failed',
      endedAt: new Date(),
    });

    await this.executionRepository.addLog(id, {
      stepId: execution.currentStepId || undefined,
      eventType: APP_CONSTANTS.AUDIT_EVENTS.APPROVAL_REJECTED,
      message: 'Step rejected - execution terminated',
      status: 'error',
    });

    console.log('[ExecutionService] execution rejected, status updated to failed');
    return updated;
  }
}

export default new ExecutionService();
