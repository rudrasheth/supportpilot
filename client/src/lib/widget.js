// Where the built widget is served (the API's /widget.js). Override per deploy with VITE_WIDGET_URL.
export const WIDGET_URL = import.meta.env.VITE_WIDGET_URL ?? 'http://localhost:4000/widget.js';

// Optional: a bot whose widget runs live on the landing page (its allowed domains must include
// this site; localhost is allowed in development).
export const DEMO_SITE_KEY = import.meta.env.VITE_DEMO_SITE_KEY;

/** The one line a business pastes into its site. */
export function widgetSnippet(siteKey) {
  return `<script src="${WIDGET_URL}" data-site-key="${siteKey}" async></script>`;
}
