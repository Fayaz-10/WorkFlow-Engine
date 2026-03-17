import { Request, Response, NextFunction } from 'express';
import WorkflowService from './workflow.service';
import { apiSuccess, apiForbidden } from '../../utils/api-response';
import { APP_CONSTANTS } from '../../constants/app.constants';
import { decodeToken } from '../../utils/jwt';

export class WorkflowController {
  async findAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || APP_CONSTANTS.PAGINATION.DEFAULT_PAGE;
      const limit = parseInt(req.query.limit as string) || APP_CONSTANTS.PAGINATION.DEFAULT_LIMIT;
      const isActive = req.query.isActive !== undefined ? req.query.isActive === 'true' : undefined;

      const result = await WorkflowService.findAll(page, limit, isActive);

      apiSuccess(res, 'Workflows retrieved successfully', {
        workflows: result.workflows,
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

  async findById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const workflow = await WorkflowService.findById(id);
      apiSuccess(res, 'Workflow retrieved successfully', workflow);
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      console.log('[WorkflowController] Incoming create workflow body:', JSON.stringify(req.body, null, 2));
      
      // Check user role - block admin from creating workflows
      let userRole = 'user';
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        const decoded = decodeToken(token);
        if (decoded) {
          userRole = decoded.role || 'user';
        }
      }
      
      console.log('[WorkflowController] create requested by role:', userRole);
      
      if (userRole === 'admin') {
        console.log('[WorkflowController] create blocked for admin');
        res.status(403).json({
          success: false,
          message: 'Admin users cannot create workflows. Admin role is restricted to approval and oversight actions.'
        });
        return;
      }
      
      const { name, description, inputSchema, startStepId, isActive, triggerType, steps } = req.body;
      
      console.log('[WorkflowController] Extracted fields:');
      console.log('  - name:', name);
      console.log('  - description:', description);
      console.log('  - isActive:', isActive);
      console.log('  - triggerType:', triggerType);
      console.log('  - steps:', steps);
      
      const workflow = await WorkflowService.create({
        name,
        description,
        inputSchema,
        startStepId,
        isActive,
        triggerType,
        steps,
      });
      apiSuccess(res, 'Workflow created successfully', workflow, 201);
    } catch (error: any) {
      console.error('[WorkflowController] Create workflow error:', error);
      console.error('[WorkflowController] Error stack:', error.stack);
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      console.log('[WorkflowController] Incoming update workflow body:', JSON.stringify(req.body, null, 2));
      
      const { id } = req.params;
      const { name, description, inputSchema, startStepId, isActive, triggerType, steps } = req.body;
      
      const workflow = await WorkflowService.update(id, {
        name,
        description,
        inputSchema,
        startStepId,
        isActive,
        triggerType,
        steps,
      });
      apiSuccess(res, 'Workflow updated successfully', workflow);
    } catch (error) {
      console.error('[WorkflowController] Update workflow error:', error);
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      
      // Decode JWT from Authorization header to get user role (auth middleware disabled for dev)
      let userRole = 'user';
      const authHeader = req.headers.authorization;
      console.log('[WorkflowController] delete requested for workflow:', id);
      console.log('[WorkflowController] auth header:', authHeader ? 'present' : 'missing');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        const decoded = decodeToken(token);
        console.log('[WorkflowController] decoded token:', decoded);
        if (decoded) {
          userRole = decoded.role || 'user';
        }
      }
      
      console.log('[WorkflowController] Delete requested for workflow:', id, 'userRole:', userRole);
      await WorkflowService.delete(id, userRole);
      console.log('[WorkflowController] delete completed, sending success response');
      apiSuccess(res, 'Workflow deleted successfully');
    } catch (error: any) {
      console.error('[WorkflowController] delete error:', error.message || error);
      console.error('[WorkflowController] delete error stack:', error.stack);
      next(error);
    }
  }
}

export default new WorkflowController();
