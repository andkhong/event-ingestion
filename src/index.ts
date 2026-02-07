import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { HonoEnv } from './types/bindings';

import { authMiddleware } from './api/middleware/auth';
import { handleError } from './utils/errors';

import eventsRouter from './api/routes/events';
import workflowsRouter from './api/routes/workflows';
import healthRouter from './api/routes/health';

// Create Hono app
const app = new Hono<HonoEnv>();

// Global middleware
app.use('*', cors());

// Error handling
app.onError((err, c) => {
    return handleError(err);
});

// Health check (no auth required)
app.route('/health', healthRouter);

// API routes (require auth)
const api = new Hono<HonoEnv>();
api.use('*', authMiddleware);
api.route('/events', eventsRouter);
api.route('/workflows', workflowsRouter);

app.route('/api/v1', api);

// Root route
app.get('/', (c) => {
    return c.json({
        name: 'Event Ingestion API',
        version: '1.0.0',
        docs: '/api/v1',
    });
});

// 404 handler
app.notFound((c) => {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Route not found' } }, 404);
});

// Export for Cloudflare Workers (no queue handler for free plan)
export default {
    fetch: app.fetch,
};
