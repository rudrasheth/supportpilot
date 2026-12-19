import {
  createBotSchema,
  toHostname,
  updateBotSchema,
} from '../../src/validators/bot.validators.js';

describe('toHostname', () => {
  it.each([
    ['https://Shop.Example.com/menu?x=1', 'shop.example.com'],
    ['shop.example.com', 'shop.example.com'],
    ['  www.chai-and-code.cafe  ', 'www.chai-and-code.cafe'],
    ['localhost:5173', 'localhost'],
    ['http://127.0.0.1:8080', '127.0.0.1'],
  ])('normalises %s to %s', (input, expected) => {
    expect(toHostname(input)).toBe(expected);
  });

  const invalidInputs = ['not a domain', 'intranet', '*.example.com', '', 'https://'];

  it.each(invalidInputs)('rejects %p', (input) => {
    expect(toHostname(input)).toBeNull();
  });
});

describe('createBotSchema', () => {
  it('normalises and de-duplicates allowed domains', () => {
    const parsed = createBotSchema.parse({
      name: 'Chai Bot',
      allowedDomains: ['https://Chai.cafe/', 'chai.cafe', 'localhost:5173'],
    });
    expect(parsed.allowedDomains).toEqual(['chai.cafe', 'localhost']);
  });

  it('reports which domain entry is invalid', () => {
    const result = createBotSchema.safeParse({ name: 'Bot', allowedDomains: ['ok.com', 'bad'] });

    expect(result.success).toBe(false);
    expect(result.error.issues[0].path).toEqual(['allowedDomains', 1]);
  });

  it('only accepts palette colours and thresholds between 0 and 1', () => {
    const isValid = (changes) => createBotSchema.safeParse({ name: 'Bot', ...changes }).success;

    expect(isValid({ accentColor: 'purple' })).toBe(false);
    expect(isValid({ confidenceThreshold: 1.5 })).toBe(false);
    expect(isValid({ accentColor: 'moss', confidenceThreshold: 0.5 })).toBe(true);
  });

  it('strips fields a client must never set, like owner and siteKey', () => {
    const parsed = createBotSchema.parse({ name: 'Bot', owner: 'someone-else', siteKey: 'sp_x' });
    expect(parsed).toEqual({ name: 'Bot' });
  });
});

describe('updateBotSchema', () => {
  it('accepts a single-field change', () => {
    expect(updateBotSchema.parse({ greeting: 'Hello!' })).toEqual({ greeting: 'Hello!' });
  });

  it('rejects an empty change set, including one with only unknown fields', () => {
    expect(updateBotSchema.safeParse({}).success).toBe(false);
    expect(updateBotSchema.safeParse({ owner: 'x' }).success).toBe(false);
  });
});
