import type { NextFunction, Request, Response } from 'express';
import { OAuth2Client } from 'google-auth-library';

const client = new OAuth2Client();

/**
 * Accepted audiences — the OAuth clients allowed to mint tokens for this API.
 * A token issued for some other app must not work here, which is what checking
 * the audience prevents.
 */
const CLIENT_IDS = (process.env.GOOGLE_SIGNIN_CLIENT_IDS ?? '')
  .split(',')
  .map((id) => id.trim())
  .filter(Boolean);

/** Local escape hatch for working on the API without a signed-in client. */
const DISABLED = process.env.DISABLE_AUTH === 'true';

/**
 * Verifies the caller's Google identity and attaches it as `req.player`.
 *
 * Sessions are scoped to that identity, so this isn't only about access — a
 * forged id would expose another player's numbers. Google's signature is what
 * makes the id trustworthy; anyone can claim an email.
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (DISABLED) {
    req.player = { id: 'auth-disabled', email: 'auth-disabled@local' };
    next();
    return;
  }

  if (CLIENT_IDS.length === 0) {
    res.status(500).json({ error: 'GOOGLE_SIGNIN_CLIENT_IDS is not set, so tokens cannot be verified.' });
    return;
  }

  const [scheme, token] = (req.get('authorization') ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    res.status(401).json({ error: 'Sign in required.' });
    return;
  }

  let payload;
  try {
    const ticket = await client.verifyIdToken({ idToken: token, audience: CLIENT_IDS });
    payload = ticket.getPayload();
  } catch (err) {
    // Expiry is routine — the client should re-authenticate rather than treat
    // it as a hard failure, so it gets its own message.
    const message = err instanceof Error ? err.message : '';
    const expired = /token used too late|expired/i.test(message);
    res.status(401).json({ error: expired ? 'Session expired. Sign in again.' : 'Invalid sign-in token.' });
    return;
  }

  if (!payload?.sub) {
    res.status(401).json({ error: 'Token carries no account id.' });
    return;
  }

  // `sub` rather than email: it's stable for the life of the account, whereas
  // an email can change — and a changed email would orphan that person's
  // sessions.
  req.player = { id: payload.sub, email: payload.email };
  next();
}
