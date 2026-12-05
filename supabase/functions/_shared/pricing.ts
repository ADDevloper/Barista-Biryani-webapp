import { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function evaluateServiceability(
  admin: SupabaseClient,
  lat: number,
  lng: number
) {
  const { data: kitchen } = await admin
    .from('kitchen_config')
    .select('*')
    .eq('id', 1)
    .single();

  const { data: zones } = await admin
    .from('serviceable_zones')
    .select('*')
    .eq('is_active', true);

  if (!kitchen || !zones || zones.length === 0) {
    return {
      serviceable: false,
      kitchenOpen: kitchen?.is_accepting_orders ?? false,
      distanceKm: null,
      feePaise: 0,
      etaMinutes: null,
    };
  }

  let bestZone = null;
  let bestDist = Infinity;

  for (const z of zones) {
    const dist = haversineKm(z.center_lat, z.center_lng, lat, lng);
    if (dist <= Number(z.max_radius_km) && dist < bestDist) {
      bestDist = dist;
      bestZone = z;
    }
  }

  if (!bestZone) {
    const dist = haversineKm(kitchen.lat, kitchen.lng, lat, lng);
    return {
      serviceable: false,
      kitchenOpen: kitchen.is_accepting_orders,
      distanceKm: Number(dist.toFixed(2)),
      feePaise: 0,
      etaMinutes: null,
    };
  }

  const distanceKm = Number(bestDist.toFixed(2));
  const rawFee = bestZone.base_fee_paise + Math.round(distanceKm * bestZone.per_km_fee_paise);
  const feePaise = Math.min(bestZone.max_fee_paise, rawFee);
  const etaMinutes = kitchen.prep_time_mins + Math.round(distanceKm * 2.5);

  return {
    serviceable: true,
    kitchenOpen: kitchen.is_accepting_orders,
    zoneId: bestZone.id,
    zoneName: bestZone.name,
    distanceKm,
    feePaise,
    etaMinutes,
  };
}

export interface CartItemInput {
  itemType: 'menu_item' | 'upsell';
  variantId?: string;
  addonIds?: string[];
  spiceLabel?: string;
  upsellItemId?: string;
  qty: number;
}

export async function calculateAuthoritativeBill(
  admin: SupabaseClient,
  params: {
    items: CartItemInput[];
    fulfillment: 'delivery' | 'pickup';
    lat?: number;
    lng?: number;
    promoCode?: string | null;
    userId?: string | null;
  }
) {
  const { items, fulfillment, lat, lng, promoCode, userId } = params;
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Cart is empty');
  }

  const { data: kitchen, error: kErr } = await admin
    .from('kitchen_config')
    .select('*')
    .eq('id', 1)
    .single();
  if (kErr || !kitchen) throw new Error('Kitchen configuration missing');
  if (!kitchen.is_accepting_orders) throw new Error('Kitchen is currently not accepting orders');

  const variantIds = items.filter((i) => i.itemType === 'menu_item' && i.variantId).map((i) => i.variantId!);
  const addonIds = [...new Set(items.flatMap((i) => i.addonIds || []))];
  const upsellIds = items.filter((i) => i.itemType === 'upsell' && i.upsellItemId).map((i) => i.upsellItemId!);

  const [{ data: variants }, { data: addons }, { data: upsells }] = await Promise.all([
    variantIds.length
      ? admin.from('item_variants').select('*, menu_items(id, name, is_available)').in('id', variantIds)
      : Promise.resolve({ data: [] as any[] }),
    addonIds.length
      ? admin.from('addons').select('*').in('id', addonIds)
      : Promise.resolve({ data: [] as any[] }),
    upsellIds.length
      ? admin.from('upsell_items').select('*').in('id', upsellIds)
      : Promise.resolve({ data: [] as any[] }),
  ]);

  const variantMap = new Map((variants || []).map((v: any) => [v.id, v]));
  const addonMap = new Map((addons || []).map((a: any) => [a.id, a]));
  const upsellMap = new Map((upsells || []).map((u: any) => [u.id, u]));

  let itemTotalPaise = 0;
  const resolvedItems: any[] = [];

  for (const item of items) {
    const qty = Math.max(1, Math.min(20, Math.floor(Number(item.qty) || 1)));
    if (item.itemType === 'menu_item') {
      const v = variantMap.get(item.variantId);
      if (!v || !v.is_available || !v.menu_items?.is_available) {
        throw new Error(`Item ${v?.label || 'selected'} is currently sold out`);
      }
      const chosenAddons = (item.addonIds || []).map((id) => {
        const a = addonMap.get(id);
        if (!a || !a.is_available) throw new Error(`Add-on ${a?.name || ''} is sold out`);
        return { id: a.id, name: a.name, price_paise: a.price_paise };
      });
      const addonsTotal = chosenAddons.reduce((s, a) => s + a.price_paise, 0);
      const unitPricePaise = v.price_paise + addonsTotal;
      const lineTotalPaise = unitPricePaise * qty;
      itemTotalPaise += lineTotalPaise;
      resolvedItems.push({
        item_type: 'menu_item',
        menu_item_id: v.menu_item_id,
        variant_id: v.id,
        upsell_item_id: null,
        item_name: v.menu_items.name,
        variant_label: v.label,
        spice_label: item.spiceLabel || 'Medium',
        addons_snapshot: chosenAddons,
        unit_price_paise: unitPricePaise,
        qty,
        line_total_paise: lineTotalPaise,
      });
    } else if (item.itemType === 'upsell') {
      const u = upsellMap.get(item.upsellItemId);
      if (!u || !u.is_available) {
        throw new Error(`Upsell ${u?.name || 'item'} is currently sold out`);
      }
      const lineTotalPaise = u.price_paise * qty;
      itemTotalPaise += lineTotalPaise;
      resolvedItems.push({
        item_type: 'upsell',
        menu_item_id: null,
        variant_id: null,
        upsell_item_id: u.id,
        item_name: u.name,
        variant_label: 'Add-on',
        spice_label: null,
        addons_snapshot: [],
        unit_price_paise: u.price_paise,
        qty,
        line_total_paise: lineTotalPaise,
      });
    }
  }

  let deliveryFeePaise = 0;
  let estimatedMinutes = kitchen.prep_time_mins;
  if (fulfillment === 'delivery') {
    if (typeof lat !== 'number' || typeof lng !== 'number') {
      deliveryFeePaise = 3500;
    } else {
      const svc = await evaluateServiceability(admin, lat, lng);
      if (!svc.serviceable) throw new Error('Selected location is outside our delivery zone');
      deliveryFeePaise = svc.feePaise;
      estimatedMinutes = svc.etaMinutes || kitchen.prep_time_mins;
    }
  }

  const packagingFeePaise = kitchen.packaging_fee_paise;
  const gstPaise = Math.round(itemTotalPaise * (Number(kitchen.gst_percent) / 100));

  let discountPaise = 0;
  let appliedPromo: any = null;
  if (promoCode && promoCode.trim()) {
    const code = promoCode.trim().toUpperCase();
    const { data: promo } = await admin
      .from('promo_codes')
      .select('*')
      .eq('code', code)
      .eq('is_active', true)
      .single();

    if (!promo) throw new Error('Invalid or expired promo code');
    if (promo.expires_at && new Date(promo.expires_at) < new Date()) {
      throw new Error('Promo code has expired');
    }
    if (itemTotalPaise < promo.min_order_paise) {
      throw new Error(`Minimum order ₹${Math.round(promo.min_order_paise / 100)} required for ${code}`);
    }
    if (userId) {
      const { count } = await admin
        .from('promo_redemptions')
        .select('id', { count: 'exact', head: true })
        .eq('promo_id', promo.id)
        .eq('user_id', userId);
      if ((count || 0) >= promo.max_uses_per_user) {
        throw new Error(`You have already used ${code} the maximum number of times`);
      }
    }
    if (promo.discount_type === 'flat') {
      discountPaise = promo.discount_value;
    } else {
      discountPaise = Math.round((itemTotalPaise * promo.discount_value) / 100);
      if (promo.max_discount_paise) {
        discountPaise = Math.min(discountPaise, promo.max_discount_paise);
      }
    }
    appliedPromo = promo;
  }

  const grandTotalPaise = Math.max(
    0,
    itemTotalPaise + packagingFeePaise + deliveryFeePaise + gstPaise - discountPaise
  );

  return {
    resolvedItems,
    appliedPromo,
    estimatedMinutes,
    bill: {
      itemTotalPaise,
      packagingFeePaise,
      deliveryFeePaise,
      gstPaise,
      discountPaise,
      grandTotalPaise,
    },
  };
}
