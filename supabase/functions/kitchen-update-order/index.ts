import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getAdminClient, getAuthUser } from '../_shared/supabase.ts';

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  placed: ['accepted', 'cancelled'],
  accepted: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['out_for_delivery', 'delivered', 'cancelled'],
  out_for_delivery: ['delivered', 'cancelled'],
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const user = await getAuthUser(req);
    if (!user) return jsonResponse({ error: 'Authentication required' }, 401);
    const role = user.app_metadata?.role;
    if (!['kitchen', 'admin'].includes(role)) {
      return jsonResponse({ error: 'Kitchen staff access required' }, 403);
    }

    const body = await req.json();
    const admin = getAdminClient();

    if (body.action === 'toggle_stock') {
      const { table, id, isAvailable } = body;
      const allowedTables = ['menu_items', 'item_variants', 'addons', 'upsell_items'];
      if (!allowedTables.includes(table)) return jsonResponse({ error: 'Invalid table' }, 400);
      await admin.from(table).update({ is_available: Boolean(isAvailable) }).eq('id', id);
      return jsonResponse({ ok: true });
    }

    if (body.action === 'toggle_kitchen') {
      await admin
        .from('kitchen_config')
        .update({ is_accepting_orders: Boolean(body.isAcceptingOrders) })
        .eq('id', 1);
      return jsonResponse({ ok: true });
    }

    const { orderId, nextStatus, note } = body;
    const { data: order, error: fetchErr } = await admin
      .from('orders')
      .select('id, status')
      .eq('id', orderId)
      .single();

    if (fetchErr || !order) return jsonResponse({ error: 'Order not found' }, 404);
    const allowed = ALLOWED_TRANSITIONS[order.status] || [];
    if (!allowed.includes(nextStatus)) {
      return jsonResponse({ error: `Cannot transition from ${order.status} to ${nextStatus}` }, 400);
    }

    const { data: updated, error: updErr } = await admin
      .from('orders')
      .update({ status: nextStatus })
      .eq('id', orderId)
      .select()
      .single();

    if (updErr) throw updErr;

    await admin.from('order_status_events').insert({
      order_id: orderId,
      from_status: order.status,
      to_status: nextStatus,
      actor_id: user.id,
      note: note || `Kitchen updated status to ${nextStatus}`,
    });

    if (nextStatus === 'out_for_delivery') {
      await admin
        .from('deliveries')
        .update({ status: 'in_transit' })
        .eq('order_id', orderId);
    } else if (nextStatus === 'delivered') {
      await admin
        .from('deliveries')
        .update({ status: 'delivered' })
        .eq('order_id', orderId);
    }

    return jsonResponse({ order: updated });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 400);
  }
});
