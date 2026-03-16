import { Request, Response, NextFunction } from 'express';
import { AuthService, RegisterInput, LoginInput } from './auth.service';
import { apiSuccess, apiBadRequest } from '../../utils/api-response';
import logger from '../../utils/logger';

export class AuthController {
  private authService: AuthService;

  constructor() {
    this.authService = new AuthService();
    this.register = this.register.bind(this);
    this.login = this.login.bind(this);
    this.me = this.me.bind(this);
  }

  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = req.body as RegisterInput;

      if (!input.email || !input.password || !input.name) {
        apiBadRequest(res, 'Missing required fields', [
          { field: 'email', message: 'Email is required' },
          { field: 'password', message: 'Password is required' },
          { field: 'name', message: 'Name is required' },
        ]);
        return;
      }

      const result = await this.authService.register(input);

      logger.info('User registered', { userId: result.user.id, email: result.user.email });

      apiSuccess(res, 'User registered successfully', result, 201);
    } catch (error) {
      next(error);
    }
  }

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = req.body as LoginInput;

      if (!input.email || !input.password) {
        apiBadRequest(res, 'Missing required fields', [
          { field: 'email', message: 'Email is required' },
          { field: 'password', message: 'Password is required' },
        ]);
        return;
      }

      const result = await this.authService.login(input);

      logger.info('User logged in', { userId: result.user.id, email: result.user.email });

      // Set token as HTTP-only cookie
      res.cookie('token', result.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      apiSuccess(res, 'Login successful', result);
    } catch (error) {
      next(error);
    }
  }

  async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const user = await this.authService.getMe(userId);

      apiSuccess(res, 'User retrieved successfully', user);
    } catch (error) {
      next(error);
    }
  }
}

export default new AuthController();
