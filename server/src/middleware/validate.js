const REQUEST_PARTS = ['params', 'query', 'body'];

/**
 * Validates request parts against zod schemas, e.g. `validate({ body: signupSchema })`.
 * Parsed (coerced, stripped) values go on `req.validated` rather than back onto `req.query`,
 * so controllers read only data that passed validation. A ZodError is passed to errorHandler,
 * which turns it into a 400 with per-field details.
 */
export function validate(schemas) {
  return (req, _res, next) => {
    try {
      req.validated = {};
      for (const part of REQUEST_PARTS) {
        if (schemas[part]) req.validated[part] = schemas[part].parse(req[part]);
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}
