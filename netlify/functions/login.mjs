import { json, env, sign, safeEqual } from './_lib.mjs';
export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  try {
    const { password } = await req.json();
    if (!safeEqual(password || '', env('ADMIN_PASSWORD'))) return json({ error: 'Incorrect password' }, 401);
    const expiry = String(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
    return json({ ok: true }, 200, { 'set-cookie': `tt_session=${encodeURIComponent(expiry + '.' + sign(expiry))}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=604800` });
  } catch (e) { return json({ error: e.message }, e.status || 500); }
};
