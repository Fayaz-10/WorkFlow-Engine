import { Request, Response, NextFunction } from 'express';
import UserService from './user.service';
import { apiSuccess, apiNotFound } from '../../utils/api-response';
import { APP_CONSTANTS } from '../../constants/app.constants';

export class UserController {
  async findAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || APP_CONSTANTS.PAGINATION.DEFAULT_PAGE;
      const limit = parseInt(req.query.limit as string) || APP_CONSTANTS.PAGINATION.DEFAULT_LIMIT;

      const result = await UserService.findAll(page, limit);

      apiSuccess(res, 'Users retrieved successfully', {
        users: result.users,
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
      const user = await UserService.findById(id);
      apiSuccess(res, 'User retrieved successfully', user);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { name, email } = req.body;
      const user = await UserService.update(id, { name, email });
      apiSuccess(res, 'User updated successfully', user);
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      await UserService.delete(id);
      apiSuccess(res, 'User deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export default new UserController();
