-- Barista Biryani: Initial Seed Data

insert into public.kitchen_config (id, name, lat, lng, is_accepting_orders, prep_time_mins, packaging_fee_paise, gst_percent)
values (1, 'Barista Biryani Cloud Kitchen', 21.22565536329738, 81.63527168808127, true, 22, 2500, 5.00)
on conflict (id) do nothing;

insert into public.serviceable_zones (name, city, center_lat, center_lng, max_radius_km, base_fee_paise, per_km_fee_paise, max_fee_paise, is_active)
values ('Raipur Primary Zone', 'Raipur', 21.22565536329738, 81.63527168808127, 6.00, 2500, 500, 6500, true);

insert into public.categories (slug, name, sort_order, is_active)
values ('signature-biryani', 'Signature Dum Biryani', 1, true);

insert into public.menu_items (category_id, slug, name, subtitle, tag, is_veg, prep_time_label, rating, rating_count_label, is_available, sort_order)
select id,
  'barista-signature-dum-biryani',
  'Barista Signature Dum Biryani',
  'Slow-cooked in sealed handi with aged basmati, saffron & caramelized birista',
  'Bestseller • Chef’s Special',
  false,
  '22–28 mins',
  4.8,
  '2.4k+',
  true,
  1
from public.categories where slug = 'signature-biryani';

insert into public.item_variants (menu_item_id, code, label, sublabel, price_paise, is_popular, is_available, sort_order)
select m.id, v.code, v.label, v.sublabel, v.price_paise, v.is_popular, true, v.sort_order
from public.menu_items m
cross join (values
  ('300g', '300g', 'Solo Bowl • Serves 1', 25000, false, 1),
  ('500g', '500g HALF', 'Classic Handi • Serves 1–2', 45000, true, 2),
  ('1kg', '1kg Full', 'Family Handi • Serves 3–4', 69000, false, 3)
) as v(code, label, sublabel, price_paise, is_popular, sort_order)
where m.slug = 'barista-signature-dum-biryani';

insert into public.spice_levels (code, label, description, is_default, sort_order)
values
  ('mild', 'Mild', 'Aromatic & gentle', false, 1),
  ('medium', 'Medium', 'Balanced dum spice', true, 2),
  ('fiery', 'Fiery Dum', 'Extra green chili & pepper', false, 3);

insert into public.addons (code, name, price_paise, is_veg, is_available, sort_order)
values
  ('raita', 'Burhani Mint Raita', 4000, true, true, 1),
  ('salan', 'Mirchi Ka Salan', 4500, true, true, 2),
  ('egg', '2 Boiled Eggs', 3500, false, true, 3),
  ('birista', 'Extra Crispy Birista', 3000, true, true, 4);

insert into public.item_addons (menu_item_id, addon_id)
select m.id, a.id
from public.menu_items m
cross join public.addons a
where m.slug = 'barista-signature-dum-biryani';

insert into public.upsell_items (code, name, tag, price_paise, is_veg, is_available, sort_order)
values
  ('gulab-jamun', 'Warm Gulab Jamun (2 pcs)', 'Sweet Finish', 7900, true, true, 1),
  ('masala-chai', 'Barista Masala Chai (250ml)', 'Signature', 8900, true, true, 2),
  ('thums-up', 'Thums Up (300ml)', 'Chilled', 4500, true, true, 3);

insert into public.promo_codes (code, description, discount_type, discount_value, min_order_paise, max_uses_per_user, is_active)
values
  ('BIRYANI50', 'Flat ₹50 OFF on orders above ₹399', 'flat', 5000, 39900, 10, true),
  ('FIRST100', 'Flat ₹100 OFF on orders above ₹599', 'flat', 10000, 59900, 1, true);
