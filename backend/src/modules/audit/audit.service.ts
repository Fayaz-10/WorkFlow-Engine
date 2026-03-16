import { AuditRepository } from './audit.repository';
import { APP_CONSTANTS } from '../../constants/app.constants';

export class AuditService {
  private auditRepository: AuditRepository;

  constructor() {
    this.auditRepository = new AuditRepository();
  }

  async findAll(page: number = 1, limit: number = 20, executionId?: string) {
    return this.auditRepository.findAll(page, limit, executionId);
  }

  async findByExecutionId(executionId: string) {
    return this.auditRepository.findByExecutionId(executionId);
  }
}

export default new AuditService();
