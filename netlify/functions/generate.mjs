import { json, requireAuth, env } from './_lib.mjs';
export default async (req) => {
  try {
    requireAuth(req);
    if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
    const { review, language = 'match' } = await req.json();
    if (!review?.comment && !review?.rating) return json({ error: 'Review details are required.' }, 400);
    const prompt = `You write authentic Google review replies for Twin Trendz Beauty Studio, a women- and men-friendly beauty studio and academy in Vilathikulam, Tamil Nadu. Write one concise, warm, professional reply. Do not invent services or facts not in the review. Do not mention discounts, ask for a 5-star rating, or sound repetitive. Match the review language (${language === 'match' ? 'detect from review' : language}). If Tamil, use natural Tamil; if Tanglish, use natural Tanglish; if English, use English. For 1-2 star reviews, be empathetic, avoid arguing or admitting unverified fault, and invite the customer to contact the studio privately. Return only the reply text.\nReview rating: ${review.rating}\nReviewer: ${review.reviewer || 'Customer'}\nReview: ${review.comment || '(rating only)'}`;
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || 'gemini-2.5-flash'}:generateContent?key=${env('GEMINI_API_KEY')}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.65, maxOutputTokens: 180 } }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || 'Gemini generation failed');
    const reply = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();
    if (!reply) throw new Error('AI returned an empty reply');
    return json({ reply });
  } catch (e) { return json({ error: e.message }, e.status || 500); }
};
