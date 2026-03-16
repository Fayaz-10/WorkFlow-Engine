import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';

export const validateBody = <T extends z.ZodSchema>(schema: T) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const validated = schema.parse(req.body);
      req.body = validated;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
        }));
        
        res.status(400).json({
          success: false,
          message: 'Validation failed',
          error: 'VALIDATION_ERROR',
          errors,
        });
        return;
      }
      next(error);
    }
  };
};

export const validateParams = <T extends z.ZodSchema>(schema: T) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const validated = schema.parse(req.params);
      req.params = validated as typeof req.params;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map(err => ({
          field: `params.${err.path.join('.')}`,
          message: err.message,
        }));
        
        res.status(400).json({
          success: false,
          message: 'Invalid URL parameters',
          error: 'INVALID_PARAMS',
          errors,
        });
        return;
      }
      next(error);
    }
  };
};

export const validateQuery = <T extends z.ZodSchema>(schema: T) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const validated = schema.parse(req.query);
      req.query = validated as Record<string, unknown> as typeof req.query;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map(err => ({
          field: `query.${err.path.join('.')}`,
          message: err.message,
        }));
        
        res.status(400).json({
          success: false,
          message: 'Invalid query parameters',
          error: 'INVALID_QUERY',
          errors,
        });
        return;
      }
      next(error);
    }
  };
};

export const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name too long'),
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100, 'Password too long'),
  role: z.enum(['admin', 'user']).optional(),
});

export const createWorkflowSchema = z.object({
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
  })).optional().default([]),
});

export const updateWorkflowSchema = z.object({
  name: z.string().min(1, 'Workflow name is required').max(100, 'Name must be less than 100 characters').optional(),
  description: z.string().max(500, 'Description must be less than 500 characters').optional(),
  isActive: z.boolean().optional(),
  inputSchema: z.array(z.object({
    name: z.string().min(1, 'Field name is required'),
    type: z.enum(['string', 'number', 'boolean', 'enum']),
    required: z.boolean(),
    allowed_values: z.array(z.string()).optional(),
    default_value: z.union([z.string(), z.number(), z.boolean()]).optional(),
    description: z.string().optional(),
  })).optional(),
  startStepId: z.string().uuid('Invalid step ID format').optional().nullable(),
  triggerType: z.enum(['manual', 'webhook', 'schedule', 'event']).optional(),
  steps: z.array(z.object({
    name: z.string().min(1, 'Step name is required').max(100),
    stepType: z.enum(['task', 'approval', 'notification']),
    order: z.number().int().min(0),
    config: z.record(z.any()).optional(),
  })).optional(),
});

export const workflowIdSchema = z.object({
  id: z.string().uuid('Invalid workflow ID format'),
});

export const createStepSchema = z.object({
  name: z.string().min(1, 'Step name is required').max(100, 'Step name too long'),
  stepType: z.enum(['task', 'approval', 'notification'], {
    errorMap: () => ({ message: 'Step type must be: task, approval, or notification' }),
  }),
  order: z.number().int().min(0, 'Order must be 0 or greater').optional().default(0),
  metadata: z.record(z.any()).optional(),
});

export const updateStepSchema = z.object({
  name: z.string().min(1, 'Step name is required').max(100).optional(),
  stepType: z.enum(['task', 'approval', 'notification']).optional(),
  order: z.number().int().min(0).optional(),
  metadata: z.record(z.any()).optional(),
});

export const stepIdSchema = z.object({
  id: z.string().uuid('Invalid step ID format'),
});

export const createRuleSchema = z.object({
  condition: z.string().min(1, 'Rule condition is required').max(1000, 'Condition too long'),
  nextStepId: z.string().uuid('Invalid next step ID format').nullable().optional(),
  priority: z.number().int().min(0).max(1000).optional().default(0),
});

export const updateRuleSchema = z.object({
  condition: z.string().min(1, 'Rule condition is required').max(1000).optional(),
  nextStepId: z.string().uuid('Invalid next step ID format').nullable().optional(),
  priority: z.number().int().min(0).max(1000).optional(),
});

export const ruleIdSchema = z.object({
  id: z.string().uuid('Invalid rule ID format'),
});

export const executeWorkflowSchema = z.record(z.any()).or(z.object({}).strict());

export const executionIdSchema = z.object({
  id: z.string().uuid('Invalid execution ID format'),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const statusQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: z.enum(['pending', 'in_progress', 'waiting_approval', 'completed', 'failed', 'canceled']).optional(),
});

export default {
  validateBody,
  validateParams,
  validateQuery,
  loginSchema,
  registerSchema,
  createWorkflowSchema,
  updateWorkflowSchema,
  workflowIdSchema,
  createStepSchema,
  updateStepSchema,
  stepIdSchema,
  createRuleSchema,
  updateRuleSchema,
  ruleIdSchema,
  executeWorkflowSchema,
  executionIdSchema,
  paginationSchema,
  statusQuerySchema,
};
