import { AuthRepository } from './auth.repository';
import { hashPassword, comparePassword } from '../../utils/password';
import { generateToken, JwtPayload } from '../../utils/jwt';
import { ConflictError, UnauthorizedError, NotFoundError } from '../../utils/app-error';
import logger from '../../utils/logger';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role?: 'admin' | 'user';
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    createdAt: Date;
    updatedAt: Date;
  };
  token: string;
}

export class AuthService {
  private authRepository: AuthRepository;

  constructor() {
    this.authRepository = new AuthRepository();
  }

  async register(input: RegisterInput): Promise<AuthResponse> {
    const existingUser = await this.authRepository.findByEmail(input.email);
    if (existingUser) {
      throw new ConflictError('Email already exists');
    }

    const passwordHash = await hashPassword(input.password);

    const user = await this.authRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role || 'user',
    });

    const token = this.generateToken(user);

    return {
      user: this.sanitizeUser(user),
      token,
    };
  }

  async login(input: LoginInput): Promise<AuthResponse> {
    logger.info('Login attempt', { email: input.email });
    
    const user = await this.authRepository.findByEmail(input.email);
    if (!user) {
      logger.warn('User not found', { email: input.email });
      throw new UnauthorizedError('Invalid credentials');
    }

    logger.info('User found, comparing password', { userId: user.id });
    
    try {
      const isValidPassword = await comparePassword(input.password, user.passwordHash);
      logger.info('Password comparison result', { userId: user.id, result: isValidPassword });
      
      if (!isValidPassword) {
        throw new UnauthorizedError('Invalid credentials');
      }
    } catch (error: any) {
      logger.error('Password comparison error', { error: error.message });
      throw new UnauthorizedError('Invalid credentials');
    }

    const token = this.generateToken(user);

    return {
      user: this.sanitizeUser(user),
      token,
    };
  }

  async getMe(userId: string) {
    const user = await this.authRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    return this.sanitizeUser(user);
  }

  private generateToken(user: any): string {
    const payload: JwtPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
    };
    return generateToken(payload);
  }

  private sanitizeUser(user: any) {
    const { passwordHash, ...sanitized } = user;
    return sanitized;
  }
}

export default new AuthService();
