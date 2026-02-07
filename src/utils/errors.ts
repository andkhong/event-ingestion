export class AppError extends Error {
    constructor(
        public statusCode: number,
        message: string,
        public code?: string
    ) {
        super(message);
        this.name = 'AppError';
    }
}

export class ValidationError extends AppError {
    constructor(message: string, public details?: unknown) {
        super(400, message, 'VALIDATION_ERROR');
        this.name = 'ValidationError';
    }
}

export class AuthenticationError extends AppError {
    constructor(message = 'Invalid or missing API key') {
        super(401, message, 'AUTHENTICATION_ERROR');
        this.name = 'AuthenticationError';
    }
}

export class NotFoundError extends AppError {
    constructor(resource: string, id?: string) {
        super(404, id ? `${resource} with id '${id}' not found` : `${resource} not found`, 'NOT_FOUND');
        this.name = 'NotFoundError';
    }
}

export class ConflictError extends AppError {
    constructor(message: string) {
        super(409, message, 'CONFLICT');
        this.name = 'ConflictError';
    }
}

export function handleError(error: unknown): Response {
    console.error('Error:', error);

    if (error instanceof AppError) {
        return Response.json(
            {
                error: {
                    code: error.code,
                    message: error.message,
                    ...(error instanceof ValidationError && error.details ? { details: error.details } : {}),
                },
            },
            { status: error.statusCode }
        );
    }

    // Unknown error
    return Response.json(
        {
            error: {
                code: 'INTERNAL_ERROR',
                message: 'An unexpected error occurred',
            },
        },
        { status: 500 }
    );
}
