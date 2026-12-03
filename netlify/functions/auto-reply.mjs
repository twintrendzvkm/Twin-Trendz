import { store, env, googleFetch } from './_lib.mjs';

async function makeReply(review) {
  const prompt = `You write authentic Google review replies for Twin Trendz Beauty Studio, a beauty studio and academy in Vilathikulam, Tamil Nadu. Write one concise, warm, professional reply. Match the review language: natural Tamil, English, or Tanglish. Do not invent services or facts, offer discounts, request a 5-star rating, or sound repetitive. For negative reviews, be empathetic, do not argue or admit unverified fault, and invite the customer to contact the studio privately. Return only the reply text.
Rating: ${review.starRating || 'unspecified'}
Review: ${review.comment || '(rating only)'}`;
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || 'gemini-2.5-flash'}:generateContent?key=${env('GEMINI_API_KEY')}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.55, maxOutputTokens: 180 } }) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Gemini generation failed');
  const reply = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();
  if (!reply) throw new Error('AI returned an empty reply');
  return reply;
}

export default async () => {
  const settings = await store.get('settings', { type: 'json' }) || {};
  if (!settings.autoApprovalEnabled || !settings.enabledAt) return new Response('Auto approval is disabled.');
  if (!process.env.GEMINI_API_KEY) return new Response('GEMINI_API_KEY is missing.', { status: 500 });
  const accounts = await googleFetch('https://mybusinessaccountmanagement.googleapis.com/v1/accounts');
  const account = accounts.accounts?.[0];
  if (!account) return new Response('No Google Business Profile account found.', { status: 404 });
  const locs = await googleFetch(`https://mybusinessbusinessinformation.googleapis.com/v1/${account.name}/locations?readMask=name,title&pageSize=100`);
  const cutoff = Date.parse(settings.enabledAt);
  let published = 0, skipped = 0, errors = 0;
  for (const location of (locs.locations || [])) {
    const locationId = location.name.replace(/^locations\//, '');
    const data = await googleFetch(`https://mybusiness.googleapis.com/v4/${account.name}/locations/${locationId}/reviews?pageSize=50&orderBy=updateTime%20desc`);
    for (const review of (data.reviews || [])) {
      if (review.reviewReply?.comment) { skipped++; continue; }
      if (!review.createTime || Date.parse(review.createTime) < cutoff) { skipped++; continue; }
      const doneKey = `auto-replied:${review.name}`;
      if (await store.get(doneKey)) { skipped++; continue; }
      try {
        const reply = await makeReply(review);
        await googleFetch(`https://mybusiness.googleapis.com/v4/${review.name}/reply`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ comment: reply }) });
        await store.set(doneKey, new Date().toISOString());
        published++;
      } catch (error) {
        errors++;
        console.error('Auto-reply failed for review', review.name, error.message);
      }
    }
  }
  console.log(JSON.stringify({ published, skipped, errors }));
  return new Response(JSON.stringify({ published, skipped, errors }));
};

export const config = { schedule: '*/15 * * * *' };
