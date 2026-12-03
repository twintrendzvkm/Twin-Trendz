import { env, store } from './_lib.mjs';
import { sign, safeEqual } from './_lib.mjs';
export default async (req) => {
  const u = new URL(req.url);
  const code = u.searchParams.get('code');
  const state = u.searchParams.get('state') || '';
  const bits = state.split('.');
  const payload = bits.slice(0, 2).join('.');
  if (!code || bits.length !== 3 || Number(bits[1]) < Date.now() || !safeEqual(bits[2], sign(payload))) return new Response('Invalid or expired OAuth state. Return to the dashboard and try again.', { status: 400 });
  const body = new URLSearchParams({ code, client_id: env('GOOGLE_CLIENT_ID'), client_secret: env('GOOGLE_CLIENT_SECRET'), redirect_uri: `${env('APP_BASE_URL')}/.netlify/functions/google-callback`, grant_type: 'authorization_code' });
  const response = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body });
  const data = await response.json();
  if (!response.ok) return new Response(`Google OAuth failed: ${data.error_description || data.error}`, { status: 400 });
  const previous = await store.get('google-oauth', { type: 'json' }) || {};
  await store.setJSON('google-oauth', { refresh_token: data.refresh_token || previous.refresh_token, access_token: data.access_token, expires_at: Date.now() + (data.expires_in || 3600) * 1000 });
  return Response.redirect(`${env('APP_BASE_URL')}/?connected=google`, 302);
};
