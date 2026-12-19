import { jest } from '@jest/globals';
import mongoose from 'mongoose';
import { z } from 'zod';
import { createErrorHandler } from '../../src/middleware/errorHandler.js';
import { ApiError } from '../../src/utils/ApiError.js';

function createRes() {
  return {
    headersSent: false,
    statusCode: undefined,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

function handle(error, { exposeStack = false } = {}) {
  const res = createRes();
  const next = jest.fn();
  createErrorHandler({ exposeStack })(error, { method: 'GET', originalUrl: '/test' }, res, next);
  return { res, next };
}

describe('errorHandler', () => {
  it('passes ApiError status, code and message through', () => {
    const { res } = handle(ApiError.notFound('Bot not found'));

    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({ error: { code: 'NOT_FOUND', message: 'Bot not found' } });
  });

  it('includes details when the ApiError has them', () => {
    const { res } = handle(ApiError.conflict('Taken', { fields: ['email'] }));
    expect(res.body.error.details).toEqual({ fields: ['email'] });
  });

  it('maps a ZodError to 400 VALIDATION_ERROR with per-field details', () => {
    const { error } = z.object({ email: z.string().email() }).safeParse({ email: 'nope' });
    const { res } = handle(error);

    expect(res.statusCode).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual([{ path: 'email', message: expect.any(String) }]);
  });

  it('maps a Mongoose CastError (bad ObjectId) to 400 INVALID_ID', () => {
    const { res } = handle(new mongoose.Error.CastError('ObjectId', 'abc', '_id'));

    expect(res.statusCode).toBe(400);
    expect(res.body.error.code).toBe('INVALID_ID');
  });

  it('maps a Mongoose ValidationError to 400 with field details', () => {
    // Built by hand: compiling a model with no connection would leave Mongoose's buffering timer
    // running and keep the Jest worker alive.
    const validationError = new mongoose.Error.ValidationError();
    validationError.addError(
      'name',
      new mongoose.Error.ValidatorError({ path: 'name', message: 'Path `name` is required.' }),
    );
    const { res } = handle(validationError);

    expect(res.statusCode).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual([{ path: 'name', message: expect.any(String) }]);
  });

  it('maps a MongoDB duplicate-key error to 409 CONFLICT naming the field', () => {
    const duplicate = Object.assign(new Error('E11000 duplicate key'), {
      code: 11000,
      keyValue: { email: 'a@b.co' },
    });
    const { res } = handle(duplicate);

    expect(res.statusCode).toBe(409);
    expect(res.body.error).toEqual({
      code: 'CONFLICT',
      message: 'email already in use',
      details: { fields: ['email'] },
    });
  });

  it.each([
    ['entity.parse.failed', 400, 'INVALID_JSON'],
    ['entity.too.large', 413, 'PAYLOAD_TOO_LARGE'],
  ])('maps body-parser %s to %i %s', (type, status, code) => {
    const { res } = handle(Object.assign(new Error('body error'), { type }));

    expect(res.statusCode).toBe(status);
    expect(res.body.error.code).toBe(code);
  });

  it('hides the real message and stack of unexpected errors', () => {
    const { res } = handle(new Error('connection string mongodb://admin:hunter2@db'));

    expect(res.statusCode).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(res.body)).not.toMatch(/hunter2/);
    expect(res.body.error.stack).toBeUndefined();
  });

  it('exposes the stack of unexpected errors only when asked (development)', () => {
    const unexpected = handle(new Error('boom'), { exposeStack: true }).res;
    const expected = handle(ApiError.badRequest(), { exposeStack: true }).res;

    expect(unexpected.body.error.stack).toMatch(/boom/);
    expect(expected.body.error.stack).toBeUndefined();
  });

  it('delegates to Express when the response has already started streaming', () => {
    const res = createRes();
    res.headersSent = true;
    const next = jest.fn();
    const error = new Error('mid-stream');

    createErrorHandler({ exposeStack: false })(error, { method: 'POST' }, res, next);

    expect(next).toHaveBeenCalledWith(error);
    expect(res.statusCode).toBeUndefined();
  });
});
