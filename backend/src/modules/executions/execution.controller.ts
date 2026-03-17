import { Request, Response, NextFunction } from 'express';
import ExecutionService from './execution.service';
import { apiSuccess, apiError } from '../../utils/api-response';
import { APP_CONSTANTS } from '../../constants/app.constants';
import { decodeToken } from '../../utils/jwt';

export class ExecutionController {
  async findAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || APP_CONSTANTS.PAGINATION.DEFAULT_PAGE;
      const limit = parseInt(req.query.limit as string) || APP_CONSTANTS.PAGINATION.DEFAULT_LIMIT;
      const status = req.query.status as string;

      console.log('[ExecutionController] findAll - page:', page, 'limit:', limit, 'status:', status);

      // Enforce max limit to prevent abuse
      const safeLimit = Math.min(limit, 100);

      const result = await ExecutionService.findAll(page, safeLimit, status || undefined);

      console.log('[ExecutionController] findAll - Found executions:', result.executions.length);
      console.log('[ExecutionController] findAll - Total:', result.total);
      console.log('[ExecutionController] findAll - First execution:', result.executions[0] ? JSON.stringify(result.executions[0]) : 'none');

      apiSuccess(res, 'Executions retrieved successfully', {
        executions: result.executions,
        pagination: {
          page,
          limit: safeLimit,
          total: result.total,
          totalPages: Math.ceil(result.total / safeLimit),
          hasNext: page * safeLimit < result.total,
          hasPrev: page > 1,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async findById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const execution = await ExecutionService.findById(id);
      apiSuccess(res, 'Execution retrieved successfully', execution);
    } catch (error) {
      next(error);
    }
  }

  async execute(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      console.log('[ExecutionController] Execute request received');
      console.log('[ExecutionController] Params:', req.params);
      console.log('[ExecutionController] Body:', req.body);
      console.log('[ExecutionController] User:', req.user);
      
      const { id: workflow_id } = req.params;
      const data = req.body || {};
      const userId = req.user?.id || 'system';

      console.log('[ExecutionController] execute requested for workflow:', workflow_id);
      console.log('[ExecutionController] Calling service with workflow_id:', workflow_id, 'userId:', userId);
      
      const execution = await ExecutionService.execute(workflow_id, data, userId);
      
      console.log('[ExecutionController] Execution successful:', execution.id);
      apiSuccess(res, 'Execution started successfully', execution, 201);
    } catch (error: any) {
      console.error('[ExecutionController] Execute error:', error);
      
      // Handle known error types with proper status codes
      if (error.name === 'NotFoundError') {
        apiError(res, error.message, 404);
        return;
      }
      if (error.name === 'ValidationError') {
        apiError(res, error.message, 400);
        return;
      }
      
      // Generic error response
      apiError(res, error.message || 'Failed to execute workflow', 500);
    }
  }

  async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      console.log('[ExecutionController] cancel requested for execution:', id);
      const execution = await ExecutionService.cancel(id);
      console.log('[ExecutionController] cancel success, execution status:', execution.status);
      apiSuccess(res, 'Execution canceled successfully', execution);
    } catch (error: any) {
      console.error('[ExecutionController] cancel error:', error.message);
      if (error.name === 'NotFoundError') {
        apiError(res, error.message, 404);
        return;
      }
      if (error.name === 'ConflictError') {
        apiError(res, error.message, 409);
        return;
      }
      next(error);
    }
  }

  async retry(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      console.log('[ExecutionController] retry requested for execution:', id);
      const execution = await ExecutionService.retry(id);
      console.log('[ExecutionController] retry success, execution status:', execution.status);
      apiSuccess(res, 'Execution retry started successfully', execution);
    } catch (error: any) {
      console.error('[ExecutionController] retry error:', error.message);
      if (error.name === 'NotFoundError') {
        apiError(res, error.message, 404);
        return;
      }
      if (error.name === 'ConflictError') {
        apiError(res, error.message, 409);
        return;
      }
      next(error);
    }
  }

  async approve(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      
      // Check user role - only admin can approve
      let userRole = 'user';
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        const decoded = decodeToken(token);
        if (decoded) {
          userRole = decoded.role || 'user';
        }
      }
      
      console.log('[ExecutionController] approve requested for execution:', id, 'by role:', userRole);
      
      if (userRole !== 'admin') {
        console.log('[ExecutionController] approve blocked for non-admin');
        res.status(403).json({
          success: false,
          message: 'Only admins can approve or reject workflow approval steps.'
        });
        return;
      }
      
      const execution = await ExecutionService.approve(id);
      console.log('[ExecutionController] approve success, execution status:', execution.status);
      apiSuccess(res, 'Execution approved successfully', execution);
    } catch (error: any) {
      console.error('[ExecutionController] approve error:', error.message);
      if (error.name === 'NotFoundError') {
        apiError(res, error.message, 404);
        return;
      }
      if (error.name === 'ValidationError') {
        apiError(res, error.message, 400);
        return;
      }
      next(error);
    }
  }

  async reject(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      
      // Check user role - only admin can reject
      let userRole = 'user';
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        const decoded = decodeToken(token);
        if (decoded) {
          userRole = decoded.role || 'user';
        }
      }
      
      console.log('[ExecutionController] reject requested for execution:', id, 'by role:', userRole);
      
      if (userRole !== 'admin') {
        console.log('[ExecutionController] reject blocked for non-admin');
        res.status(403).json({
          success: false,
          message: 'Only admins can approve or reject workflow approval steps.'
        });
        return;
      }
      
      const execution = await ExecutionService.reject(id);
      console.log('[ExecutionController] reject success, execution status:', execution.status);
      apiSuccess(res, 'Execution rejected successfully', execution);
    } catch (error: any) {
      console.error('[ExecutionController] reject error:', error.message);
      if (error.name === 'NotFoundError') {
        apiError(res, error.message, 404);
        return;
      }
      if (error.name === 'ValidationError') {
        apiError(res, error.message, 400);
        return;
      }
      next(error);
    }
  }
}

export default new ExecutionController();
