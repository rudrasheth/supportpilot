/**
 * The server's single error shape `{ error: { code, message, details? } }` as a JS error, so
 * every screen handles failures the same way.
 */
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  /** Validation details as `{ field: message }`, ready to show under form inputs. */
  get fieldErrors() {
    if (!Array.isArray(this.details)) return {};
    return Object.fromEntries(
      this.details.filter((detail) => detail.path).map((detail) => [detail.path, detail.message]),
    );
  }
}

export function toApiError(status, body) {
  const error = body?.error;
  return new ApiError(
    status,
    error?.code ?? 'UNKNOWN',
    error?.message ?? 'Something went wrong. Please try again.',
    error?.details,
  );
}

const NETWORK_ERROR = new ApiError(0, 'NETWORK', "Can't reach the server. Check your connection.");

// Use VITE_API_URL for production, fallback to relative path for development proxy
const API_BASE_URL = import.meta.env.VITE_API_URL || '';

// Debug: log the API URL being used
console.log('[SupportPilot] API_BASE_URL:', API_BASE_URL || '(using relative paths)');
console.log('[SupportPilot] VITE_API_URL env:', import.meta.env.VITE_API_URL);

/** fetch for /api, with the session cookie, JSON in/out and ApiError on failure. */
export async function request(path, { method = 'GET', body, signal } = {}) {
  const isForm = body instanceof FormData;
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api${path}`, {
      method,
      signal,
      credentials: API_BASE_URL ? 'include' : 'same-origin',
      headers: body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: isForm || body === undefined ? body : JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw NETWORK_ERROR;
  }

  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok) throw toApiError(response.status, data);
  return data;
}

export const http = {
  get: (path, options) => request(path, options),
  post: (path, body) => request(path, { method: 'POST', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  delete: (path, body) => request(path, { method: 'DELETE', body }),
};
