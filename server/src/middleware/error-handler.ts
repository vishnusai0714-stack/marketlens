import type { ErrorRequestHandler, RequestHandler } from 'express';
import multer from 'multer';
import { Prisma } from '../generated/prisma/client.js';
import { AppError } from '../lib/app-error.js';
import type { ErrorDetail } from '../lib/app-error.js';
import { env } from '../config/env.js';

function uniqueConstraintText(meta: unknown): string {
  if (!meta || typeof meta !== 'object') return '';

  const record = meta as Record<string, unknown>;
  const parts: string[] = [];

  const target = record.target;
  if (Array.isArray(target)) parts.push(target.map(String).join(','));
  else if (typeof target === 'string') parts.push(target);

  const adapter = record.driverAdapterError;
  if (adapter && typeof adapter === 'object') {
    const cause = (adapter as Record<string, unknown>).cause;
    if (cause && typeof cause === 'object') {
      const causeRecord = cause as Record<string, unknown>;
      const constraint = causeRecord.constraint;
      if (constraint && typeof constraint === 'object') {
        const index = (constraint as Record<string, unknown>).index;
        if (typeof index === 'string') parts.push(index);
      }
      if (typeof causeRecord.originalMessage === 'string') parts.push(causeRecord.originalMessage);
    }
  }

  return parts.join(' ').toLowerCase();
}

function fieldFromMeta(meta: unknown): 'name' | 'website' | null {
  const text = uniqueConstraintText(meta);
  if (text.includes('website')) return 'website';
  if (text.includes('name')) return 'name';
  return null;
}

function send(
  res: Parameters<ErrorRequestHandler>[2],
  statusCode: number,
  code: string,
  message: string,
  details?: ErrorDetail[],
): void {
  res.status(statusCode).json({
    error: {
      code,
      message,
      ...(details && details.length > 0 ? { details } : {}),
      requestId: res.locals.requestId,
    },
  });
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    send(res, error.statusCode, error.code, error.message, error.details);
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      const field = fieldFromMeta(error.meta);
      const message =
        field === 'website'
          ? 'A competitor with this website already exists'
          : field === 'name'
            ? 'A competitor with this name already exists'
            : 'A record with these values already exists';

      send(
        res,
        409,
        'CONFLICT',
        message,
        field ? [{ path: field, message }] : undefined,
      );
      return;
    }

    if (error.code === 'P2025') {
      send(res, 404, 'NOT_FOUND', 'Resource not found');
      return;
    }

    if (error.code === 'P2003') {
      send(res, 409, 'CONFLICT', 'This record is still referenced by other data');
      return;
    }

    console.error(`[${String(res.locals.requestId)}] Prisma error ${error.code}`, error);
    send(res, 500, 'DATABASE_ERROR', 'The database could not complete the request');
    return;
  }

  if (error instanceof Prisma.PrismaClientValidationError) {
    send(res, 400, 'INVALID_QUERY', 'The request contained an invalid query');
    return;
  }

  if (error instanceof Prisma.PrismaClientInitializationError) {
    console.error(`[${String(res.locals.requestId)}] Database unavailable`, error.message);
    send(res, 503, 'DATABASE_UNAVAILABLE', 'The database is temporarily unavailable');
    return;
  }

  const status =
    typeof error === 'object' && error !== null && 'status' in error
      ? Number((error as { status?: unknown }).status)
      : undefined;

  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      send(res, 413, 'PAYLOAD_TOO_LARGE', 'File too large. Maximum size is 10 MB.');
      return;
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      send(res, 400, 'BAD_REQUEST', 'Unexpected file field');
      return;
    }
    send(res, 400, 'BAD_REQUEST', error.message);
    return;
  }

  if (status === 413) {
    send(res, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
    return;
  }

  if (status === 400) {
    send(res, 400, 'BAD_REQUEST', 'The request body could not be parsed');
    return;
  }

  console.error(`[${String(res.locals.requestId)}] Unhandled error`, error);

  const message =
    env.NODE_ENV === 'production' ? 'An unexpected error occurred' : String(error);
  send(res, 500, 'INTERNAL_ERROR', message);
};

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new AppError(404, 'NOT_FOUND', `Route ${req.method} ${req.originalUrl} was not found`));
};
