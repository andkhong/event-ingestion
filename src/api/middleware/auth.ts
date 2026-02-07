import { createMiddleware } from 'hono/factory';
import type { HonoEnv } from '../../types/bindings';
import { OrganizationRepository } from '../../db/repositories/organizations';
import { AuthenticationError } from '../../utils/errors';

export const authMiddleware = createMiddleware<HonoEnv>(async (c, next) => {
    const apiKey = c.req.header('X-API-Key');

    if (!apiKey) {
        throw new AuthenticationError('Missing X-API-Key header');
    }

    const orgRepo = new OrganizationRepository(c.env.DB);
    const organization = await orgRepo.findByApiKey(apiKey);

    if (!organization) {
        throw new AuthenticationError('Invalid API key');
    }

    // Store organization ID in context for downstream use
    c.set('organizationId', organization.id);

    await next();
});
