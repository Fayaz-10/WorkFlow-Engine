import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/app-error';
import logger from '../utils/logger';

interface ErrorResponse {
  success: boolean;
  message: string;
  error?: string;
  errors?: Array<{ field: string; message: string }>;
  code?: string;
  timestamp: string;
  path?: string;
}

export const errorMiddleware = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const timestamp = new Date().toISOString();
  const path = req.originalUrl;

  if (err instanceof AppError) {
    logger.error(`Operational Error: ${err.message}`, {
      statusCode: err.statusCode,
      isOperational: err.isOperational,
      errors: err.errors,
      stack: err.stack,
      path,
    });

    const response: ErrorResponse = {
      success: false,
      message: err.message,
      error: err.message,
      errors: err.errors,
      timestamp,
      path,
    };

    res.status(err.statusCode).json(response);
    return;
  }

  // Handle Zod validation errors
  if (err.name === 'ZodError') {
    logger.error('Validation Error', {
      errors: (err as any).errors,
      path,
    });

    const response: ErrorResponse = {
      success: false,
      message: 'Validation failed',
      error: 'VALIDATION_ERROR',
      errors: (err as any).errors.map((e: any) => ({
        field: e.path.join('.'),
        message: e.message,
      })),
      timestamp,
      path,
    };

    res.status(400).json(response);
    return;
  }

  // Handle Prisma errors specifically
  const prismaError = err as any;
  if (prismaError.code) {
    logger.error('Prisma Error', {
      code: prismaError.code,
      message: prismaError.message,
      meta: prismaError.meta,
      path,
    });

    let message = 'Database operation failed';
    let statusCode = 500;
    let errorCode = 'DATABASE_ERROR';

    if (prismaError.code === 'P2002') {
      message = `A record with this value already exists: ${prismaError.meta?.target?.join(', ') || 'unique constraint'}`;
      statusCode = 409;
      errorCode = 'DUPLICATE_RECORD';
    } else if (prismaError.code === 'P2025') {
      message = 'The record you are trying to update or delete does not exist';
      statusCode = 404;
      errorCode = 'RECORD_NOT_FOUND';
    } else if (prismaError.code === 'P2003') {
      message = `Cannot process request: related record does not exist`;
      statusCode = 400;
      errorCode = 'FOREIGN_KEY_ERROR';
    } else if (prismaError.code === 'P2014') {
      message = 'The change you are trying to make would violate a required relation';
      statusCode = 400;
      errorCode = 'RELATION_VIOLATION';
    } else if (prismaError.code === 'P2016') {
      message = 'Query interpretation error';
      statusCode = 400;
      errorCode = 'QUERY_ERROR';
    }

    const response: ErrorResponse = {
      success: false,
      message,
      error: errorCode,
      code: prismaError.code,
      timestamp,
      path,
    };

    res.status(statusCode).json(response);
    return;
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    logger.error('JWT Error', {
      message: err.message,
      path,
    });

    const response: ErrorResponse = {
      success: false,
      message: 'Invalid authentication token',
      error: 'INVALID_TOKEN',
      timestamp,
      path,
    };

    res.status(401).json(response);
    return;
  }

  if (err.name === 'TokenExpiredError') {
    logger.error('JWT Token Expired', {
      message: err.message,
      path,
    });

    const response: ErrorResponse = {
      success: false,
      message: 'Your session has expired. Please log in again',
      error: 'TOKEN_EXPIRED',
      timestamp,
      path,
    };

    res.status(401).json(response);
    return;
  }

  // Handle generic Node.js errors
  if (err.name === 'CastError') {
    const response: ErrorResponse = {
      success: false,
      message: 'Invalid ID format',
      error: 'INVALID_ID_FORMAT',
      timestamp,
      path,
    };

    res.status(400).json(response);
    return;
  }

  logger.error('Unexpected Error', {
    name: err.name,
    message: err.message,
    stack: err.stack,
    path,
  });

  // Don't expose internal error details in production
  const isProduction = process.env.NODE_ENV === 'production';
  
  const response: ErrorResponse = {
    success: false,
    message: isProduction ? 'An unexpected error occurred. Please try again later.' : err.message,
    error: isProduction ? 'INTERNAL_ERROR' : err.name,
    timestamp,
    path,
  };

  res.status(500).json(response);
};

export const notFoundMiddleware = (req: Request, res: Response): void => {
  logger.warn(`Route not found: ${req.method} ${req.originalUrl}`);
  
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
    error: 'ROUTE_NOT_FOUND',
    timestamp: new Date().toISOString(),
    path: req.originalUrl,
  });
};

export default errorMiddleware;
