import { Router } from 'express';
import { param } from 'express-validator';
import { z } from 'zod';
import ExecutionController from './execution.controller';
import { authenticate } from '../../middlewares/auth.middleware';
import { validateBody, validateParams } from '../../utils/validation';

const router = Router();

// Validation schemas
const executionIdValidation = [
  param('id').isUUID('4').withMessage('Invalid execution ID format'),
];

const executeValidation = validateBody(
  z.record(z.any()).or(z.object({}).strict())
);

// ============================================================
// AUTH DISABLED FOR DEVELOPMENT - TODO: Enable for production
// Uncomment the following line to enable authentication:
// router.use(authenticate);
// ============================================================

router.get('/', ExecutionController.findAll);
router.get('/:id', executionIdValidation, ExecutionController.findById);

// Legacy execute route for backward compatibility
router.post('/workflow/:workflow_id/execute', ExecutionController.execute);

// Action routes
router.post('/:id/cancel', executionIdValidation, ExecutionController.cancel);
router.post('/:id/retry', executionIdValidation, ExecutionController.retry);
router.post('/:id/approve', executionIdValidation, ExecutionController.approve);
router.post('/:id/reject', executionIdValidation, ExecutionController.reject);

export default router;
