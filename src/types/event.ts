import { z } from 'zod';

// Event metadata schema
export const EventMetadataSchema = z.object({
    userId: z.string().optional(),
    sessionId: z.string().optional(),
    userAgent: z.string().optional(),
    browser: z.string().optional(),
    device: z.string().optional(),
    os: z.string().optional(),
    ipAddress: z.string().optional(),
    country: z.string().optional(),
    region: z.string().optional(),
    city: z.string().optional(),
    headers: z.record(z.string()).optional(),
    source: z.string().optional(),
    version: z.string().optional(),
    customFields: z.record(z.unknown()).optional(),
});

// Event input schema (what clients send)
export const EventInputSchema = z.object({
    eventType: z.string().min(1).max(255),
    data: z.record(z.unknown()),
    timestamp: z.string().datetime().optional(),
    metadata: EventMetadataSchema.optional(),
});

// Batch event input
export const BatchEventInputSchema = z.object({
    events: z.array(EventInputSchema).min(1).max(100),
});

// Event query params
export const EventQuerySchema = z.object({
    eventType: z.string().optional(),
    status: z.enum(['pending', 'processing', 'completed', 'failed']).optional(),
    limit: z.coerce.number().min(1).max(100).default(20),
    offset: z.coerce.number().min(0).default(0),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
});

// Event status type
export type EventStatus = 'pending' | 'processing' | 'completed' | 'failed';

// Full event interface (database record)
export interface Event {
    id: string;
    organizationId: string;
    eventType: string;
    timestamp: string;
    receivedAt: string;
    processedAt: string | null;
    data: Record<string, unknown>;
    metadata: EventMetadata;
    status: EventStatus;
    workflowIds: string[] | null;
    createdAt: string;
}

export interface EventMetadata {
    userId?: string;
    sessionId?: string;
    userAgent?: string;
    browser?: string;
    device?: string;
    os?: string;
    ipAddress?: string;
    country?: string;
    region?: string;
    city?: string;
    headers?: Record<string, string>;
    source?: string;
    version?: string;
    customFields?: Record<string, unknown>;
}

// Queue message format
export interface EventQueueMessage {
    eventId: string;
    organizationId: string;
}

export type EventInput = z.infer<typeof EventInputSchema>;
export type BatchEventInput = z.infer<typeof BatchEventInputSchema>;
export type EventQuery = z.infer<typeof EventQuerySchema>;
