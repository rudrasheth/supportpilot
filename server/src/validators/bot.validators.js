import { z } from 'zod';
import { ACCENT_COLORS } from '../constants/bot.constants.js';

const MAX_ALLOWED_DOMAINS = 20;
const HOSTNAME_PATTERN =
  /^(localhost|(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z]{2,63}|\d{1,3}(?:\.\d{1,3}){3})$/;

/**
 * Owners paste whatever is in their address bar ("https://Shop.example.com/menu"); the widget
 * check later compares against the request Origin's hostname, so store just that part.
 * Returns null when the input is not a usable hostname.
 */
export function toHostname(input) {
  const value = input.trim().toLowerCase();
  const withScheme = /^[a-z][a-z\d+.-]*:\/\//.test(value) ? value : `http://${value}`;
  try {
    const { hostname } = new URL(withScheme);
    return HOSTNAME_PATTERN.test(hostname) ? hostname : null;
  } catch {
    return null;
  }
}

const domainSchema = z
  .string()
  .max(253)
  .transform((value, ctx) => {
    const hostname = toHostname(value);
    if (!hostname) {
      ctx.addIssue({ code: 'custom', message: 'must be a domain like shop.example.com' });
      return z.NEVER;
    }
    return hostname;
  });

// Length is checked first and the pipe stops there, so an oversized array is rejected without
// parsing (and reporting on) every element.
const allowedDomainsSchema = z
  .array(z.unknown())
  .max(MAX_ALLOWED_DOMAINS, `at most ${MAX_ALLOWED_DOMAINS} domains`)
  .pipe(z.array(domainSchema))
  .transform((domains) => [...new Set(domains)]);

// Only these fields are accepted; anything else in the body (owner, siteKey…) is stripped by zod,
// so a client can never reassign a bot or pick its own key.
export const createBotSchema = z.object({
  name: z.string().trim().min(1, 'is required').max(60, 'must be at most 60 characters'),
  greeting: z.string().trim().min(1).max(280, 'must be at most 280 characters').optional(),
  allowedDomains: allowedDomainsSchema.optional(),
  confidenceThreshold: z.number().min(0).max(1).optional(),
  accentColor: z.enum(ACCENT_COLORS).optional(),
});

export const updateBotSchema = createBotSchema
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, {
    message: 'Provide at least one field to update',
  });
