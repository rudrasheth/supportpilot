import { loginSchema, signupSchema } from '../../src/validators/auth.validators.js';

const validSignup = { name: 'Asha', email: 'asha@cafe.com', password: 'long-enough' };

function issuePaths(result) {
  return result.error.issues.map((issue) => issue.path.join('.'));
}

describe('signupSchema', () => {
  it('accepts a valid signup and normalises the email', () => {
    const parsed = signupSchema.parse({ ...validSignup, email: '  Asha@Cafe.COM ' });
    expect(parsed.email).toBe('asha@cafe.com');
  });

  it('rejects a short password, a bad email and a blank name, reporting each field', () => {
    const result = signupSchema.safeParse({ name: '   ', email: 'nope', password: 'short' });

    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });

  it('caps password length so huge payloads never reach bcrypt', () => {
    const result = signupSchema.safeParse({ ...validSignup, password: 'x'.repeat(129) });
    expect(result.success).toBe(false);
  });

  it('drops unknown fields', () => {
    expect(signupSchema.parse({ ...validSignup, isAdmin: true })).not.toHaveProperty('isAdmin');
  });
});

describe('loginSchema', () => {
  it('requires both email and password', () => {
    const result = loginSchema.safeParse({ email: 'asha@cafe.com' });

    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual(['password']);
  });
});
