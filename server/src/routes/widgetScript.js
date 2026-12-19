import { fileURLToPath } from 'node:url';
import { ApiError } from '../utils/ApiError.js';

// For Vercel deployment, use the widget.js in the server root
// For local dev, use the built widget from widget/dist
const BUILT_WIDGET = process.env.VERCEL 
  ? fileURLToPath(new URL('../../widget.js', import.meta.url))
  : fileURLToPath(new URL('../../../widget/dist/widget.js', import.meta.url));

// Short, so a widget fix reaches every customer site within minutes.
const CACHE_SECONDS = 300;

/**
 * Serves the built widget at /widget.js — the URL in the dashboard's install snippet. The file is
 * loaded by <script> tags on *other* sites, so it overrides helmet's
 * Cross-Origin-Resource-Policy: same-origin, which would make browsers refuse it.
 * The path is a parameter so tests can point it at a fixture.
 */
export function createWidgetScriptHandler(filePath = BUILT_WIDGET) {
  return function serveWidgetScript(_req, res, next) {
    res.set({
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': `public, max-age=${CACHE_SECONDS}`,
    });
    // sendFile sets Content-Type from the .js extension. Setting it up front would leave the JSON
    // error below labelled as JavaScript.
    res.sendFile(filePath, (error) => {
      if (!error) return;
      next(
        error.code === 'ENOENT'
          ? new ApiError(
              404,
              'WIDGET_NOT_BUILT',
              'The widget has not been built. Run `npm run build`.',
            )
          : error,
      );
    });
  };
}
