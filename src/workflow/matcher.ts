import type { Workflow, Condition } from '../types/workflow';
import type { Event } from '../types/event';

/**
 * Match events to workflows based on event type and conditions.
 */
export function matchWorkflows(event: Event, workflows: Workflow[]): Workflow[] {
    return workflows.filter(workflow => {
        // Check if workflow is enabled
        if (!workflow.enabled) return false;

        // Check event type match
        const { eventType, conditions } = workflow.trigger;

        const eventTypes = Array.isArray(eventType) ? eventType : [eventType];
        if (!eventTypes.includes(event.eventType)) {
            return false;
        }

        // Check additional conditions
        if (conditions && conditions.length > 0) {
            return conditions.every(condition => evaluateCondition(event, condition));
        }

        return true;
    });
}

/**
 * Evaluate a single condition against an event.
 */
function evaluateCondition(event: Event, condition: Condition): boolean {
    const value = getFieldValue(event, condition.field);

    switch (condition.operator) {
        case 'eq':
            return value === condition.value;
        case 'ne':
            return value !== condition.value;
        case 'gt':
            return typeof value === 'number' && value > (condition.value as number);
        case 'lt':
            return typeof value === 'number' && value < (condition.value as number);
        case 'gte':
            return typeof value === 'number' && value >= (condition.value as number);
        case 'lte':
            return typeof value === 'number' && value <= (condition.value as number);
        case 'in':
            return Array.isArray(condition.value) && condition.value.includes(value);
        case 'contains':
            return typeof value === 'string' && value.includes(condition.value as string);
        case 'exists':
            return value !== undefined && value !== null;
        default:
            return false;
    }
}

/**
 * Get field value from event using dot notation path.
 * Supports paths like "data.user.email" or "metadata.country"
 */
function getFieldValue(event: Event, path: string): unknown {
    const parts = path.split('.');
    let current: unknown = event;

    for (const part of parts) {
        if (current === null || current === undefined) {
            return undefined;
        }
        if (typeof current !== 'object') {
            return undefined;
        }
        current = (current as Record<string, unknown>)[part];
    }

    return current;
}
