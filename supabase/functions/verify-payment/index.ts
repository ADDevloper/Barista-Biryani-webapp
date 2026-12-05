import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getAdminClient, getAuthUser } from '../_shared/supabase.ts';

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
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const user = await getAuthUser(req);
    if (!user) return jsonResponse({ error: 'Authentication required' }, 401);

    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();
    const secret = Deno.env.get('RAZORPAY_KEY_SECRET');
    if (!secret) return jsonResponse({ error: 'Razorpay secret not configured' }, 500);

    const expected = await hmacSha256Hex(secret, `${razorpay_order_id}|${razorpay_payment_id}`);
    if (expected !== razorpay_signature) {
      return jsonResponse({ error: 'Invalid payment signature' }, 400);
    }

    const admin = getAdminClient();
    await admin
      .from('payments')
      .update({
        status: 'captured',
        razorpay_payment_id,
        razorpay_signature,
      })
      .eq('razorpay_order_id', razorpay_order_id)
      .eq('user_id', user.id);

    const { data: order } = await admin
      .from('orders')
      .update({ status: 'placed', payment_status: 'captured' })
      .eq('id', orderId)
      .eq('user_id', user.id)
      .eq('status', 'pending_payment')
      .select()
      .single();

    if (order) {
      await admin.from('order_status_events').insert({
        order_id: order.id,
        from_status: 'pending_payment',
        to_status: 'placed',
        actor_id: user.id,
        note: `Razorpay payment ${razorpay_payment_id} verified`,
      });
    }

    return jsonResponse({ verified: true, orderId });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 400);
  }
});
