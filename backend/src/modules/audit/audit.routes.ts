import { Router } from 'express';
import AuditController from './audit.controller';
import { authenticate } from '../../middlewares/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/', AuditController.findAll);
router.get('/execution/:executionId', AuditController.findByExecutionId);

export default router;
