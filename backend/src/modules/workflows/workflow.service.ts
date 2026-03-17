import { WorkflowRepository } from './workflow.repository';
import { NotFoundError, ValidationError } from '../../utils/app-error';
import { Workflow } from '@prisma/client';
import { InputSchema } from '../../types/workflow.types';
import prisma from '../../config/db';

export class WorkflowService {
  private workflowRepository: WorkflowRepository;

  constructor() {
    this.workflowRepository = new WorkflowRepository();
  }

  async findAll(page: number = 1, limit: number = 20, isActive?: boolean) {
    return this.workflowRepository.findAll(page, limit, isActive);
  }

  async findById(id: string) {
    const workflow = await this.workflowRepository.findById(id);
    if (!workflow) {
      throw new NotFoundError('Workflow not found');
    }
    return workflow;
  }

  async create(data: {
    name: string;
    description?: string;
    inputSchema?: InputSchema;
    startStepId?: string;
    isActive?: boolean;
    triggerType?: string;
    steps?: Array<{
      name: string;
      stepType: string;
      order: number;
      config?: Record<string, any>;
      rules?: Array<{
        condition: string;
        nextStepId: string | null;
        priority: number;
      }>;
    }>;
  }) {
    console.log('[WorkflowService] Creating workflow with data:', JSON.stringify(data, null, 2));
    
    // Validate name is provided
    if (!data.name || data.name.trim().length === 0) {
      throw new ValidationError('Workflow name is required');
    }
    
    // Validate and normalize inputSchema
    const normalizedInputSchema = data.inputSchema || [];
    this.validateInputSchema(normalizedInputSchema);
    
    // Validate triggerType against valid enum values
    const validTriggerTypes = ['manual', 'webhook', 'schedule', 'event'];
    const normalizedTriggerType = data.triggerType?.toLowerCase();
    if (normalizedTriggerType && !validTriggerTypes.includes(normalizedTriggerType)) {
      throw new ValidationError(`Invalid trigger type: ${data.triggerType}. Must be one of: ${validTriggerTypes.join(', ')}`);
    }
    
    // Normalize stepType to lowercase to handle any casing variations
    console.log('[WorkflowService] Normalizing steps...');
    const normalizedSteps = data.steps?.map((step, index) => {
      const normalized = {
        ...step,
        stepType: step.stepType?.toLowerCase() || 'task',
      };
      console.log(`[WorkflowService] Step ${index}: ${step.name} -> type: ${normalized.stepType}`);
      return normalized;
    });
    
    // Create workflow with steps
    try {
      const workflow = await this.workflowRepository.create({
        name: data.name.trim(),
        description: data.description,
        inputSchema: normalizedInputSchema,
        startStepId: data.startStepId,
        isActive: data.isActive ?? true,
        triggerType: normalizedTriggerType || 'manual',
      });
      console.log('[WorkflowService] Workflow created with ID:', workflow.id);

      // Create steps if provided
      if (normalizedSteps && normalizedSteps.length > 0) {
        console.log('[WorkflowService] Creating', normalizedSteps.length, 'steps for workflow:', workflow.id);
        
        const { StepRepository } = await import('../steps/step.repository');
        const stepRepository = new StepRepository();
        
        for (const stepData of normalizedSteps) {
          console.log('[WorkflowService] Creating step:', stepData.name, 'type:', stepData.stepType, 'order:', stepData.order);
          
          // Validate step data
          if (!stepData.name || stepData.name.trim().length === 0) {
            throw new ValidationError('Step name is required');
          }
          
          // Validate stepType is valid
          const validStepTypes = ['task', 'approval', 'notification'];
          if (!validStepTypes.includes(stepData.stepType)) {
            throw new ValidationError(`Invalid step type: ${stepData.stepType}. Must be one of: ${validStepTypes.join(', ')}`);
          }
          
          try {
            const createdStep = await stepRepository.create({
              workflowId: workflow.id,
              name: stepData.name.trim(),
              stepType: stepData.stepType as any,
              order: stepData.order,
              config: stepData.config || {},
            });
            
            // Create rules for this step if provided
            if (stepData.rules && stepData.rules.length > 0) {
              console.log('[WorkflowService] Creating', stepData.rules.length, 'rules for step:', stepData.name);
              const { RuleRepository } = await import('../rules/rule.repository');
              const ruleRepository = new RuleRepository();
              
              for (const ruleData of stepData.rules) {
                console.log('[WorkflowService] Creating rule:', ruleData.condition, '-> nextStepId:', ruleData.nextStepId);
                await ruleRepository.create({
                  stepId: createdStep.id,
                  condition: ruleData.condition,
                  nextStepId: ruleData.nextStepId || undefined,
                  priority: ruleData.priority || 0,
                });
              }
            }
          } catch (stepError: any) {
            console.error('[WorkflowService] Error creating step:', stepError.message);
            console.error('[WorkflowService] Step error stack:', stepError.stack);
            throw new ValidationError(`Failed to create step "${stepData.name}": ${stepError.message}`);
          }
        }
        
        // Set first step as start step
        const { StepRepository: SR } = await import('../steps/step.repository');
        const sr = new SR();
        const steps = await sr.findByWorkflowId(workflow.id);
        if (steps.length > 0) {
          await this.workflowRepository.update(workflow.id, { startStepId: steps[0].id });
        }
      } else {
        console.log('[WorkflowService] No steps provided for workflow');
      }

      return this.findById(workflow.id);
    } catch (error: any) {
      console.error('[WorkflowService] Error creating workflow:', error.message);
      console.error('[WorkflowService] Error stack:', error.stack);
      throw error;
    }
  }

