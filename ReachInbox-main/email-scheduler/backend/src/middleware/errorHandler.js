import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

/**
 * Centralized Express error handler.
 * Maps known error types to appropriate HTTP responses.
 * Never exposes stack traces in production.
 */
export function errorHandler(err, req, res, next) {
  const isDev = env.NODE_ENV === 'development';

  // Log with request context
  logger.error(
    {
      err: {
        message: err.message,
        code: err.code,
        status: err.status,
        stack: isDev ? err.stack : undefined,
      },
      req: { method: req.method, url: req.url, userId: req.user?.id },
    },
    'Request error'
  );

  // Zod validation errors
  if (err.name === 'ZodError') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: err.errors?.map((e) => ({ field: e.path.join('.'), message: e.message })),
      },
    });
  }

  // Prisma errors
  if (err.code === 'P2002') {
    return res.status(409).json({
      success: false,
      error: { code: 'DUPLICATE_ENTRY', message: 'Resource already exists' },
    });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Resource not found' },
    });
  }

  // Auth errors
  if (err.name === 'UnauthorizedError' || err.status === 401) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
    });
  }

  if (err.status === 403) {
    return res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'Access denied' },
    });
  }

  // Generic error
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    success: false,
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message:
        env.NODE_ENV === 'production' && status === 500
          ? 'An unexpected error occurred'
          : err.message || 'An unexpected error occurred',
    },
  });
}
