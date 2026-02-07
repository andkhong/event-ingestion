import type { Event, EventMetadata } from '../types/event';
import { parseUserAgent } from './enrichment/user-agent';

/**
 * ETL Pipeline for processing events.
 * Transform and enrich event data before workflow matching.
 */
export interface ProcessedEvent extends Event {
    metadata: EventMetadata & {
        browser: string;
        device: string;
        os: string;
        processedAt: string;
    };
}

export async function processEvent(event: Event): Promise<ProcessedEvent> {
    // Parse user agent
    const parsed = parseUserAgent(event.metadata.userAgent);

    // Enrich metadata
    const enrichedMetadata = {
        ...event.metadata,
        browser: parsed.browser,
        device: parsed.device,
        os: parsed.os,
        processedAt: new Date().toISOString(),
    };

    return {
        ...event,
        metadata: enrichedMetadata,
    };
}
