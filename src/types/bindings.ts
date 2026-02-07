import type { D1Database, KVNamespace } from '@cloudflare/workers-types';

export interface Bindings {
    DB: D1Database;
    KV: KVNamespace;
    RESEND_API_KEY: string;
}

export type HonoEnv = {
    Bindings: Bindings;
    Variables: {
        organizationId: string;
    };
};
