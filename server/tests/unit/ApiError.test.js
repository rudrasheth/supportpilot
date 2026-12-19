import { ApiError } from '../../src/utils/ApiError.js';

describe('ApiError', () => {
  it('is a real Error carrying status, code, message and details', () => {
    const error = new ApiError(418, 'TEAPOT', 'Short and stout', { spout: true });

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('ApiError');
    expect(error).toMatchObject({
      status: 418,
      code: 'TEAPOT',
      message: 'Short and stout',
      details: { spout: true },
    });
  });

  it.each([
    ['badRequest', 400, 'BAD_REQUEST'],
    ['unauthorized', 401, 'UNAUTHORIZED'],
    ['forbidden', 403, 'FORBIDDEN'],
    ['notFound', 404, 'NOT_FOUND'],
    ['conflict', 409, 'CONFLICT'],
    ['tooManyRequests', 429, 'RATE_LIMITED'],
    ['badGateway', 502, 'UPSTREAM_ERROR'],
  ])('%s() builds a %i %s with a default message', (factory, status, code) => {
    const error = ApiError[factory]();

    expect(error.status).toBe(status);
    expect(error.code).toBe(code);
    expect(error.message).toEqual(expect.any(String));
    expect(error.message.length).toBeGreaterThan(0);
  });

  it('lets factories override the message and attach details', () => {
    const error = ApiError.badRequest('Bad file type', { allowed: ['pdf'] });
    expect(error.message).toBe('Bad file type');
    expect(error.details).toEqual({ allowed: ['pdf'] });
  });
});
