import { Request, Response, NextFunction } from 'express';
import { analyticsService } from './analytics.service';
import { apiSuccess, apiError } from '../../utils/api-response';

export class AnalyticsController {
  async getDashboard(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      console.log('[AnalyticsController] Fetching dashboard analytics');
      const analytics = await analyticsService.getDashboardAnalytics();
      console.log('[AnalyticsController] Analytics fetched successfully');
      apiSuccess(res, 'Dashboard analytics retrieved successfully', analytics);
    } catch (error) {
      console.error('[AnalyticsController] Error:', error);
      next(error);
    }
  }

  async getWorkflowAnalytics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { workflowId } = req.params;
      console.log('[AnalyticsController] Fetching analytics for workflow:', workflowId);
      
      const analytics = await analyticsService.getWorkflowAnalytics(workflowId);
      apiSuccess(res, 'Workflow analytics retrieved successfully', analytics);
    } catch (error) {
      console.error('[AnalyticsController] Error:', error);
      next(error);
    }
  }

  async clearCache(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      analyticsService.clearCache();
      apiSuccess(res, 'Analytics cache cleared successfully', null);
    } catch (error) {
      next(error);
    }
  }
}

export default new AnalyticsController();