import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes';
import userRoutes from '../modules/users/user.routes';
import workflowRoutes from '../modules/workflows/workflow.routes';
import stepRoutes from '../modules/steps/step.routes';
import ruleRoutes from '../modules/rules/rule.routes';
import executionRoutes from '../modules/executions/execution.routes';
import auditRoutes from '../modules/audit/audit.routes';
import analyticsRoutes from '../modules/analytics/analytics.routes';
import sseRoutes from '../modules/sse/sse.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/workflows', workflowRoutes);
router.use('/steps', stepRoutes);
router.use('/rules', ruleRoutes);
router.use('/executions', executionRoutes);
router.use('/audit', auditRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/stream', sseRoutes);

router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'FlowForge API is running',
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      workflows: '/api/workflows',
      steps: '/api/steps',
      rules: '/api/rules',
      executions: '/api/executions',
      audit: '/api/audit',
      analytics: '/api/analytics',
      stream: '/api/stream',
      health: '/api/health',
    },
    timestamp: new Date().toISOString(),
  });
});

router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'FlowForge API is running',
    timestamp: new Date().toISOString(),
  });
});

export default router;
