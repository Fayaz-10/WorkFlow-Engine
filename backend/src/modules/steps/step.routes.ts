import { Router } from 'express';
import { body, param } from 'express-validator';
import { z } from 'zod';
import StepController from './step.controller';
import RuleController from '../rules/rule.controller';
import { authenticate } from '../../middlewares/auth.middleware';
import { validateBody, validateParams } from '../../utils/validation';

const router = Router();

// Validation schemas
const createValidation = validateBody(
  z.object({
    name: z.string().min(1, 'Step name is required').max(100, 'Step name too long'),
    stepType: z.enum(['task', 'approval', 'notification'], {
      errorMap: () => ({ message: 'Step type must be: task, approval, or notification' }),
    }),
    order: z.number().int().min(0, 'Order must be 0 or greater').optional().default(0),
    metadata: z.record(z.any()).optional(),
  })
);

const ruleCreateValidation = validateBody(
  z.object({
    condition: z.string().min(1, 'Rule condition is required').max(1000, 'Condition too long'),
    nextStepId: z.string().uuid('Invalid next step ID format').nullable().optional(),
    priority: z.number().int().min(0).max(1000).optional().default(0),
  })
);

const stepIdValidation = [
  param('id').isUUID('4').withMessage('Invalid step ID format'),
];

// ============================================================
// AUTH DISABLED FOR DEVELOPMENT - TODO: Enable for production
// Uncomment the following line to enable authentication:
// router.use(authenticate);
// ============================================================

// Routes for workflow steps (also accessible via /workflows/:workflow_id/steps)
router.get('/workflow/:workflow_id', StepController.findByWorkflowId);
router.post('/workflow/:workflow_id', createValidation, StepController.create);

// Rule management routes (Challenge requirement: /steps/:step_id/rules)
router.get('/:id/rules', stepIdValidation, RuleController.findByStepId);
router.post('/:id/rules', stepIdValidation, ruleCreateValidation, RuleController.create);

// Routes for individual steps: /steps/:id
router.get('/:id', stepIdValidation, StepController.findById);
router.put('/:id', stepIdValidation, StepController.update);
router.delete('/:id', stepIdValidation, StepController.delete);

export default router;
