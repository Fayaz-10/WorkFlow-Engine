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

export interface Step {
  id: string;
  workflowId: string;
  name: string;
  stepType: 'task' | 'approval' | 'notification';
  order: number;
  metadata: StepMetadata;
  createdAt: string;
  updatedAt: string;
  rules?: Rule[];
}

export interface Rule {
  id: string;
  stepId: string;
  condition: string;
  nextStepId: string | null;
  priority: number;
  createdAt: string;
  updatedAt: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string | null;
  version: number;
  isActive: boolean;
  inputSchema: InputSchema;
  startStepId: string | null;
  triggerType?: 'manual' | 'webhook' | 'schedule' | 'event';
  createdAt: string;
  updatedAt: string;
  steps?: Step[];
  _count?: {
    executions: number;
  };
}

export interface WorkflowListItem {
  id: string;
  name: string;
  description: string | null;
  version: number;
  isActive: boolean;
  triggerType?: 'manual' | 'webhook' | 'schedule' | 'event';
  createdAt: string;
  updatedAt: string;
  _count?: {
    executions: number;
  };
}

export interface CreateWorkflowInput {
  name: string;
  description?: string;
  inputSchema?: InputSchema;
  startStepId?: string;
  isActive?: boolean;
}

export interface UpdateWorkflowInput {
  name?: string;
  description?: string;
  inputSchema?: InputSchema;
  startStepId?: string;
  isActive?: boolean;
}

export interface CreateStepInput {
  name: string;
  stepType: 'task' | 'approval' | 'notification';
  metadata?: StepMetadata;
}

export interface UpdateStepInput {
  name?: string;
  stepType?: 'task' | 'approval' | 'notification';
  order?: number;
  metadata?: StepMetadata;
}

export interface CreateRuleInput {
  condition: string;
  nextStepId?: string;
  priority?: number;
}

export interface UpdateRuleInput {
  condition?: string;
  nextStepId?: string;
  priority?: number;
}

export interface PaginatedWorkflows {
  workflows: WorkflowListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
