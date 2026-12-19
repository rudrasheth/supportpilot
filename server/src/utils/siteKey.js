import { randomBytes } from 'node:crypto';

const SITE_KEY_PREFIX = 'sp_';

/**
 * Public identifier the widget sends with every request. It is visible in the customer's page
 * source, so it is not a secret — but 24 random bytes make it unguessable, and the prefix makes it
 * recognisable when pasted into a support ticket.
 */
export function generateSiteKey() {
  return `${SITE_KEY_PREFIX}${randomBytes(24).toString('base64url')}`;
}
