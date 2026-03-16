import prisma from '../../config/db';

export class AuthRepository {
  async findByEmail(email: string): Promise<any> {
    return prisma.user.findUnique({
      where: { email },
    });
  }

  async findById(id: string): Promise<any> {
    return prisma.user.findUnique({
      where: { id },
    });
  }

  async create(data: {
    name: string;
    email: string;
    passwordHash: string;
    role?: 'admin' | 'user';
  }): Promise<any> {
    return prisma.user.create({
      data,
    });
  }

  async update(id: string, data: any): Promise<any> {
    return prisma.user.update({
      where: { id },
      data,
    });
  }
}

export default new AuthRepository();
