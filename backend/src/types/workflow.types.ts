export interface InputSchemaField {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'enum';
  required: boolean;
  allowed_values?: string[];
  default_value?: string | number | boolean;
  description?: string;
}

export type InputSchema = InputSchemaField[];

export interface StepMetadata {
  auto_complete?: boolean;
  instructions?: string;
  simulate_failure?: boolean;
  simulated_duration_ms?: number;
  notification_channel?: 'email' | 'slack' | 'ui';
  notification_message?: string;
  approval_timeout_hours?: number;
}

export interface WorkflowData {
  [key: string]: unknown;
}

export interface RuleEvaluationContext {
  data: WorkflowData;
  step: {
    id: string;
    name: string;
    stepType: string;
  };
}

export interface RuleEvaluationResult {
  matched: boolean;
  nextStepId: string | null;
  ruleId: string;
  condition: string;
}

export interface ExecutionContext {
  executionId: string;
  workflowId: string;
  workflowVersion: number;
  data: WorkflowData;
  currentStepId: string | null;
  status: string;
  retries: number;
  triggeredBy: string;
  startedAt: Date;
}

export interface ExecutionStepResult {
  success: boolean;
  nextStepId: string | null;
  paused?: boolean;
  error?: string;
  logs: Array<{
    eventType: string;
    message: string;
    status: 'info' | 'success' | 'warning' | 'error';
    metadata?: Record<string, unknown>;
  }>;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Array<{ field: string; message: string }>;
}
