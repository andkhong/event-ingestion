import type { D1Database } from '@cloudflare/workers-types';
import { nanoid } from 'nanoid';
import type {
    Workflow,
    WorkflowInput,
    WorkflowTrigger,
    WorkflowAction,
    WorkflowConfig
} from '../../types/workflow';

const DEFAULT_CONFIG: WorkflowConfig = {
    executionMode: 'sequential',
    timeout: 30000,
    continueOnError: false,
};

export class WorkflowRepository {
    constructor(private db: D1Database) { }

    async create(organizationId: string, input: WorkflowInput): Promise<Workflow> {
        const id = `wf_${nanoid()}`;
        const now = new Date().toISOString();

        const workflow: Workflow = {
            id,
            organizationId,
            name: input.name,
            description: input.description || null,
            enabled: true,
            trigger: input.trigger,
            actions: input.actions,
            config: input.config || DEFAULT_CONFIG,
            createdAt: now,
            updatedAt: now,
            createdBy: null,
        };

        await this.db.prepare(`
      INSERT INTO workflows (id, organization_id, name, description, enabled, trigger, actions, config, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
            workflow.id,
            workflow.organizationId,
            workflow.name,
            workflow.description,
            workflow.enabled ? 1 : 0,
            JSON.stringify(workflow.trigger),
            JSON.stringify(workflow.actions),
            JSON.stringify(workflow.config),
            workflow.createdAt,
            workflow.updatedAt
        ).run();

        return workflow;
    }

    async findById(organizationId: string, id: string): Promise<Workflow | null> {
        const row = await this.db.prepare(`
      SELECT * FROM workflows WHERE id = ? AND organization_id = ?
    `).bind(id, organizationId).first();

        return row ? this.mapRow(row) : null;
    }

    async findAll(organizationId: string): Promise<Workflow[]> {
        const rows = await this.db.prepare(`
      SELECT * FROM workflows WHERE organization_id = ? ORDER BY created_at DESC
    `).bind(organizationId).all();

        return rows.results.map(row => this.mapRow(row));
    }

    async findEnabled(organizationId: string): Promise<Workflow[]> {
        const rows = await this.db.prepare(`
      SELECT * FROM workflows WHERE organization_id = ? AND enabled = 1 ORDER BY created_at DESC
    `).bind(organizationId).all();

        return rows.results.map(row => this.mapRow(row));
    }

    async update(organizationId: string, id: string, input: Partial<WorkflowInput>): Promise<Workflow | null> {
        const existing = await this.findById(organizationId, id);
        if (!existing) return null;

        const now = new Date().toISOString();
        const updated: Workflow = {
            ...existing,
            name: input.name ?? existing.name,
            description: input.description !== undefined ? (input.description || null) : existing.description,
            trigger: input.trigger ?? existing.trigger,
            actions: input.actions ?? existing.actions,
            config: input.config ? { ...existing.config, ...input.config } : existing.config,
            updatedAt: now,
        };

        await this.db.prepare(`
      UPDATE workflows 
      SET name = ?, description = ?, trigger = ?, actions = ?, config = ?, updated_at = ?
      WHERE id = ? AND organization_id = ?
    `).bind(
            updated.name,
            updated.description,
            JSON.stringify(updated.trigger),
            JSON.stringify(updated.actions),
            JSON.stringify(updated.config),
            updated.updatedAt,
            id,
            organizationId
        ).run();

        return updated;
    }

    async delete(organizationId: string, id: string): Promise<boolean> {
        const result = await this.db.prepare(`
      DELETE FROM workflows WHERE id = ? AND organization_id = ?
    `).bind(id, organizationId).run();

        return result.meta.changes > 0;
    }

    async setEnabled(organizationId: string, id: string, enabled: boolean): Promise<Workflow | null> {
        const existing = await this.findById(organizationId, id);
        if (!existing) return null;

        const now = new Date().toISOString();
        await this.db.prepare(`
      UPDATE workflows SET enabled = ?, updated_at = ? WHERE id = ? AND organization_id = ?
    `).bind(enabled ? 1 : 0, now, id, organizationId).run();

        return { ...existing, enabled, updatedAt: now };
    }

    private mapRow(row: Record<string, unknown>): Workflow {
        return {
            id: row.id as string,
            organizationId: row.organization_id as string,
            name: row.name as string,
            description: row.description as string | null,
            enabled: row.enabled === 1,
            trigger: JSON.parse(row.trigger as string) as WorkflowTrigger,
            actions: JSON.parse(row.actions as string) as WorkflowAction[],
            config: JSON.parse(row.config as string) as WorkflowConfig,
            createdAt: row.created_at as string,
            updatedAt: row.updated_at as string,
            createdBy: row.created_by as string | null,
        };
    }
}
