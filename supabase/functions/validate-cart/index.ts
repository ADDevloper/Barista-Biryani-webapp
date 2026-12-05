import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getAdminClient, getAuthUser } from '../_shared/supabase.ts';
import { calculateAuthoritativeBill } from '../_shared/pricing.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const body = await req.json();
    const admin = getAdminClient();
    const user = await getAuthUser(req);

    const result = await calculateAuthoritativeBill(admin, {
      items: body.items || [],
      fulfillment: body.fulfillment || 'delivery',
      lat: body.lat,
      lng: body.lng,
      promoCode: body.promoCode,
      userId: user?.id ?? null,
    });

    return jsonResponse({
      bill: result.bill,
      estimatedMinutes: result.estimatedMinutes,
      appliedPromo: result.appliedPromo
        ? { code: result.appliedPromo.code, description: result.appliedPromo.description }
        : null,
    });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 400);
  }
});
