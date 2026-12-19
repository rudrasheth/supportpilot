import mongoose from 'mongoose';
import multer from 'multer';
import { ZodError } from 'zod';
import { isDevelopment } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';

const VALIDATION_MESSAGE = 'Some fields are invalid';
// Enough for any real form; stops a crafted body from turning into a megabyte-sized 400 response.
const MAX_ISSUE_DETAILS = 20;

function formatZodIssues(issues) {
  return issues
    .slice(0, MAX_ISSUE_DETAILS)
    .map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
}

function formatMongooseValidation(error) {
  return Object.values(error.errors).map((fieldError) => ({
    path: fieldError.path,
    message: fieldError.message,
  }));
}

/**
 * Maps any thrown value to an ApiError, so every failure leaves the API in the same shape.
 * Anything not recognised becomes a generic 500 — its real message never reaches the client.
 */
export function toApiError(error) {
  if (error instanceof ApiError) return error;

  if (error instanceof ZodError) {
    return new ApiError(400, 'VALIDATION_ERROR', VALIDATION_MESSAGE, formatZodIssues(error.issues));
  }
  if (error instanceof mongoose.Error.CastError) {
    return new ApiError(400, 'INVALID_ID', `Invalid value for ${error.path}`);
  }
  if (error instanceof mongoose.Error.ValidationError) {
    const details = formatMongooseValidation(error);
    return new ApiError(400, 'VALIDATION_ERROR', VALIDATION_MESSAGE, details);
  }
  // MongoDB duplicate-key error (unique index violated).
  if (error?.code === 11000) {
    const fields = Object.keys(error.keyValue ?? {});
    const message = fields.length > 0 ? `${fields.join(', ')} already in use` : 'Duplicate value';
    return ApiError.conflict(message, fields.length > 0 ? { fields } : undefined);
  }
  // body-parser tags its errors with `type`.
  if (error?.type === 'entity.parse.failed') {
    return new ApiError(400, 'INVALID_JSON', 'Request body is not valid JSON');
  }
  if (error?.type === 'entity.too.large') {
    return new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  }
  if (error instanceof multer.MulterError) {
    return error.code === 'LIMIT_FILE_SIZE'
      ? new ApiError(413, 'PAYLOAD_TOO_LARGE', 'File is larger than 5 MB')
      : ApiError.badRequest(`Upload rejected: ${error.message}`);
  }

  return new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong on our side');
}

/**
 * Factory so tests can turn stack exposure on and off; the app uses the exported `errorHandler`,
 * which only exposes stacks in development.
 */
export function createErrorHandler({ exposeStack }) {
  // Express recognises error middleware by its 4-argument signature.
  return function errorHandler(error, req, res, next) {
    // A streaming (SSE) response may already be underway; Express's default handler closes it.
    if (res.headersSent) return next(error);

    const apiError = toApiError(error);
    if (apiError.status >= 500) {
      logger.error('Unhandled error', {
        method: req.method,
        path: req.originalUrl,
        message: error?.message,
        stack: error?.stack,
      });
    }

    const body = { error: { code: apiError.code, message: apiError.message } };
    if (apiError.details !== undefined) body.error.details = apiError.details;
    if (exposeStack && apiError.status >= 500) body.error.stack = error?.stack;

    return res.status(apiError.status).json(body);
  };
}

export const errorHandler = createErrorHandler({ exposeStack: isDevelopment });
