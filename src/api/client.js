import { supabase } from '../lib/supabaseClient';

export async function fetchMenuCatalog() {
  const [
    { data: kitchen, error: kErr },
    { data: items, error: mErr },
    { data: spiceLevels, error: sErr },
    { data: addons, error: aErr },
    { data: upsells, error: uErr },
  ] = await Promise.all([
    supabase.from('kitchen_config').select('*').eq('id', 1).single(),
    supabase
      .from('menu_items')
      .select('*, item_variants(*)')
      .order('sort_order', { ascending: true }),
    supabase.from('spice_levels').select('*').order('sort_order', { ascending: true }),
    supabase.from('addons').select('*').order('sort_order', { ascending: true }),
    supabase.from('upsell_items').select('*').order('sort_order', { ascending: true }),
  ]);

  if (kErr || mErr || sErr || aErr || uErr) {
    throw new Error(
      kErr?.message || mErr?.message || sErr?.message || aErr?.message || uErr?.message
    );
  }

  return {
    kitchen,
    menuItems: (items || []).map((item) => ({
      ...item,
      variants: (item.item_variants || []).sort((a, b) => a.sort_order - b.sort_order),
    })),
    spiceLevels: spiceLevels || [],
    addons: addons || [],
    upsells: upsells || [],
  };
}

export async function checkServiceability(lat, lng, label) {
  const { data, error } = await supabase.functions.invoke('check-serviceability', {
    body: { lat, lng, label },
  });
  if (error) throw new Error(error.message || 'Failed to check serviceability');
  if (data?.error) throw new Error(data.error);
  return { ...data, name: label || data.zoneName || `Pinned (${lat.toFixed(4)}, ${lng.toFixed(4)})` };
}

export async function validateCartServer(payload) {
  const { data, error } = await supabase.functions.invoke('validate-cart', {
    body: payload,
  });
  if (error) throw new Error(error.message || 'Failed to validate cart');
  if (data?.error) throw new Error(data.error);
  return data;
}

export async function createOrderServer(payload) {
  const { data, error } = await supabase.functions.invoke('create-order', {
    body: payload,
  });
  if (error) throw new Error(error.message || 'Failed to create order');
  if (data?.error) throw new Error(data.error);
  return data;
}

export async function verifyPaymentServer(payload) {
  const { data, error } = await supabase.functions.invoke('verify-payment', {
    body: payload,
  });
  if (error) throw new Error(error.message || 'Payment verification failed');
  if (data?.error) throw new Error(data.error);
  return data;
}

export async function kitchenUpdateOrder(payload) {
  const { data, error } = await supabase.functions.invoke('kitchen-update-order', {
    body: payload,
  });
  if (error) throw new Error(error.message || 'Kitchen update failed');
  if (data?.error) throw new Error(data.error);
  return data;
}

export async function fetchUserOrders(userId) {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*), deliveries(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) throw error;
  return data || [];
}

export async function fetchUserAddresses(userId) {
  const { data, error } = await supabase
    .from('user_addresses')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function saveUserAddress(userId, address) {
  const { data, error } = await supabase
    .from('user_addresses')
    .insert({ user_id: userId, ...address })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function searchAddresses(q) {
  if (!q || q.trim().length < 3) return [];
  const { data, error } = await supabase.functions.invoke('geocode', {
    body: { mode: 'search', q: q.trim() },
  });
  if (error) return [];
  return data?.results || [];
}

export async function reverseGeocode(lat, lng) {
  const { data, error } = await supabase.functions.invoke('geocode', {
    body: { mode: 'reverse', lat, lng },
  });
  if (error || !data) {
    return { name: `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`, city: 'Bengaluru' };
  }
  return data;
}
