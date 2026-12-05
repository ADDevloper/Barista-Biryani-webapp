import { jsonResponse } from '../_shared/cors.ts';
import { getAdminClient } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
  try {
    const secret = Deno.env.get('DELIVERY_WEBHOOK_SECRET');
    if (secret && req.headers.get('x-delivery-secret') !== secret) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }
    const payload = await req.json();
    const { orderId, status, riderName, riderPhone, vehicleNumber, trackingUrl, lat, lng } = payload;
    if (!orderId) return jsonResponse({ error: 'orderId required' }, 400);

    const admin = getAdminClient();
    await admin
      .from('deliveries')
      .update({
        status: status || 'in_transit',
        rider_name: riderName,
        rider_phone: riderPhone,
        vehicle_number: vehicleNumber,
        tracking_url: trackingUrl,
        rider_lat: lat,
        rider_lng: lng,
        raw_last_webhook: payload,
      })
      .eq('order_id', orderId);

    if (status === 'delivered') {
      await admin.from('orders').update({ status: 'delivered' }).eq('id', orderId);
    }

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 400);
  }
});
