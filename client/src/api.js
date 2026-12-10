import Constants from 'expo-constants';

const PORT = 3000;
const TIMEOUT_MS = 10000;

/**
 * Where the backend lives.
 *
 * A phone can't reach "localhost" — that's the phone itself. Expo's dev server
 * already knows this machine's LAN address, so reuse its host and swap the
 * port. Set EXPO_PUBLIC_API_URL to point at a deployed backend instead.
 */
function resolveBaseUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
  }
  const hostUri = Constants.expoConfig?.hostUri ?? Constants.expoGoConfig?.debuggerHost;
  const host = hostUri?.split(':')[0];
  return host ? `http://${host}:${PORT}` : `http://localhost:${PORT}`;
}

export const API_BASE_URL = resolveBaseUrl();

/**
 * The signed-in token, held at module scope rather than threaded through every
 * call: these are plain functions, not components, and passing it to each one
 * would put auth plumbing into code that has nothing to do with auth.
 * AuthContext keeps it current.
 */
let authToken = null;

export const setAuthToken = (token) => {
  authToken = token;
};

/** fetch with a timeout, so an unreachable host fails in seconds not minutes. */
async function request(path, { method = 'GET', body } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    throw new Error(
      err.name === 'AbortError'
        ? 'The server took too long to respond.'
        : `Can't reach the server at ${API_BASE_URL}.`,
    );
  } finally {
    clearTimeout(timer);
  }

  const text = await response.text();
  let payload = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    throw new Error('The server sent something that wasn’t JSON.');
  }

  if (!response.ok) throw new Error(payload?.error ?? `Request failed (${response.status})`);
  return payload;
}

/**
 * A game's draw.
 *
 * The endpoint returns every line in one response, as an array of arrays:
 *   { numbers: [[12, 40, 3, 55, 8, 19], [...], ...] }
 *
 * Normalised to `lines` here so the screens have one shape to render, and
 * guarded against a flat array in case the endpoint ever returns a single set
 * again — without the guard, a flat response renders one digit per row.
 */
/**
 * A session is one visit to the store: created once with a ticket count, then
 * fixed. The server draws its numbers at creation and stores them, so opening
 * a session later shows exactly what it showed the first time.
 */

/** Every session for a game, newest first. */
export async function listSessions(game) {
  const data = await request(`/api/games/${encodeURIComponent(game)}/sessions`);
  return data?.sessions ?? [];
}

/** Starts a session and returns it with its draw. */
export async function createSession(game, tickets) {
  return request(`/api/games/${encodeURIComponent(game)}/sessions`, {
    method: 'POST',
    body: { tickets },
  });
}

/** One session and its draw. */
export async function getSession(game, id) {
  const data = await request(
    `/api/games/${encodeURIComponent(game)}/sessions/${encodeURIComponent(id)}`,
  );

  // Each entry is one ticket holding its lines:
  //   { ticketNumber: 1, numbers: [[12, 40, 3, 55, 8, 19], ...] }
  return { session: data?.session ?? null, draw: data?.draw ?? [] };
}
