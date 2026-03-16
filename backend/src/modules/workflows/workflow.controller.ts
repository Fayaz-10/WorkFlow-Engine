import { Request, Response, NextFunction } from 'express';
import WorkflowService from './workflow.service';
import { apiSuccess } from '../../utils/api-response';
import { APP_CONSTANTS } from '../../constants/app.constants';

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
      await WorkflowService.delete(id);
      apiSuccess(res, 'Workflow deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export default new WorkflowController();
