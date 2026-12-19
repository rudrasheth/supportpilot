/**
 * The one error type controllers and services throw on purpose. The central errorHandler turns it
 * into `{ error: { code, message, details? } }` with `status` as the HTTP status.
 * `code` is a stable, machine-readable string clients can branch on; `message` is for humans.
 */
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static badRequest(message = 'Bad request', details) {
    return new ApiError(400, 'BAD_REQUEST', message, details);
  }

  static unauthorized(message = 'Please log in to continue') {
    return new ApiError(401, 'UNAUTHORIZED', message);
  }

  static forbidden(message = 'You do not have access to this resource') {
    return new ApiError(403, 'FORBIDDEN', message);
  }

  static notFound(message = 'Resource not found') {
    return new ApiError(404, 'NOT_FOUND', message);
  }

  static conflict(message = 'This already exists', details) {
    return new ApiError(409, 'CONFLICT', message, details);
  }

  static tooManyRequests(message = 'Too many requests, please slow down') {
    return new ApiError(429, 'RATE_LIMITED', message);
  }

  static badGateway(message = 'The AI service is unavailable right now. Please try again.') {
    return new ApiError(502, 'UPSTREAM_ERROR', message);
  }
}
