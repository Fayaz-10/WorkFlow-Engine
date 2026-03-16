import { Request, Response, NextFunction } from 'express';
import StepService from './step.service';
import { apiSuccess } from '../../utils/api-response';

export class StepController {
  async findByWorkflowId(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Accept both 'id' (from /workflows/:id/steps) and 'workflow_id' (from /steps/workflow/:workflow_id)
      const workflowId = req.params.id || req.params.workflow_id;
      const steps = await StepService.findByWorkflowId(workflowId);
      apiSuccess(res, 'Steps retrieved successfully', steps);
    } catch (error) {
      next(error);
    }
  }

  async findById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const step = await StepService.findById(id);
      apiSuccess(res, 'Step retrieved successfully', step);
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Accept both 'id' (from /workflows/:id/steps) and 'workflow_id' (from /steps/workflow/:workflow_id)
      const workflowId = req.params.id || req.params.workflow_id;
      const { name, stepType, config, metadata } = req.body;
      const stepConfig = config || metadata || {};
      console.log('[StepController] Creating step with config:', JSON.stringify(stepConfig));
      const step = await StepService.create({
        workflowId,
        name,
        stepType,
        config: stepConfig,
      });
      apiSuccess(res, 'Step created successfully', step, 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { name, stepType, order, config, metadata } = req.body;
      const stepConfig = config || metadata || {};
      console.log('[StepController] Updating step with config:', JSON.stringify(stepConfig));
      const step = await StepService.update(id, {
        name,
        stepType,
        order,
        config: stepConfig,
      });
      apiSuccess(res, 'Step updated successfully', step);
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      await StepService.delete(id);
      apiSuccess(res, 'Step deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export default new StepController();
