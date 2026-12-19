import { useEffect } from 'react';
import { DEMO_SITE_KEY, WIDGET_URL } from '../lib/widget.js';

/**
 * Embeds the real widget exactly as a customer would (one script tag) while the calling page is
 * mounted, and removes it on the way out so it doesn't follow the owner into the dashboard.
 * @returns {boolean} whether a live widget is configured
 */
export function useLiveWidget() {
  useEffect(() => {
    if (!DEMO_SITE_KEY) return undefined;
    const script = document.createElement('script');
    script.src = WIDGET_URL;
    script.async = true;
    script.dataset.siteKey = DEMO_SITE_KEY;
    document.body.append(script);

    return () => {
      script.remove();
      document.getElementById('supportpilot-widget')?.remove();
      delete window.__supportPilotLoaded;
    };
  }, []);

  return Boolean(DEMO_SITE_KEY);
}
