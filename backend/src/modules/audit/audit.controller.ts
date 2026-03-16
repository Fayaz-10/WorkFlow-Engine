import { Request, Response, NextFunction } from 'express';
import AuditService from './audit.service';
import { apiSuccess } from '../../utils/api-response';
import { APP_CONSTANTS } from '../../constants/app.constants';

export class AuditController {
  async findAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || APP_CONSTANTS.PAGINATION.DEFAULT_PAGE;
      const limit = parseInt(req.query.limit as string) || APP_CONSTANTS.PAGINATION.DEFAULT_LIMIT;
      const executionId = req.query.executionId as string;

      const result = await AuditService.findAll(page, limit, executionId);

      apiSuccess(res, 'Audit logs retrieved successfully', {
        logs: result.logs,
        pagination: {
          page,
          limit,
          total: result.total,
          totalPages: Math.ceil(result.total / limit),
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async findByExecutionId(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { executionId } = req.params;
      const logs = await AuditService.findByExecutionId(executionId);
      apiSuccess(res, 'Audit logs retrieved successfully', logs);
    } catch (error) {
      next(error);
    }
  }
}

export default new AuditController();
