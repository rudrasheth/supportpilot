import request from 'supertest';

let userCount = 0;

/**
 * Signs up a fresh owner and returns a supertest agent that carries their session cookie, so a
 * test can act as "user A" and "user B" side by side.
 */
export async function signUpAgent(app, overrides = {}) {
  userCount += 1;
  const credentials = {
    name: `Owner ${userCount}`,
    email: `owner${userCount}@example.com`,
    password: 'correct-horse-battery',
    ...overrides,
  };

  const agent = request.agent(app);
  const res = await agent.post('/api/auth/signup').send(credentials);
  if (res.status !== 201) {
    throw new Error(`Test signup failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return { agent, user: res.body.user, credentials };
}
