import type { D1Database } from '@cloudflare/workers-types';
import type { Organization, OrganizationLimits, OrganizationUsage, OrganizationSettings } from '../../types/organization';

export class OrganizationRepository {
    constructor(private db: D1Database) { }

    async findByApiKey(apiKey: string): Promise<Organization | null> {
        const row = await this.db.prepare(`
      SELECT * FROM organizations WHERE api_key = ?
    `).bind(apiKey).first();

        return row ? this.mapRow(row) : null;
    }

    async findById(id: string): Promise<Organization | null> {
        const row = await this.db.prepare(`
      SELECT * FROM organizations WHERE id = ?
    `).bind(id).first();

        return row ? this.mapRow(row) : null;
    }

    async incrementUsage(id: string, field: 'eventsThisMonth' | 'workflowExecutionsThisMonth', amount = 1): Promise<void> {
        const org = await this.findById(id);
        if (!org) return;

        const usage = { ...org.usage, [field]: org.usage[field] + amount };

        await this.db.prepare(`
      UPDATE organizations SET usage = ?, updated_at = ? WHERE id = ?
    `).bind(JSON.stringify(usage), new Date().toISOString(), id).run();
    }

    private mapRow(row: Record<string, unknown>): Organization {
        return {
            id: row.id as string,
            name: row.name as string,
            apiKey: row.api_key as string,
            limits: JSON.parse(row.limits as string) as OrganizationLimits,
            usage: JSON.parse(row.usage as string) as OrganizationUsage,
            settings: JSON.parse(row.settings as string) as OrganizationSettings,
            createdAt: row.created_at as string,
            updatedAt: row.updated_at as string,
        };
    }
}
