import type { D1Database } from '@cloudflare/workers-types';
import { nanoid } from 'nanoid';
import type { WorkflowExecution, ActionResult } from '../../types/workflow';

export class ExecutionRepository {
    constructor(private db: D1Database) { }

    async create(
        workflowId: string,
        eventId: string,
        organizationId: string
    ): Promise<WorkflowExecution> {
        const id = `exec_${nanoid()}`;
        const now = new Date().toISOString();

        const execution: WorkflowExecution = {
            id,
            workflowId,
            eventId,
            organizationId,
            status: 'pending',
            startedAt: now,
            completedAt: null,
            results: null,
            error: null,
            createdAt: now,
        };

        await this.db.prepare(`
      INSERT INTO workflow_executions (id, workflow_id, event_id, organization_id, status, started_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).bind(
            execution.id,
            execution.workflowId,
            execution.eventId,
            execution.organizationId,
            execution.status,
            execution.startedAt,
            execution.createdAt
        ).run();

        return execution;
    }

    async updateStatus(
        id: string,
        status: 'running' | 'completed' | 'failed',
        results?: ActionResult[],
        error?: string
    ): Promise<void> {
        const completedAt = status === 'completed' || status === 'failed'
            ? new Date().toISOString()
            : null;

        await this.db.prepare(`
      UPDATE workflow_executions 
      SET status = ?, completed_at = ?, results = ?, error = ?
      WHERE id = ?
    `).bind(
            status,
            completedAt,
            results ? JSON.stringify(results) : null,
            error || null,
            id
        ).run();
    }

    async findByWorkflowId(workflowId: string, limit = 50): Promise<WorkflowExecution[]> {
        const rows = await this.db.prepare(`
      SELECT * FROM workflow_executions 
      WHERE workflow_id = ? 
      ORDER BY created_at DESC 
      LIMIT ?
    `).bind(workflowId, limit).all();

        return rows.results.map(row => this.mapRow(row));
    }

    async findByEventId(eventId: string): Promise<WorkflowExecution[]> {
        const rows = await this.db.prepare(`
      SELECT * FROM workflow_executions WHERE event_id = ?
    `).bind(eventId).all();

        return rows.results.map(row => this.mapRow(row));
    }

    private mapRow(row: Record<string, unknown>): WorkflowExecution {
        return {
            id: row.id as string,
            workflowId: row.workflow_id as string,
            eventId: row.event_id as string,
            organizationId: row.organization_id as string,
            status: row.status as 'pending' | 'running' | 'completed' | 'failed',
            startedAt: row.started_at as string,
            completedAt: row.completed_at as string | null,
            results: row.results ? JSON.parse(row.results as string) : null,
            error: row.error as string | null,
            createdAt: row.created_at as string,
        };
    }
}
