import { json, requireAuth, store } from './_lib.mjs';
export default async (req) => {
  try {
    requireAuth(req);
    if (req.method === 'GET') { const s = await store.get('settings', { type: 'json' }) || {}; return json({ autoApprovalEnabled: !!s.autoApprovalEnabled, enabledAt: s.enabledAt || null }); }
    if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
    const body = await req.json();
    if (typeof body.autoApprovalEnabled !== 'boolean') return json({ error: 'autoApprovalEnabled must be true or false.' }, 400);
    const old = await store.get('settings', { type: 'json' }) || {};
    const settings = body.autoApprovalEnabled
      ? { ...old, autoApprovalEnabled: true, enabledAt: old.autoApprovalEnabled && old.enabledAt ? old.enabledAt : new Date().toISOString() }
      : { ...old, autoApprovalEnabled: false, enabledAt: null };
    await store.setJSON('settings', settings);
    return json({ autoApprovalEnabled: settings.autoApprovalEnabled, enabledAt: settings.enabledAt, message: settings.autoApprovalEnabled ? 'Automatic replies enabled. Only reviews posted after enabling will be auto-replied.' : 'Automatic replies disabled.' });
  } catch (e) { return json({ error: e.message }, e.status || 500); }
};
