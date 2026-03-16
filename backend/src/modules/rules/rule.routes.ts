import { Router } from 'express';
import { body, param } from 'express-validator';
import { z } from 'zod';
import RuleController from './rule.controller';
import { authenticate } from '../../middlewares/auth.middleware';
import { validateBody, validateParams } from '../../utils/validation';

const router = Router();

// Validation schemas
const createValidation = validateBody(
  z.object({
    condition: z.string().min(1, 'Rule condition is required').max(1000, 'Condition too long'),
    nextStepId: z.string().uuid('Invalid next step ID format').nullable().optional(),
    priority: z.number().int().min(0).max(1000).optional().default(0),
  })
);

const ruleIdValidation = [
  param('id').isUUID('4').withMessage('Invalid rule ID format'),
];

// ============================================================
// AUTH DISABLED FOR DEVELOPMENT - TODO: Enable for production
// Uncomment the following line to enable authentication:
// router.use(authenticate);
// ============================================================

// Routes for rules (Challenge requirement: /steps/:step_id/rules handled in step.routes.ts)
// Direct rule access by ID: /rules/:id
router.get('/:id', ruleIdValidation, RuleController.findById);
router.put('/:id', ruleIdValidation, RuleController.update);
router.delete('/:id', ruleIdValidation, RuleController.delete);

// Legacy routes for backward compatibility
router.get('/step/:step_id', RuleController.findByStepId);
router.post('/step/:step_id', createValidation, RuleController.create);

export default router;
