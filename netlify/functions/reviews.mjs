import { json, requireAuth, googleFetch, cleanReview } from './_lib.mjs';
export default async (req) => {
  try {
    requireAuth(req);
    const accounts = await googleFetch('https://mybusinessaccountmanagement.googleapis.com/v1/accounts');
    const account = accounts.accounts?.[0];
    if (!account) return json({ reviews: [], locations: [], error: 'No Business Profile account was returned for this Google login.' });
    const locs = await googleFetch(`https://mybusinessbusinessinformation.googleapis.com/v1/${account.name}/locations?readMask=name,title&pageSize=100`);
    const locations = locs.locations || [];
    const requested = new URL(req.url).searchParams.get('location');
    const selected = locations.find(x => x.name === requested) || locations[0];
    if (!selected) return json({ reviews: [], locations, error: 'No locations found for this account.' });
    const path = selected.name.replace(/^locations\//, '');
    const reviewsData = await googleFetch(`https://mybusiness.googleapis.com/v4/${account.name}/locations/${path}/reviews?pageSize=50&orderBy=updateTime%20desc`);
    return json({ reviews: (reviewsData.reviews || []).map(cleanReview), locations: locations.map(x => ({ name: x.name, title: x.title })), selectedLocation: selected.name, selectedTitle: selected.title, nextPageToken: reviewsData.nextPageToken || null });
  } catch (e) { return json({ error: e.message }, e.status || 500); }
};
