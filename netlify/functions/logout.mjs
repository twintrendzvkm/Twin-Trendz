import { json } from './_lib.mjs';
export default async () => json({ ok: true }, 200, { 'set-cookie': 'tt_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0' });
