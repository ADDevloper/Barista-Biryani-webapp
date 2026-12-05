import { jsonResponse } from '../_shared/cors.ts';
import { getAdminClient } from '../_shared/supabase.ts';

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req) => {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature') || '';
    const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET');
    if (!webhookSecret) return jsonResponse({ error: 'Webhook secret not configured' }, 500);

    const expected = await hmacSha256Hex(webhookSecret, rawBody);
    if (expected !== signature) {
      return jsonResponse({ error: 'Invalid webhook signature' }, 401);
    }

    const payload = JSON.parse(rawBody);
    const eventId = req.headers.get('x-razorpay-event-id') || `${payload.event}-${Date.now()}`;
    const admin = getAdminClient();

    const { error: dupErr } = await admin.from('payment_webhook_events').insert({
      provider: 'razorpay',
      event_id: eventId,
      event_type: payload.event,
      payload,
    });
    if (dupErr) {
      return jsonResponse({ ok: true, duplicate: true });
    }

    const paymentEntity = payload?.payload?.payment?.entity;
    const rzpOrderId = paymentEntity?.order_id;
    const rzpPaymentId = paymentEntity?.id;

    if (payload.event === 'payment.captured' && rzpOrderId) {
      const { data: payRow } = await admin
        .from('payments')
        .update({ status: 'captured', razorpay_payment_id: rzpPaymentId })
        .eq('razorpay_order_id', rzpOrderId)
        .select('order_id')
        .maybeSingle();

      if (payRow?.order_id) {
        await admin
          .from('orders')
          .update({ status: 'placed', payment_status: 'captured' })
          .eq('id', payRow.order_id)
          .eq('status', 'pending_payment');
      }
    } else if (payload.event === 'payment.failed' && rzpOrderId) {
      await admin
        .from('payments')
        .update({ status: 'failed', failure_reason: paymentEntity?.error_description || 'Failed' })
        .eq('razorpay_order_id', rzpOrderId);
    }

    await admin
      .from('payment_webhook_events')
      .update({ processed_at: new Date().toISOString() })
      .eq('event_id', eventId);

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 400);
  }
});
