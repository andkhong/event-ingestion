import type { Action, ActionContext } from './base';
import type { ActionResult } from '../../types/workflow';
import { processTemplateObject } from '../../utils/template';

interface EmailConfig {
    to: string | string[];
    from?: string;
    subject: string;
    body: string;
}

export class EmailAction implements Action {
    type = 'email';

    async execute(rawConfig: Record<string, unknown>, context: ActionContext): Promise<ActionResult> {
        const startTime = Date.now();
        const actionId = 'email';

        // Process templates in config
        const config = processTemplateObject(rawConfig, {
            event: context.event,
            data: context.event.data,
            metadata: context.event.metadata,
        }) as unknown as EmailConfig;

        // If no Resend API key, log and mock success (for demo)
        if (!context.resendApiKey) {
            console.log('[EMAIL ACTION - MOCK] Would send email:', {
                to: config.to,
                from: config.from || 'noreply@example.com',
                subject: config.subject,
                bodyPreview: config.body.substring(0, 100),
            });

            return {
                actionId,
                status: 'success',
                output: { mock: true, message: 'Email action simulated (no API key configured)' },
                durationMs: Date.now() - startTime,
            };
        }

        try {
            const recipients = Array.isArray(config.to) ? config.to : [config.to];

            const response = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${context.resendApiKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    from: config.from || 'onboarding@resend.dev',
                    to: recipients,
                    subject: config.subject,
                    html: config.body,
                }),
            });

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Resend API error: ${error}`);
            }

            const result = await response.json();

            return {
                actionId,
                status: 'success',
                output: result,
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
