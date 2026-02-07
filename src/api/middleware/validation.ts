import { createMiddleware } from 'hono/factory';
import type { HonoEnv } from '../../types/bindings';
import type { ZodSchema } from 'zod';
import { ValidationError } from '../../utils/errors';

export function validateBody<T>(schema: ZodSchema<T>) {
    return createMiddleware<HonoEnv>(async (c, next) => {
        const body = await c.req.json();
        const result = schema.safeParse(body);

        if (!result.success) {
            throw new ValidationError('Invalid request body', result.error.flatten());
        }

        c.set('validatedBody' as never, result.data as never);
        await next();
    });
}

export function validateQuery<T>(schema: ZodSchema<T>) {
    return createMiddleware<HonoEnv>(async (c, next) => {
        const query = c.req.query();
        const result = schema.safeParse(query);

        if (!result.success) {
            throw new ValidationError('Invalid query parameters', result.error.flatten());
        }

        c.set('validatedQuery' as never, result.data as never);
        await next();
    });
}
