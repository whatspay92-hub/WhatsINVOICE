export class AppError extends Error {
  readonly code: string;
  readonly statusCode: number;
  readonly details?: unknown;
  readonly isOperational: boolean;

  constructor(
    message: string,
    options: {
      code: string;
      statusCode?: number;
      details?: unknown;
      cause?: unknown;
      isOperational?: boolean;
    },
  ) {
    super(message, { cause: options.cause });
    this.name = this.constructor.name;
    this.code = options.code;
    this.statusCode = options.statusCode ?? 500;
    this.details = options.details;
    this.isOperational = options.isOperational ?? true;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super(message, { code: 'VALIDATION_ERROR', statusCode: 400, details });
  }
}

export class AuthenticationError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, { code: 'AUTHENTICATION_ERROR', statusCode: 401 });
  }
}

export class AuthorizationError extends AppError {
  constructor(message = 'Insufficient permissions') {
    super(message, { code: 'AUTHORIZATION_ERROR', statusCode: 403 });
  }
}

export class NotFoundError extends AppError {
  constructor(resource = 'Resource') {
    super(`${resource} not found`, { code: 'NOT_FOUND', statusCode: 404 });
  }
}

export class ConflictError extends AppError {
  constructor(message: string, details?: unknown) {
    super(message, { code: 'CONFLICT', statusCode: 409, details });
  }
}

export class RateLimitError extends AppError {
  constructor(message = 'Too many requests') {
    super(message, { code: 'RATE_LIMIT', statusCode: 429 });
  }
}

export class PaymentError extends AppError {
  constructor(message: string, details?: unknown) {
    super(message, { code: 'PAYMENT_ERROR', statusCode: 502, details });
  }
}

export class WhatsAppError extends AppError {
  constructor(message: string, details?: unknown) {
    super(message, { code: 'WHATSAPP_ERROR', statusCode: 502, details });
  }
}

export class StorageError extends AppError {
  constructor(message: string, details?: unknown) {
    super(message, { code: 'STORAGE_ERROR', statusCode: 502, details });
  }
}

export class InvoiceGenerationError extends AppError {
  constructor(message: string, details?: unknown) {
    super(message, { code: 'INVOICE_GENERATION_ERROR', statusCode: 500, details });
  }
}

export class WebhookError extends AppError {
  constructor(message: string, details?: unknown) {
    super(message, { code: 'WEBHOOK_ERROR', statusCode: 400, details });
  }
}

export function toErrorResponse(error: unknown, requestId: string) {
  if (error instanceof AppError) {
    return {
      statusCode: error.statusCode,
      body: {
        code: error.code,
        message: error.message,
        requestId,
        details: error.details,
      },
    };
  }

  return {
    statusCode: 500,
    body: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
      requestId,
    },
  };
}
