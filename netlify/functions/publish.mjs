import { json, requireAuth, googleFetch } from './_lib.mjs';
export default async (req) => {
  try {
    requireAuth(req);
    if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
    const { reviewName, reply } = await req.json();
    if (!reviewName || !reply?.trim()) return json({ error: 'Review and reply are required.' }, 400);
    if (reply.length > 4096) return json({ error: 'Reply is too long.' }, 400);
    const result = await googleFetch(`https://mybusiness.googleapis.com/v4/${reviewName}/reply`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ comment: reply.trim() }) });
    return json({ ok: true, result });
  } catch (e) { return json({ error: e.message }, e.status || 500); }
};
