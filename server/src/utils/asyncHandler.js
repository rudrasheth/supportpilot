/**
 * Express 4 does not catch rejected promises from async handlers; without this wrapper a thrown
 * error would hang the request instead of reaching the central errorHandler.
 */
export function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}
