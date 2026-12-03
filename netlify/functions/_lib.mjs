import { getStore } from '@netlify/blobs';
import crypto from 'node:crypto';

export const store = getStore({ name: 'twin-trendz-review-ai', consistency: 'strong' });
export const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
export const env = (key) => { const value = process.env[key]; if (!value) throw new Error(`Missing environment variable: ${key}`); return value; };
export function sign(value) { return crypto.createHmac('sha256', env('SESSION_SECRET')).update(value).digest('hex'); }
export function safeEqual(a, b) { const aa = Buffer.from(String(a)); const bb = Buffer.from(String(b)); return aa.length === bb.length && crypto.timingSafeEqual(aa, bb); }
export function cookieValue(req, name) { const raw = req.headers.get('cookie') || ''; const item = raw.split(';').map(x => x.trim()).find(x => x.startsWith(name + '=')); return item ? decodeURIComponent(item.slice(name.length + 1)) : ''; }
export function isAuthed(req) {
  const token = cookieValue(req, 'tt_session');
  if (!token) return false;
  const [expiry, mac] = token.split('.');
  return !!expiry && Number(expiry) > Date.now() && safeEqual(mac || '', sign(expiry));
}
export function requireAuth(req) { if (!isAuthed(req)) throw Object.assign(new Error('Please sign in to the dashboard.'), { status: 401 }); }
export async function googleAccessToken() {
  const saved = await store.get('google-oauth', { type: 'json' });
  if (!saved?.refresh_token) throw new Error('Google account is not connected. Connect Google Business Profile first.');
  if (saved.access_token && saved.expires_at > Date.now() + 60_000) return saved.access_token;
  const body = new URLSearchParams({ client_id: env('GOOGLE_CLIENT_ID'), client_secret: env('GOOGLE_CLIENT_SECRET'), refresh_token: saved.refresh_token, grant_type: 'refresh_token' });
  const response = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error_description || data.error || 'Google token refresh failed');
  await store.setJSON('google-oauth', { ...saved, access_token: data.access_token, expires_at: Date.now() + (data.expires_in || 3600) * 1000 });
  return data.access_token;
}
export async function googleFetch(url, options = {}) {
  const token = await googleAccessToken();
  const response = await fetch(url, { ...options, headers: { authorization: `Bearer ${token}`, ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error?.message || data.error_description || `Google API error (${response.status})`);
  return data;
}
export function cleanReview(r) {
  return { name: r.name, reviewer: r.reviewer?.displayName || 'Google user', rating: r.starRating || 'RATING_UNSPECIFIED', comment: r.comment || '', createTime: r.createTime, updateTime: r.updateTime, reply: r.reviewReply?.comment || '' };
}
