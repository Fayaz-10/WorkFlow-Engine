import { Router, Request, Response, NextFunction } from 'express';
import { param } from 'express-validator';
import { z } from 'zod';
import WorkflowController from './workflow.controller';
import StepController from '../steps/step.controller';
import ExecutionController from '../executions/execution.controller';
import { authenticate } from '../../middlewares/auth.middleware';
import { validateBody, validateParams } from '../../utils/validation';

const router = Router();

// Validation middlewares
const workflowIdValidation = [
  param('id').isUUID('4').withMessage('Invalid workflow ID format'),
];

const workflowIdParamValidation = validateParams(
  z.object({ id: z.string().uuid('Invalid workflow ID format') })
);

const createValidation = validateBody(
  z.object({
    name: z.string().min(1, 'Workflow name is required').max(100, 'Name must be less than 100 characters'),
    description: z.string().max(500, 'Description must be less than 500 characters').optional(),
    isActive: z.boolean().optional().default(true),
    inputSchema: z.array(z.object({
      name: z.string().min(1, 'Field name is required'),
      type: z.enum(['string', 'number', 'boolean', 'enum']),
      required: z.boolean(),
      allowed_values: z.array(z.string()).optional(),
      default_value: z.union([z.string(), z.number(), z.boolean()]).optional(),
      description: z.string().optional(),
    })).optional().default([]),
    startStepId: z.string().uuid('Invalid step ID format').optional(),
    triggerType: z.enum(['manual', 'webhook', 'schedule', 'event']).optional().default('manual'),
    steps: z.array(z.object({
      name: z.string().min(1, 'Step name is required').max(100),
      stepType: z.enum(['task', 'approval', 'notification']),
      order: z.number().int().min(0),
      config: z.record(z.any()).optional(),
      rules: z.array(z.object({
        condition: z.string(),
        nextStepId: z.string().nullable(),
        priority: z.number().int().min(0).optional().default(0),
      })).optional(),
    })).optional().default([]),
  })
);

const stepCreateValidation = validateBody(
  z.object({
    name: z.string().min(1, 'Step name is required').max(100, 'Step name too long'),
    stepType: z.enum(['task', 'approval', 'notification'], {
      errorMap: () => ({ message: 'Step type must be: task, approval, or notification' }),
    }),
    order: z.number().int().min(0, 'Order must be 0 or greater').optional().default(0),
    metadata: z.record(z.any()).optional(),
  })
);

// ============================================================
// AUTH DISABLED FOR DEVELOPMENT - TODO: Enable for production
// Uncomment the following line to enable authentication:
// router.use(authenticate);
// ============================================================

// Workflow CRUD routes
router.get('/', WorkflowController.findAll);
router.get('/:id', workflowIdValidation, WorkflowController.findById);
router.post('/', createValidation, WorkflowController.create);
router.put('/:id', workflowIdValidation, WorkflowController.update);
router.delete('/:id', workflowIdValidation, WorkflowController.delete);

// Step management routes under workflows (Challenge: /workflows/:workflow_id/steps)
router.get('/:id/steps', workflowIdValidation, StepController.findByWorkflowId);
router.post('/:id/steps', workflowIdValidation, stepCreateValidation, StepController.create);

// Challenge requirement: POST /workflows/:workflow_id/execute
router.post('/:id/execute', workflowIdValidation, ExecutionController.execute);

export default router;
