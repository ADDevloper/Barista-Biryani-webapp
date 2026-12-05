import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getAdminClient, getAuthUser } from '../_shared/supabase.ts';
import { calculateAuthoritativeBill } from '../_shared/pricing.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const user = await getAuthUser(req);
    if (!user) return jsonResponse({ error: 'Authentication required' }, 401);

    const body = await req.json();
    const {
      items,
      fulfillment = 'delivery',
      paymentMethod = 'cod',
      addressSnapshot = null,
      promoCode = null,
      instructions = '',
      idempotencyKey,
    } = body;

    if (!idempotencyKey) {
      return jsonResponse({ error: 'idempotencyKey is required' }, 400);
    }

    const admin = getAdminClient();

    // Idempotency check: return existing order if already created with this key
    const { data: existingOrder } = await admin
      .from('orders')
      .select('*, order_items(*), payments(*)')
      .eq('user_id', user.id)
      .eq('idempotency_key', idempotencyKey)
      .maybeSingle();

    if (existingOrder) {
      const rzpPay = existingOrder.payments?.find((p: any) => p.provider === 'razorpay');
      return jsonResponse({
        order: existingOrder,
        razorpayOrderId: rzpPay?.razorpay_order_id || null,
        razorpayKeyId: Deno.env.get('RAZORPAY_KEY_ID') || null,
        idempotentReplay: true,
      });
    }

    const { resolvedItems, appliedPromo, estimatedMinutes, bill } =
      await calculateAuthoritativeBill(admin, {
        items,
        fulfillment,
        lat: addressSnapshot?.lat,
        lng: addressSnapshot?.lng,
        promoCode,
        userId: user.id,
      });

    const isCod = paymentMethod === 'cod';
    const initialStatus = isCod ? 'placed' : 'pending_payment';
    const initialPayStatus = isCod ? 'cod_pending' : 'pending';

    const { data: order, error: orderErr } = await admin
      .from('orders')
      .insert({
        user_id: user.id,
        fulfillment,
        status: initialStatus,
        payment_method: paymentMethod,
        payment_status: initialPayStatus,
        delivery_address_snapshot: fulfillment === 'delivery' ? addressSnapshot : null,
        item_total_paise: bill.itemTotalPaise,
        packaging_fee_paise: bill.packagingFeePaise,
        delivery_fee_paise: bill.deliveryFeePaise,
        gst_paise: bill.gstPaise,
        discount_paise: bill.discountPaise,
        grand_total_paise: bill.grandTotalPaise,
        promo_code: appliedPromo?.code || null,
        instructions: instructions || null,
        estimated_minutes: estimatedMinutes,
        idempotency_key: idempotencyKey,
      })
      .select()
      .single();

    if (orderErr || !order) {
      throw new Error(orderErr?.message || 'Failed to create order');
    }

    const itemsToInsert = resolvedItems.map((ri) => ({ ...ri, order_id: order.id }));
    await admin.from('order_items').insert(itemsToInsert);

    await admin.from('order_status_events').insert({
      order_id: order.id,
      from_status: null,
      to_status: initialStatus,
      actor_id: user.id,
      note: isCod ? 'COD order placed' : 'Awaiting Razorpay payment',
    });

    if (appliedPromo) {
      await admin.from('promo_redemptions').insert({
        promo_id: appliedPromo.id,
        user_id: user.id,
        order_id: order.id,
        discount_applied_paise: bill.discountPaise,
      });
    }

    if (fulfillment === 'delivery') {
      await admin.from('deliveries').insert({
        order_id: order.id,
        provider: 'manual_3pl',
        status: 'pending_dispatch',
      });
    }

    let razorpayOrderId: string | null = null;
    const rzpKeyId = Deno.env.get('RAZORPAY_KEY_ID');
    const rzpKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!isCod) {
      if (!rzpKeyId || !rzpKeySecret) {
        throw new Error('Razorpay keys not configured on server');
      }
      const auth = btoa(`${rzpKeyId}:${rzpKeySecret}`);
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: bill.grandTotalPaise,
          currency: 'INR',
          receipt: order.order_code,
          notes: { order_id: order.id, user_id: user.id },
        }),
      });
      const rzpData = await rzpRes.json();
      if (!rzpRes.ok) {
        throw new Error(rzpData?.error?.description || 'Failed to create Razorpay order');
      }
      razorpayOrderId = rzpData.id;
    }

    await admin.from('payments').insert({
      order_id: order.id,
      user_id: user.id,
      provider: isCod ? 'cod' : 'razorpay',
      method: paymentMethod,
      status: initialPayStatus,
      amount_paise: bill.grandTotalPaise,
      razorpay_order_id: razorpayOrderId,
    });

    return jsonResponse({
      order,
      razorpayOrderId,
      razorpayKeyId: rzpKeyId || null,
    });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 400);
  }
});
