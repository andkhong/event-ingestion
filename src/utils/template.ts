/**
 * Simple template variable replacement.
 * Replaces {{variable}} with values from the context.
 * Supports nested paths like {{data.user.email}}
 */
export function renderTemplate(template: string, context: Record<string, unknown>): string {
    return template.replace(/\{\{([^}]+)\}\}/g, (match, path) => {
        const value = getNestedValue(context, path.trim());
        if (value === undefined || value === null) {
            return match; // Keep original if not found
        }
        return String(value);
    });
}

/**
 * Get nested value from object using dot notation
 */
function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
    const parts = path.split('.');
    let current: unknown = obj;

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

/**
 * Process an object recursively, replacing template variables in all string values
 */
export function processTemplateObject<T>(obj: T, context: Record<string, unknown>): T {
    if (typeof obj === 'string') {
        return renderTemplate(obj, context) as T;
    }

    if (Array.isArray(obj)) {
        return obj.map(item => processTemplateObject(item, context)) as T;
    }

    if (obj !== null && typeof obj === 'object') {
        const result: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(obj)) {
            result[key] = processTemplateObject(value, context);
        }
        return result as T;
    }

    return obj;
}
