export type ExecutionStatus = 
  | 'pending' 
  | 'in_progress' 
  | 'waiting_approval' 
  | 'completed' 
  | 'failed' 
  | 'canceled';

export type ExecutionStepStatus = 
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'skipped';

export type StepType = 'task' | 'approval' | 'notification';

export type LogEventType = 
  | 'execution_started'
  | 'step_started'
  | 'rule_evaluated'
  | 'rule_selected'
  | 'step_completed'
  | 'step_failed'
  | 'approval_waiting'
  | 'approval_approved'
  | 'approval_rejected'
  | 'notification_sent'
  | 'execution_completed'
  | 'execution_failed'
  | 'execution_canceled'
  | 'retry_started';

export type LogStatus = 'info' | 'success' | 'warning' | 'error';

export interface ExecutionLog {
  id: string;
  executionId: string;
  stepId: string | null;
  stepName: string | null;
  eventType: LogEventType;
  message: string;
  metadata: Record<string, unknown>;
  status: LogStatus;
  createdAt: string;
}

export interface ExecutionStep {
  id: string;
  executionId: string;
  stepId: string;
  stepName: string;
  stepType: StepType;
  stepOrder: number;
  status: ExecutionStepStatus;
  input: Record<string, unknown>;
  output: Record<string, unknown> | null;
  errorMessage: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface Triggerer {
  id: string;
  name: string;
  email: string;
}

export interface WorkflowSummary {
  id: string;
  name: string;
  version: number;
}

export interface Execution {
  id: string;
  workflowId: string;
  workflowVersion: number;
  status: ExecutionStatus;
  data: Record<string, unknown>;
  currentStepId: string | null;
  retries: number;
  triggeredBy: string;
  startedAt: string;
  endedAt: string | null;
  workflow?: WorkflowSummary;
  triggerer?: Triggerer;
  logs?: ExecutionLog[];
  steps?: ExecutionStep[];
}

export interface ExecutionListItem {
  id: string;
  workflowId: string;
  workflowVersion: number;
  status: ExecutionStatus;
  retries: number;
  startedAt: string;
  endedAt: string | null;
  workflow?: WorkflowSummary;
  triggerer?: Triggerer;
}

export interface CreateExecutionInput {
  [key: string]: unknown;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedExecutions {
  executions: ExecutionListItem[];
  pagination: PaginationInfo;
}

export interface PaginatedWorkflows {
  workflows: import('./workflow.types').WorkflowListItem[];
  pagination: PaginationInfo;
}

export interface PaginatedLogs {
  logs: ExecutionLog[];
  pagination: PaginationInfo;
}
