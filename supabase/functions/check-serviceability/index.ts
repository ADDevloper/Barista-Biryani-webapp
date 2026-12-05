import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getAdminClient } from '../_shared/supabase.ts';
import { evaluateServiceability } from '../_shared/pricing.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const body = req.method === 'POST' ? await req.json() : {};
    const url = new URL(req.url);
    const lat = Number(body.lat ?? url.searchParams.get('lat'));
    const lng = Number(body.lng ?? url.searchParams.get('lng'));
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return jsonResponse({ error: 'Valid lat and lng are required' }, 400);
    }

    const admin = getAdminClient();
    const result = await evaluateServiceability(admin, lat, lng);
    return jsonResponse({
      ...result,
      fee: Math.round(result.feePaise / 100),
      eta: result.etaMinutes ? `${result.etaMinutes} mins` : null,
      lat,
      lng,
    });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});