  async update(id: string, data: Partial<{
    name: string;
    description: string;
    inputSchema: InputSchema;
    startStepId: string;
    isActive: boolean;
    triggerType: string;
    steps?: Array<{
      name: string;
      stepType: string;
      order: number;
      config?: Record<string, any>;
    }>;
  }>) {
    console.log('[WorkflowService] Updating workflow:', id, 'with data:', JSON.stringify(data, null, 2));
    
    const workflow = await this.workflowRepository.findById(id);
    if (!workflow) {
      throw new NotFoundError('Workflow not found');
    }

    if (data.inputSchema) {
      this.validateInputSchema(data.inputSchema);
    }

    // Validate triggerType if provided
    if (data.triggerType) {
      const validTriggerTypes = ['manual', 'webhook', 'schedule', 'event'];
      const normalizedTriggerType = data.triggerType.toLowerCase();
      if (!validTriggerTypes.includes(normalizedTriggerType)) {
        throw new ValidationError(`Invalid trigger type: ${data.triggerType}. Must be one of: ${validTriggerTypes.join(', ')}`);
      }
      data.triggerType = normalizedTriggerType;
    }

    if (Object.keys(data).some(key => ['name', 'description', 'inputSchema', 'startStepId', 'isActive', 'triggerType'].includes(key))) {
      await this.workflowRepository.createVersion(id);
    }

    // Update workflow properties
    await this.workflowRepository.update(id, {
      name: data.name,
      description: data.description,
      inputSchema: data.inputSchema,
      startStepId: data.startStepId,
      isActive: data.isActive,
      triggerType: data.triggerType,
    });

    // Handle steps update if provided
    if (data.steps && Array.isArray(data.steps)) {
      console.log('[WorkflowService] Updating steps for workflow:', id);
      
      const { StepRepository } = await import('../steps/step.repository');
      const stepRepository = new StepRepository();
      
      // Normalize step types
      const normalizedSteps = data.steps.map(step => ({
        ...step,
        stepType: step.stepType?.toLowerCase() || 'task',
      }));
      
      // Delete existing steps (cascade will handle rules)
      const existingSteps = await stepRepository.findByWorkflowId(id);
      for (const step of existingSteps) {
        await stepRepository.delete(step.id);
      }
      
      // Create new steps with validation
      for (const stepData of normalizedSteps) {
        const validStepTypes = ['task', 'approval', 'notification'];
        if (!validStepTypes.includes(stepData.stepType)) {
          throw new ValidationError(`Invalid step type: ${stepData.stepType}. Must be one of: ${validStepTypes.join(', ')}`);
        }
        
        await stepRepository.create({
          workflowId: id,
          name: stepData.name,
          stepType: stepData.stepType as any,
          order: stepData.order,
          config: stepData.config || {},
        });
      }
      
      // Set first step as start step
      const newSteps = await stepRepository.findByWorkflowId(id);
      if (newSteps.length > 0) {
        await this.workflowRepository.update(id, { startStepId: newSteps[0].id });
      }
    }

    return this.findById(id);
  }

  async delete(id: string, userRole?: string) {
    console.log('[WorkflowService] delete started for workflow:', id, 'userRole:', userRole);
    const workflow = await this.workflowRepository.findById(id);
    if (!workflow) {
      console.log('[WorkflowService] workflow not found:', id);
      throw new NotFoundError('Workflow not found');
    }
    
    console.log('[WorkflowService] workflow found, name:', workflow.name);
    
    // Check if user is admin
    if (userRole !== 'admin') {
      console.log('[WorkflowService] delete blocked - not admin, userRole:', userRole);
      throw new ValidationError('Only admins can delete workflows');
    }
    
    console.log('[WorkflowService] admin check passed');
    
    // Check if there are executions for this workflow
    const executionCount = await prisma.execution.count({
      where: { workflowId: id },
    });
    
    console.log('[WorkflowService] execution count:', executionCount);
    
    if (executionCount > 0) {
      console.log('[WorkflowService] delete blocked because executions exist, count:', executionCount);
      throw new ValidationError('Cannot delete workflow because execution history exists. Archive or deactivate it instead.');
    }
    
    console.log('[WorkflowService] about to delete workflow from DB');
    await this.workflowRepository.delete(id);
    console.log('[WorkflowService] delete completed successfully');
  }

  private validateInputSchema(schema: InputSchema) {
    if (!Array.isArray(schema)) {
      throw new ValidationError('Input schema must be an array');
    }

    const validTypes = ['string', 'number', 'boolean', 'enum'];
    const requiredFields = ['name', 'type', 'required'];

    for (const field of schema) {
      for (const requiredField of requiredFields) {
        if (!(requiredField in field)) {
          throw new ValidationError(`Invalid schema: missing ${requiredField}`);
        }
      }

      if (!validTypes.includes(field.type)) {
        throw new ValidationError(`Invalid type: ${field.type}`);
      }

      if (field.type === 'enum' && (!field.allowed_values || !Array.isArray(field.allowed_values))) {
        throw new ValidationError('Enum type must have allowed_values array');
      }
    }
  }
}

export default new WorkflowService();
