export const BIRYANI_PRODUCT = {
  id: 'barista-signature-dum-biryani',
  name: 'Barista Signature Dum Biryani',
  subtitle: 'Slow-cooked in sealed handi with aged basmati, saffron & caramelized birista',
  tag: 'Bestseller • Chef’s Special',
  prepTime: '22–28 mins',
  rating: 4.8,
  ratingCount: '2.4k+',
  sizes: [
    { id: '300g', label: '300g', sublabel: 'Solo Bowl • Serves 1', price: 250 },
    { id: '500g', label: '500g HALF', sublabel: 'Classic Handi • Serves 1–2', price: 450, popular: true },
    { id: '1kg', label: '1kg Full', sublabel: 'Family Handi • Serves 3–4', price: 690 },
  ],
  spiceLevels: [
    { id: 'mild', label: 'Mild', desc: 'Aromatic & gentle' },
    { id: 'medium', label: 'Medium', desc: 'Balanced dum spice' },
    { id: 'fiery', label: 'Fiery Dum', desc: 'Extra green chili & pepper' },
  ],
  addons: [
    { id: 'raita', name: 'Burhani Mint Raita', price: 40, veg: true },
    { id: 'salan', name: 'Mirchi Ka Salan', price: 45, veg: true },
    { id: 'egg', name: '2 Boiled Eggs', price: 35, veg: false },
    { id: 'birista', name: 'Extra Crispy Birista', price: 30, veg: true },
  ],
};

export const UPSELL_ITEMS = [
  { id: 'gulab-jamun', name: 'Warm Gulab Jamun (2 pcs)', price: 79, veg: true, tag: 'Sweet Finish' },
  { id: 'masala-chai', name: 'Barista Masala Chai (250ml)', price: 89, veg: true, tag: 'Signature' },
  { id: 'thums-up', name: 'Thums Up (300ml)', price: 45, veg: true, tag: 'Chilled' },
];

export const PROMO_CODES = [
  { code: 'BIRYANI50', desc: 'Flat ₹50 OFF on orders above ₹399', minOrder: 399, discount: 50 },
  { code: 'FIRST100', desc: 'Flat ₹100 OFF on orders above ₹599', minOrder: 599, discount: 100 },
];

export const SERVICEABLE_LOCATIONS = [
  { id: 'loc-1', name: 'Indiranagar, 100 Feet Road', city: 'Bengaluru', eta: '25 mins', fee: 35, serviceable: true },
  { id: 'loc-2', name: 'Koramangala 4th Block', city: 'Bengaluru', eta: '28 mins', fee: 40, serviceable: true },
  { id: 'loc-3', name: 'HSR Layout Sector 2', city: 'Bengaluru', eta: '32 mins', fee: 45, serviceable: true },
  { id: 'loc-4', name: 'Whitefield Main Road (Outside Zone)', city: 'Bengaluru', eta: null, fee: 0, serviceable: false },
];

export const INITIAL_PAST_ORDERS = [
  {
    id: 'BB-8492',
    date: 'Yesterday, 8:15 PM',
    status: 'Delivered',
    fulfillment: 'delivery',
    total: 539,
    items: [
      {
        sizeId: '500g',
        sizeLabel: '500g HALF',
        spice: 'Medium',
        addons: ['Burhani Mint Raita'],
        qty: 1,
        unitPrice: 490,
      },
    ],
  },
];
