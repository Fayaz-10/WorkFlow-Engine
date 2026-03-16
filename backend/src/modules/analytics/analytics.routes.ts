import { Router } from 'express';
import AnalyticsController from './analytics.controller';
import { authenticate } from '../../middlewares/auth.middleware';

const router = Router();

// Auth disabled for development
// router.use(authenticate);

router.get('/dashboard', AnalyticsController.getDashboard);
router.get('/workflow/:workflowId', AnalyticsController.getWorkflowAnalytics);
router.post('/clear-cache', AnalyticsController.clearCache);

export default router;