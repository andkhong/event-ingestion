import type { MessageBatch } from '@cloudflare/workers-types';
import type { Bindings } from '../types/bindings';
import type { EventQueueMessage } from '../types/event';
import { EventRepository } from '../db/repositories/events';
import { WorkflowRepository } from '../db/repositories/workflows';
import { ExecutionRepository } from '../db/repositories/executions';
import { processEvent } from '../etl/pipeline';
import { matchWorkflows } from '../workflow/matcher';
import { WorkflowExecutor } from '../workflow/executor';

/**
 * Queue consumer for processing events.
 */
export async function handleQueue(
    batch: MessageBatch<EventQueueMessage>,
    env: Bindings
): Promise<void> {
    const eventRepo = new EventRepository(env.DB);
    const workflowRepo = new WorkflowRepository(env.DB);
    const execRepo = new ExecutionRepository(env.DB);
    const executor = new WorkflowExecutor(env.RESEND_API_KEY);

    for (const message of batch.messages) {
        const { eventId, organizationId } = message.body;

        try {
            // 1. Fetch the event
            const event = await eventRepo.findById(organizationId, eventId);
            if (!event) {
                console.error(`Event not found: ${eventId}`);
                message.ack();
                continue;
            }

            // 2. Update status to processing
            await eventRepo.updateStatus(eventId, 'processing');

            // 3. Run ETL pipeline
            const processedEvent = await processEvent(event);

            // 4. Get enabled workflows for this org
            const workflows = await workflowRepo.findEnabled(organizationId);

            // 5. Match workflows
            const matchedWorkflows = matchWorkflows(processedEvent, workflows);

            // 6. Execute matched workflows
            const workflowIds: string[] = [];

            for (const workflow of matchedWorkflows) {
                workflowIds.push(workflow.id);

                // Create execution record
                const execution = await execRepo.create(
                    workflow.id,
                    eventId,
                    organizationId
                );

                // Update to running
                await execRepo.updateStatus(execution.id, 'running');

                // Execute workflow
                const result = await executor.execute(workflow, processedEvent);

                // Update execution status
                await execRepo.updateStatus(
                    execution.id,
                    result.success ? 'completed' : 'failed',
                    result.results,
                    result.error
                );
            }

            // 7. Mark event as completed
            await eventRepo.updateStatus(eventId, 'completed', workflowIds);

            // Acknowledge the message
            message.ack();

        } catch (error) {
            console.error(`Error processing event ${eventId}:`, error);

            // Update event status to failed
            await eventRepo.updateStatus(eventId, 'failed');

            // Retry the message (will be requeued)
            message.retry();
        }
    }
}
