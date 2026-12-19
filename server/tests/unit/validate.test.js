import { jest } from '@jest/globals';
import { z, ZodError } from 'zod';
import { validate } from '../../src/middleware/validate.js';

function run(schemas, req) {
  const next = jest.fn();
  validate(schemas)(req, {}, next);
  return next;
}

describe('validate middleware', () => {
  it('puts parsed, coerced values on req.validated and calls next()', () => {
    const req = { query: { page: '2' }, body: { name: 'Café' }, params: {} };
    const next = run(
      { query: z.object({ page: z.coerce.number() }), body: z.object({ name: z.string() }) },
      req,
    );

    expect(next).toHaveBeenCalledWith();
    expect(req.validated).toEqual({ query: { page: 2 }, body: { name: 'Café' } });
  });

  it('strips unknown keys and leaves the raw request untouched', () => {
    const req = { body: { name: 'Café', isAdmin: true } };
    run({ body: z.object({ name: z.string() }) }, req);

    expect(req.validated.body).toEqual({ name: 'Café' });
    expect(req.body.isAdmin).toBe(true);
  });

  it('forwards a ZodError to next() when validation fails', () => {
    const schemas = { params: z.object({ botId: z.string().length(24) }) };
    const next = run(schemas, { params: { botId: 'x' } });

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toBeInstanceOf(ZodError);
  });
});
