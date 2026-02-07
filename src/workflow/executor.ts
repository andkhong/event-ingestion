import type { Workflow, WorkflowAction, ActionResult } from '../types/workflow';
import type { Event } from '../types/event';
import type { Action, ActionContext } from './actions/base';
import { EmailAction } from './actions/email';
import { WebhookAction } from './actions/webhook';

/**
 * Execute a workflow's actions for a given event.
 */
export class WorkflowExecutor {
    private actions: Map<string, Action>;

    constructor(private resendApiKey?: string) {
        this.actions = new Map([
            ['email', new EmailAction()],
            ['webhook', new WebhookAction()],
        ]);
    }

    async execute(workflow: Workflow, event: Event): Promise<{
        success: boolean;
        results: ActionResult[];
        error?: string;
    }> {
        const context: ActionContext = {
            event,
            resendApiKey: this.resendApiKey,
        };

        // Sort actions by order
        const sortedActions = [...workflow.actions].sort((a, b) => a.order - b.order);

        const results: ActionResult[] = [];
        let hasError = false;
        let errorMessage: string | undefined;

        if (workflow.config.executionMode === 'parallel') {
            // Execute all actions in parallel
            const promises = sortedActions.map(action => this.executeAction(action, context));
            const actionResults = await Promise.all(promises);
            results.push(...actionResults);

            hasError = actionResults.some(r => r.status === 'failure');
            if (hasError) {
                const failedAction = actionResults.find(r => r.status === 'failure');
                errorMessage = failedAction?.error;
            }
        } else {
            // Execute actions sequentially
            for (const action of sortedActions) {
                const result = await this.executeAction(action, context);
                results.push(result);

                if (result.status === 'failure') {
                    hasError = true;
                    errorMessage = result.error;

                    // Stop execution if continueOnError is false
                    if (!workflow.config.continueOnError) {
                        break;
                    }
                }
            }
        }

        return {
            success: !hasError,
            results,
            error: errorMessage,
        };
    }

    private async executeAction(action: WorkflowAction, context: ActionContext): Promise<ActionResult> {
        const handler = this.actions.get(action.type);

        if (!handler) {
            return {
                actionId: action.id,
                status: 'failure',
                error: `Unknown action type: ${action.type}`,
                durationMs: 0,
            };
        }

        try {
            const result = await handler.execute(action.config, context);
            return { ...result, actionId: action.id };
        } catch (error) {
            return {
                actionId: action.id,
                status: 'failure',
                error: error instanceof Error ? error.message : 'Unexpected error during action execution',
                durationMs: 0,
            };
        }
    }
}
