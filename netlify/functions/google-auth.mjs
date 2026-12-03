import crypto from 'node:crypto';
import { env, json, requireAuth, sign } from './_lib.mjs';
export default async (req) => {
  try {
    requireAuth(req);
    const state = crypto.randomBytes(24).toString('hex');
    const payload = `${state}.${Date.now() + 10 * 60 * 1000}`;
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.search = new URLSearchParams({ client_id: env('GOOGLE_CLIENT_ID'), redirect_uri: `${env('APP_BASE_URL')}/.netlify/functions/google-callback`, response_type: 'code', scope: 'https://www.googleapis.com/auth/business.manage', access_type: 'offline', prompt: 'consent', state: `${payload}.${sign(payload)}` }).toString();
    return json({ url: url.toString() });
  } catch (e) { return json({ error: e.message }, e.status || 500); }
};
