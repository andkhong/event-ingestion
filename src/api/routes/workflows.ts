import { Hono } from 'hono';
import type { HonoEnv } from '../../types/bindings';
import { WorkflowRepository } from '../../db/repositories/workflows';
import { ExecutionRepository } from '../../db/repositories/executions';
import { validateBody } from '../middleware/validation';
import { WorkflowInputSchema } from '../../types/workflow';
import type { WorkflowInput } from '../../types/workflow';
import { NotFoundError } from '../../utils/errors';

const workflows = new Hono<HonoEnv>();

// POST /api/v1/workflows - Create workflow
workflows.post('/', validateBody(WorkflowInputSchema), async (c) => {
    const organizationId = c.get('organizationId');
    const input = c.get('validatedBody' as never) as WorkflowInput;

    const workflowRepo = new WorkflowRepository(c.env.DB);
    const workflow = await workflowRepo.create(organizationId, input);

    return c.json({ success: true, data: workflow }, 201);
});

// GET /api/v1/workflows - List all workflows
workflows.get('/', async (c) => {
    const organizationId = c.get('organizationId');

    const workflowRepo = new WorkflowRepository(c.env.DB);
    const workflowList = await workflowRepo.findAll(organizationId);

    return c.json({ success: true, data: workflowList });
});

// GET /api/v1/workflows/:id - Get single workflow
workflows.get('/:id', async (c) => {
    const organizationId = c.get('organizationId');
    const id = c.req.param('id');

    const workflowRepo = new WorkflowRepository(c.env.DB);
    const workflow = await workflowRepo.findById(organizationId, id);

    if (!workflow) {
        throw new NotFoundError('Workflow', id);
    }

    return c.json({ success: true, data: workflow });
});

// PUT /api/v1/workflows/:id - Update workflow
workflows.put('/:id', validateBody(WorkflowInputSchema), async (c) => {
    const organizationId = c.get('organizationId');
    const id = c.req.param('id');
    const input = c.get('validatedBody' as never) as WorkflowInput;

    const workflowRepo = new WorkflowRepository(c.env.DB);
    const workflow = await workflowRepo.update(organizationId, id, input);

    if (!workflow) {
        throw new NotFoundError('Workflow', id);
    }

    return c.json({ success: true, data: workflow });
});

// DELETE /api/v1/workflows/:id - Delete workflow
workflows.delete('/:id', async (c) => {
    const organizationId = c.get('organizationId');
    const id = c.req.param('id');

    const workflowRepo = new WorkflowRepository(c.env.DB);
    const deleted = await workflowRepo.delete(organizationId, id);

    if (!deleted) {
        throw new NotFoundError('Workflow', id);
    }

    return c.json({ success: true, message: 'Workflow deleted' });
});

// PATCH /api/v1/workflows/:id/enable - Enable workflow
workflows.patch('/:id/enable', async (c) => {
    const organizationId = c.get('organizationId');
    const id = c.req.param('id');

    const workflowRepo = new WorkflowRepository(c.env.DB);
    const workflow = await workflowRepo.setEnabled(organizationId, id, true);

    if (!workflow) {
        throw new NotFoundError('Workflow', id);
    }

    return c.json({ success: true, data: workflow });
});

// PATCH /api/v1/workflows/:id/disable - Disable workflow
workflows.patch('/:id/disable', async (c) => {
    const organizationId = c.get('organizationId');
    const id = c.req.param('id');

    const workflowRepo = new WorkflowRepository(c.env.DB);
    const workflow = await workflowRepo.setEnabled(organizationId, id, false);

    if (!workflow) {
        throw new NotFoundError('Workflow', id);
    }

    return c.json({ success: true, data: workflow });
});

// GET /api/v1/workflows/:id/executions - Get workflow execution history
workflows.get('/:id/executions', async (c) => {
    const organizationId = c.get('organizationId');
    const id = c.req.param('id');

    // First verify workflow exists
    const workflowRepo = new WorkflowRepository(c.env.DB);
    const workflow = await workflowRepo.findById(organizationId, id);

    if (!workflow) {
        throw new NotFoundError('Workflow', id);
    }

    const execRepo = new ExecutionRepository(c.env.DB);
    const executions = await execRepo.findByWorkflowId(id);

    return c.json({ success: true, data: executions });
});

export default workflows;
