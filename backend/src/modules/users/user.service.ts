import { UserRepository } from './user.repository';
import { NotFoundError } from '../../utils/app-error';
import { User } from '@prisma/client';

export class UserService {
  private userRepository: UserRepository;

  constructor() {
    this.userRepository = new UserRepository();
  }

  async findAll(page: number = 1, limit: number = 20) {
    return this.userRepository.findAll(page, limit);
  }

  async findById(id: string): Promise<Omit<User, 'passwordHash'>> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new NotFoundError('User not found');
    }
    const { passwordHash, ...sanitized } = user;
    return sanitized;
  }

  async update(id: string, data: { name?: string; email?: string }): Promise<Omit<User, 'passwordHash'>> {
    const user = await this.userRepository.update(id, data);
    const { passwordHash, ...sanitized } = user;
    return sanitized;
  }

  async delete(id: string): Promise<void> {
    await this.userRepository.delete(id);
  }
}

export default new UserService();
