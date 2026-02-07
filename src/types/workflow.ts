import { z } from 'zod';

// Condition operators
export const ConditionOperator = z.enum([
    'eq', 'ne', 'gt', 'lt', 'gte', 'lte', 'in', 'contains', 'exists'
]);

// Single condition
export const ConditionSchema = z.object({
    field: z.string(),
    operator: ConditionOperator,
    value: z.unknown(),
});

// Workflow trigger
export const WorkflowTriggerSchema = z.object({
    eventType: z.union([z.string(), z.array(z.string())]),
    conditions: z.array(ConditionSchema).optional(),
});

// Email action config
export const EmailActionConfigSchema = z.object({
    to: z.union([z.string(), z.array(z.string())]),
    from: z.string().optional(),
    subject: z.string(),
    body: z.string(),
});

// Webhook action config
export const WebhookActionConfigSchema = z.object({
    url: z.string().url(),
    method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']).default('POST'),
    headers: z.record(z.string()).optional(),
    body: z.record(z.unknown()).optional(),
});

// Retry policy
export const RetryPolicySchema = z.object({
    maxRetries: z.number().min(0).max(10).default(3),
    backoffMs: z.number().min(100).max(60000).default(1000),
});

// Workflow action
export const WorkflowActionSchema = z.object({
    id: z.string(),
    type: z.enum(['email', 'webhook']),
    config: z.record(z.unknown()),
    order: z.number().min(0),
    retryPolicy: RetryPolicySchema.optional(),
});

// Workflow config
export const WorkflowConfigSchema = z.object({
    executionMode: z.enum(['sequential', 'parallel']).default('sequential'),
    timeout: z.number().min(1000).max(30000).default(30000),
    continueOnError: z.boolean().default(false),
});

// Workflow input (create/update)
export const WorkflowInputSchema = z.object({
    name: z.string().min(1).max(255),
    description: z.string().max(1000).optional(),
    trigger: WorkflowTriggerSchema,
    actions: z.array(WorkflowActionSchema).min(1),
    config: WorkflowConfigSchema.optional(),
});

// Full workflow interface
export interface Workflow {
    id: string;
    organizationId: string;
    name: string;
    description: string | null;
    enabled: boolean;
    trigger: WorkflowTrigger;
    actions: WorkflowAction[];
    config: WorkflowConfig;
    createdAt: string;
    updatedAt: string;
    createdBy: string | null;
}

export interface WorkflowTrigger {
    eventType: string | string[];
    conditions?: Condition[];
}

export interface Condition {
    field: string;
    operator: 'eq' | 'ne' | 'gt' | 'lt' | 'gte' | 'lte' | 'in' | 'contains' | 'exists';
    value?: unknown;
}

export interface WorkflowAction {
    id: string;
    type: 'email' | 'webhook';
    config: Record<string, unknown>;
    order: number;
    retryPolicy?: RetryPolicy;
}

export interface RetryPolicy {
    maxRetries: number;
    backoffMs: number;
}

export interface WorkflowConfig {
    executionMode: 'sequential' | 'parallel';
    timeout: number;
    continueOnError: boolean;
}

// Workflow execution (audit log)
export interface WorkflowExecution {
    id: string;
    workflowId: string;
    eventId: string;
    organizationId: string;
    status: 'pending' | 'running' | 'completed' | 'failed';
    startedAt: string;
    completedAt: string | null;
    results: ActionResult[] | null;
    error: string | null;
    createdAt: string;
}

export interface ActionResult {
    actionId: string;
    status: 'success' | 'failure';
    output?: unknown;
    error?: string;
    durationMs: number;
}

export type WorkflowInput = z.infer<typeof WorkflowInputSchema>;
