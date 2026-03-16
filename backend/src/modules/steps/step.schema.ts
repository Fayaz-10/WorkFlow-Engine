import { z } from 'zod';

export const stepMetadataSchema = z.object({
  auto_complete: z.boolean().optional(),
  instructions: z.string().optional(),
  simulate_failure: z.boolean().optional(),
  simulated_duration_ms: z.number().optional(),
  notification_channel: z.enum(['email', 'slack', 'ui']).optional(),
  notification_message: z.string().optional(),
  approval_timeout_hours: z.number().optional(),
});

export const createStepSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  stepType: z.enum(['task', 'approval', 'notification']),
  metadata: stepMetadataSchema.optional(),
});

export const updateStepSchema = createStepSchema.partial();

export type CreateStepInput = z.infer<typeof createStepSchema>;
export type UpdateStepInput = z.infer<typeof updateStepSchema>;
export type StepMetadata = z.infer<typeof stepMetadataSchema>;
