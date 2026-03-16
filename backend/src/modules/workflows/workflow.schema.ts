import { z } from 'zod';

const inputSchemaFieldSchema = z.object({
  name: z.string(),
  type: z.enum(['string', 'number', 'boolean', 'enum']),
  required: z.boolean(),
  allowed_values: z.array(z.string()).optional(),
  default_value: z.union([z.string(), z.number(), z.boolean()]).optional(),
  description: z.string().optional(),
});

export const createWorkflowSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  inputSchema: z.array(inputSchemaFieldSchema).default([]),
  startStepId: z.string().uuid().optional(),
  isActive: z.boolean().default(true),
});

export const updateWorkflowSchema = createWorkflowSchema.partial();

export type CreateWorkflowInput = z.infer<typeof createWorkflowSchema>;
export type UpdateWorkflowInput = z.infer<typeof updateWorkflowSchema>;
