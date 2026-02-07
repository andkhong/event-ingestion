import type { Event } from '../../types/event';
import type { ActionResult } from '../../types/workflow';

export interface ActionContext {
    event: Event;
    resendApiKey?: string;
}

export interface Action {
    type: string;
    execute(config: Record<string, unknown>, context: ActionContext): Promise<ActionResult>;
}
