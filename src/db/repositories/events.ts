import type { D1Database } from '@cloudflare/workers-types';
import { nanoid } from 'nanoid';
import type { Event, EventInput, EventMetadata, EventStatus, EventQuery } from '../../types/event';

export class EventRepository {
    constructor(private db: D1Database) { }

    async create(
        organizationId: string,
        input: EventInput,
        metadata: EventMetadata
    ): Promise<Event> {
        const id = `evt_${nanoid()}`;
        const now = new Date().toISOString();

        const event: Event = {
            id,
            organizationId,
            eventType: input.eventType,
            timestamp: input.timestamp || now,
            receivedAt: now,
            processedAt: null,
            data: input.data,
            metadata: { ...metadata, ...input.metadata },
            status: 'pending',
            workflowIds: null,
            createdAt: now,
        };

        await this.db.prepare(`
      INSERT INTO events (id, organization_id, event_type, timestamp, received_at, data, metadata, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
            event.id,
            event.organizationId,
            event.eventType,
            event.timestamp,
            event.receivedAt,
            JSON.stringify(event.data),
            JSON.stringify(event.metadata),
            event.status
        ).run();

        return event;
    }

    async createBatch(
        organizationId: string,
        inputs: EventInput[],
        metadata: EventMetadata
    ): Promise<Event[]> {
        const now = new Date().toISOString();
        const events: Event[] = inputs.map(input => ({
            id: `evt_${nanoid()}`,
            organizationId,
            eventType: input.eventType,
            timestamp: input.timestamp || now,
            receivedAt: now,
            processedAt: null,
            data: input.data,
            metadata: { ...metadata, ...input.metadata },
            status: 'pending' as EventStatus,
            workflowIds: null,
            createdAt: now,
        }));

        const stmt = this.db.prepare(`
      INSERT INTO events (id, organization_id, event_type, timestamp, received_at, data, metadata, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

        await this.db.batch(
            events.map(event => stmt.bind(
                event.id,
                event.organizationId,
                event.eventType,
                event.timestamp,
                event.receivedAt,
                JSON.stringify(event.data),
                JSON.stringify(event.metadata),
                event.status
            ))
        );

        return events;
    }

    async findById(organizationId: string, id: string): Promise<Event | null> {
        const row = await this.db.prepare(`
      SELECT * FROM events WHERE id = ? AND organization_id = ?
    `).bind(id, organizationId).first();

        return row ? this.mapRow(row) : null;
    }

    async findMany(organizationId: string, query: EventQuery): Promise<{ events: Event[]; total: number }> {
        const conditions: string[] = ['organization_id = ?'];
        const params: unknown[] = [organizationId];

        if (query.eventType) {
            conditions.push('event_type = ?');
            params.push(query.eventType);
        }
        if (query.status) {
            conditions.push('status = ?');
            params.push(query.status);
        }
        if (query.startDate) {
            conditions.push('timestamp >= ?');
            params.push(query.startDate);
        }
        if (query.endDate) {
            conditions.push('timestamp <= ?');
            params.push(query.endDate);
        }

        const whereClause = conditions.join(' AND ');

        // Get total count
        const countResult = await this.db.prepare(`
      SELECT COUNT(*) as count FROM events WHERE ${whereClause}
    `).bind(...params).first<{ count: number }>();

        // Get paginated results
        const rows = await this.db.prepare(`
      SELECT * FROM events 
      WHERE ${whereClause}
      ORDER BY timestamp DESC
      LIMIT ? OFFSET ?
    `).bind(...params, query.limit, query.offset).all();

        return {
            events: rows.results.map(row => this.mapRow(row)),
            total: countResult?.count || 0,
        };
    }

    async updateStatus(
        id: string,
        status: EventStatus,
        workflowIds?: string[]
    ): Promise<void> {
        const processedAt = status === 'completed' || status === 'failed'
            ? new Date().toISOString()
            : null;

        await this.db.prepare(`
      UPDATE events 
      SET status = ?, processed_at = ?, workflow_ids = ?
      WHERE id = ?
    `).bind(
            status,
            processedAt,
            workflowIds ? JSON.stringify(workflowIds) : null,
            id
        ).run();
    }

    private mapRow(row: Record<string, unknown>): Event {
        return {
            id: row.id as string,
            organizationId: row.organization_id as string,
            eventType: row.event_type as string,
            timestamp: row.timestamp as string,
            receivedAt: row.received_at as string,
            processedAt: row.processed_at as string | null,
            data: JSON.parse(row.data as string),
            metadata: JSON.parse(row.metadata as string),
            status: row.status as EventStatus,
            workflowIds: row.workflow_ids ? JSON.parse(row.workflow_ids as string) : null,
            createdAt: row.created_at as string,
        };
    }
}
