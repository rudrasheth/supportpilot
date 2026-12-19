import { generateSiteKey } from '../../src/utils/siteKey.js';

describe('generateSiteKey', () => {
  it('returns an sp_-prefixed, URL-safe key', () => {
    // 24 random bytes → 32 base64url characters.
    expect(generateSiteKey()).toMatch(/^sp_[A-Za-z0-9_-]{32}$/);
  });

  it('does not repeat', () => {
    const keys = new Set(Array.from({ length: 1000 }, generateSiteKey));
    expect(keys.size).toBe(1000);
  });
});
