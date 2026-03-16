import { Request, Response, NextFunction } from 'express';
import RuleService from './rule.service';
import { apiSuccess } from '../../utils/api-response';

export class RuleController {
  async findByStepId(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Accept both 'id' (from /steps/:id/rules) and 'step_id' (legacy)
      const stepId = req.params.id || req.params.step_id;
      const rules = await RuleService.findByStepId(stepId);
      apiSuccess(res, 'Rules retrieved successfully', rules);
    } catch (error) {
      next(error);
    }
  }

  async findById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const rule = await RuleService.findById(id);
      apiSuccess(res, 'Rule retrieved successfully', rule);
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Accept both 'id' (from /steps/:id/rules) and 'step_id' (legacy)
      const stepId = req.params.id || req.params.step_id;
      const { condition, nextStepId, priority } = req.body;
      const rule = await RuleService.create({
        stepId,
        condition,
        nextStepId,
        priority,
      });
      apiSuccess(res, 'Rule created successfully', rule, 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { condition, nextStepId, priority } = req.body;
      const rule = await RuleService.update(id, {
        condition,
        nextStepId,
        priority,
      });
      apiSuccess(res, 'Rule updated successfully', rule);
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      await RuleService.delete(id);
      apiSuccess(res, 'Rule deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export default new RuleController();
