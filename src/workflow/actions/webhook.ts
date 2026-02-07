import type { Action, ActionContext } from './base';
import type { ActionResult } from '../../types/workflow';
import { processTemplateObject } from '../../utils/template';

interface WebhookConfig {
    url: string;
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    headers?: Record<string, string>;
    body?: Record<string, unknown>;
}

export class WebhookAction implements Action {
    type = 'webhook';

    async execute(rawConfig: Record<string, unknown>, context: ActionContext): Promise<ActionResult> {
        const startTime = Date.now();
        const actionId = 'webhook';

        // Process templates in config
        const config = processTemplateObject(rawConfig, {
            event: context.event,
            data: context.event.data,
            metadata: context.event.metadata,
        }) as unknown as WebhookConfig;

        try {
            const method = config.method || 'POST';
            const headers: Record<string, string> = {
                'Content-Type': 'application/json',
                'User-Agent': 'EventIngestionAPI/1.0',
                ...(config.headers || {}),
            };

            const fetchOptions: RequestInit = {
                method,
                headers,
            };

            // Add body for methods that support it
            if (['POST', 'PUT', 'PATCH'].includes(method) && config.body) {
                fetchOptions.body = JSON.stringify(config.body);
            }

            const response = await fetch(config.url, fetchOptions);
            const responseText = await response.text();

            // Try to parse as JSON
            let responseBody: unknown;
            try {
                responseBody = JSON.parse(responseText);
            } catch {
                responseBody = responseText;
            }

            if (!response.ok) {
                return {
                    actionId,
                    status: 'failure',
                    error: `Webhook returned ${response.status}: ${responseText.substring(0, 200)}`,
                    output: { statusCode: response.status, body: responseBody },
                    durationMs: Date.now() - startTime,
                };
            }

            return {
                actionId,
                status: 'success',
                output: { statusCode: response.status, body: responseBody },
                durationMs: Date.now() - startTime,
            };
        } catch (error) {
            return {
                actionId,
                status: 'failure',
                error: error instanceof Error ? error.message : 'Unknown error',
                durationMs: Date.now() - startTime,
            };
        }
    }
}
