import { z } from 'zod';

export const executeWorkflowSchema = z.record(z.unknown());

export type ExecuteWorkflowInput = z.infer<typeof executeWorkflowSchema>;
