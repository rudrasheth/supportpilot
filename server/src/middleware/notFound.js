import { ApiError } from '../utils/ApiError.js';

/** Runs after every router: anything reaching it matched no route. */
export function notFound(req, _res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
}
