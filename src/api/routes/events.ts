import { Hono } from 'hono';
import type { HonoEnv } from '../../types/bindings';
import { EventRepository } from '../../db/repositories/events';
import { WorkflowRepository } from '../../db/repositories/workflows';
import { ExecutionRepository } from '../../db/repositories/executions';
import { validateBody, validateQuery } from '../middleware/validation';
import { EventInputSchema, BatchEventInputSchema, EventQuerySchema } from '../../types/event';
import type { EventInput, BatchEventInput, EventQuery, EventMetadata, Event } from '../../types/event';
import { NotFoundError } from '../../utils/errors';
import { processEvent } from '../../etl/pipeline';
import { matchWorkflows } from '../../workflow/matcher';
import { WorkflowExecutor } from '../../workflow/executor';

const events = new Hono<HonoEnv>();

// Extract metadata from request headers
function extractMetadata(c: { req: { header: (name: string) => string | undefined } }): EventMetadata {
    return {
        userAgent: c.req.header('User-Agent'),
        ipAddress: c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For'),
        country: c.req.header('CF-IPCountry'),
        headers: {
            contentType: c.req.header('Content-Type') || '',
            accept: c.req.header('Accept') || '',
        },
        source: 'api',
    };
}

// Process event synchronously (run ETL and trigger workflows)
async function processEventSync(
    event: Event,
    env: { DB: D1Database; RESEND_API_KEY?: string }
): Promise<{ workflowIds: string[] }> {
    const eventRepo = new EventRepository(env.DB);
    const workflowRepo = new WorkflowRepository(env.DB);
    const execRepo = new ExecutionRepository(env.DB);
    const executor = new WorkflowExecutor(env.RESEND_API_KEY);

    try {
        // Update status to processing
        await eventRepo.updateStatus(event.id, 'processing');

        // Run ETL pipeline
        const processedEvent = await processEvent(event);

        // Get enabled workflows
        const workflows = await workflowRepo.findEnabled(event.organizationId);

        // Match workflows
        const matchedWorkflows = matchWorkflows(processedEvent, workflows);

        // Execute matched workflows
        const workflowIds: string[] = [];

        for (const workflow of matchedWorkflows) {
            workflowIds.push(workflow.id);

            const execution = await execRepo.create(workflow.id, event.id, event.organizationId);
            await execRepo.updateStatus(execution.id, 'running');

            const result = await executor.execute(workflow, processedEvent);

            await execRepo.updateStatus(
                execution.id,
                result.success ? 'completed' : 'failed',
                result.results,
                result.error
            );
        }

        // Mark event as completed
        await eventRepo.updateStatus(event.id, 'completed', workflowIds);

        return { workflowIds };
    } catch (error) {
        await eventRepo.updateStatus(event.id, 'failed');
        throw error;
    }
}

// POST /api/v1/events - Ingest single event
events.post('/', validateBody(EventInputSchema), async (c) => {
    const organizationId = c.get('organizationId');
    const input = c.get('validatedBody' as never) as EventInput;
    const metadata = extractMetadata(c);

    const eventRepo = new EventRepository(c.env.DB);
    const event = await eventRepo.create(organizationId, input, metadata);

    // Process event synchronously (no queue on free plan)
    const { workflowIds } = await processEventSync(event, c.env);

    return c.json({
        success: true,
        data: {
            id: event.id,
            status: 'completed',
            workflowsTriggered: workflowIds.length
        }
    }, 201);
});

// POST /api/v1/events/batch - Ingest multiple events
events.post('/batch', validateBody(BatchEventInputSchema), async (c) => {
    const organizationId = c.get('organizationId');
    const input = c.get('validatedBody' as never) as BatchEventInput;
    const metadata = extractMetadata(c);

    const eventRepo = new EventRepository(c.env.DB);
    const createdEvents = await eventRepo.createBatch(organizationId, input.events, metadata);

    // Process all events synchronously
    const results = [];
    for (const event of createdEvents) {
        const { workflowIds } = await processEventSync(event, c.env);
        results.push({ id: event.id, workflowsTriggered: workflowIds.length });
    }

    return c.json({
        success: true,
        data: {
            count: createdEvents.length,
            events: results,
        },
    }, 201);
});

// GET /api/v1/events/:id - Get single event
events.get('/:id', async (c) => {
    const organizationId = c.get('organizationId');
    const id = c.req.param('id');

    const eventRepo = new EventRepository(c.env.DB);
    const event = await eventRepo.findById(organizationId, id);

    if (!event) {
        throw new NotFoundError('Event', id);
    }

    return c.json({ success: true, data: event });
});

// GET /api/v1/events - Query events
events.get('/', validateQuery(EventQuerySchema), async (c) => {
    const organizationId = c.get('organizationId');
    const query = c.get('validatedQuery' as never) as EventQuery;

    const eventRepo = new EventRepository(c.env.DB);
    const { events: results, total } = await eventRepo.findMany(organizationId, query);

    return c.json({
        success: true,
        data: results,
        pagination: {
            total,
            limit: query.limit,
            offset: query.offset,
        },
    });
});

export default events;
