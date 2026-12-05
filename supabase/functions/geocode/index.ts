import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const body = req.method === 'POST' ? await req.json() : {};
    const mode = body.mode || 'search';

    if (mode === 'reverse') {
      const lat = Number(body.lat);
      const lng = Number(body.lng);
      if (Number.isNaN(lat) || Number.isNaN(lng)) {
        return jsonResponse({ error: 'Valid lat and lng required' }, 400);
      }
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&lat=${lat}&lon=${lng}`,
        { headers: { 'User-Agent': 'BaristaBiryaniWebApp/1.0' } }
      );
      const data = await res.json();
      const addr = data?.address || {};
      const shortName = [addr.road || addr.neighbourhood || addr.suburb, addr.city || addr.town]
        .filter(Boolean)
        .join(', ');
      return jsonResponse({
        name: shortName || data?.display_name || `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
        fullAddress: data?.display_name || '',
        city: addr.city || addr.town || addr.state_district || 'Bengaluru',
      });
    }

    const q = String(body.q || '').trim();
    if (q.length < 3) return jsonResponse({ results: [] });
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&countrycodes=in&q=${encodeURIComponent(q)}`,
      { headers: { 'User-Agent': 'BaristaBiryaniWebApp/1.0' } }
    );
    const data = await res.json();
    const results = (Array.isArray(data) ? data : []).map((item: any) => ({
      id: String(item.place_id),
      name: item.display_name,
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
    }));
    return jsonResponse({ results });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message, results: [] }, 500);
  }
});
