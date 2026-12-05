import React, { useState, useMemo, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingBag, User, Navigation, AlertTriangle, ChevronRight } from 'lucide-react';
import { fetchMenuCatalog, fetchUserOrders } from './api/client';
import { supabase } from './lib/supabaseClient';
import { useAuth } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './components/LoginPage';
import { BrandLogo } from './components/BrandLogo';
import { LocationGateModal } from './components/LocationGateModal';
import { MenuCustomizer } from './components/MenuCustomizer';
import { CartDrawer } from './components/CartDrawer';
import { AuthModal } from './components/AuthModal';
import { PaymentModal } from './components/PaymentModal';
import { LiveTrackingScreen } from './components/LiveTrackingScreen';
import { AccountScreen } from './components/AccountScreen';
import { KitchenDashboard } from './components/KitchenDashboard';

const DEFAULT_LOCATION = {
  id: 'loc-1',
  name: 'Tikrapara, Bhagat Singh Chowk',
  city: 'Raipur',
  lat: 21.22565536329738,
  lng: 81.63527168808127,
  eta: '25 mins',
  fee: 35,
  serviceable: true,
};

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, profile, signOut } = useAuth();
  const activeTab =
    location.pathname === '/track'
      ? 'track'
      : location.pathname === '/account'
        ? 'account'
        : 'menu';

  const [catalog, setCatalog] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(() => {
    try {
      const saved = localStorage.getItem('bb_location');
      return saved ? JSON.parse(saved) : DEFAULT_LOCATION;
    } catch {
      return DEFAULT_LOCATION;
    }
  });
  const [isLocationOpen, setIsLocationOpen] = useState(false);

  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [fulfillment, setFulfillment] = useState('delivery');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [instructions, setInstructions] = useState('');

  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [pendingCheckout, setPendingCheckout] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);

  const [activeOrder, setActiveOrder] = useState(null);
  const [activeDelivery, setActiveDelivery] = useState(null);
  const [pastOrders, setPastOrders] = useState([]);

  useEffect(() => {
    fetchMenuCatalog().then(setCatalog).catch(console.error);
  }, []);

  useEffect(() => {
    if (!user?.id) {
      setPastOrders([]);
      setActiveOrder(null);
      setActiveDelivery(null);
      return;
    }
    fetchUserOrders(user.id)
      .then((orders) => {
        setPastOrders(orders);
        const live = orders.find((o) =>
          ['placed', 'accepted', 'preparing', 'ready', 'out_for_delivery'].includes(o.status)
        );
        if (live) {
          setActiveOrder(live);
          setActiveDelivery(live.deliveries?.[0] || null);
        }
      })
      .catch(console.error);
  }, [user?.id]);

  // Realtime subscription for active order & delivery
  useEffect(() => {
    if (!activeOrder?.id) return;
    const channel = supabase
      .channel(`order-track-${activeOrder.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${activeOrder.id}` },
        (payload) => {
          setActiveOrder((prev) => (prev ? { ...prev, ...payload.new } : payload.new));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'deliveries', filter: `order_id=eq.${activeOrder.id}` },
        (payload) => {
          setActiveDelivery(payload.new);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeOrder?.id]);

  const handleSelectLocation = (loc) => {
    setSelectedLocation(loc);
    try {
      localStorage.setItem('bb_location', JSON.stringify(loc));
    } catch {
      // ignore storage errors
    }
  };

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const bill = useMemo(() => {
    const itemTotal = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
    const packaging =
      cart.length > 0 ? Math.round((catalog?.kitchen?.packaging_fee_paise ?? 2500) / 100) : 0;
    const deliveryFee =
      cart.length === 0 || fulfillment === 'pickup' ? 0 : selectedLocation?.fee || 35;
    const gstPct = Number(catalog?.kitchen?.gst_percent ?? 5) / 100;
    const gst = Math.round(itemTotal * gstPct);
    const discount = appliedPromo?.discount || 0;
    const grandTotal = Math.max(0, itemTotal + packaging + deliveryFee + gst - discount);
    return { itemTotal, packaging, deliveryFee, gst, discount, grandTotal };
  }, [cart, fulfillment, selectedLocation, appliedPromo, catalog]);

  const handleAddToCart = (newItem) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.cartItemId === newItem.cartItemId);
      if (existing) {
        return prev.map((i) =>
          i.cartItemId === newItem.cartItemId ? { ...i, qty: i.qty + newItem.qty } : i
        );
      }
      return [...prev, newItem];
    });
  };

  const handleQuickAdd = (product, size) => {
    handleAddToCart({
      cartItemId: `${size.id}-medium-`,
      itemType: 'menu_item',
      menuItemId: product.id,
      variantId: size.id,
      name: product.name,
      sizeId: size.code,
      sizeLabel: size.label,
      spice: 'Medium',
      addons: [],
      unitPrice: Math.round(size.price_paise / 100),
      qty: 1,
    });
  };

  const handleUpdateSizeQty = (variantId, delta) => {
    setCart((prev) => {
      if (delta > 0) {
        const idx = prev.findIndex((i) => i.variantId === variantId);
        if (idx !== -1) {
          return prev.map((item, i) => (i === idx ? { ...item, qty: item.qty + 1 } : item));
        }
        return prev;
      }
      let lastIdx = -1;
      for (let i = prev.length - 1; i >= 0; i--) {
        if (prev[i].variantId === variantId) {
          lastIdx = i;
          break;
        }
      }
      if (lastIdx === -1) return prev;
      return prev
        .map((item, i) => (i === lastIdx ? { ...item, qty: item.qty - 1 } : item))
        .filter((item) => item.qty > 0);
    });
  };

  const handleAddUpsell = (upsell) => {
    handleAddToCart({
      cartItemId: `upsell-${upsell.id}`,
      itemType: 'upsell',
      upsellItemId: upsell.id,
      name: upsell.name,
      sizeId: 'standard',
      sizeLabel: 'Add-on',
      spice: '',
      addons: [],
      unitPrice: Math.round(upsell.price_paise / 100),
      qty: 1,
    });
  };

  const handleUpdateQty = (cartItemId, delta) => {
    setCart((prev) =>
      prev
        .map((i) => (i.cartItemId === cartItemId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const handleRemoveItem = (cartItemId) => {
    setCart((prev) => prev.filter((i) => i.cartItemId !== cartItemId));
  };

  const handleProceedToCheckout = () => {
    if (!selectedLocation?.serviceable && fulfillment === 'delivery') {
      setIsCartOpen(false);
      setIsLocationOpen(true);
      return;
    }
    setIsCartOpen(false);
    if (!user) {
      setPendingCheckout(true);
      setIsAuthOpen(true);
    } else {
      setIsPaymentOpen(true);
    }
  };

  const handleAuthVerified = () => {
    setIsAuthOpen(false);
    if (pendingCheckout) {
      setPendingCheckout(false);
      setIsPaymentOpen(true);
    }
  };

  const handlePaymentSuccess = (order) => {
    setActiveOrder(order);
    setPastOrders((prev) => [order, ...prev]);
    setCart([]);
    setAppliedPromo(null);
    setIsPaymentOpen(false);
    navigate('/track');
  };

  const handleReorder = (order) => {
    const first = order.order_items?.[0];
    if (!first) return;
    const product = catalog?.menuItems?.[0];
    const variant =
      product?.variants?.find((v) => v.id === first.variant_id) || product?.variants?.[1];
    if (!variant) return;
    handleAddToCart({
      cartItemId: `${variant.id}-Medium-`,
      itemType: 'menu_item',
      menuItemId: product.id,
      variantId: variant.id,
      name: product.name,
      sizeId: variant.code,
      sizeLabel: variant.label,
      spice: first.spice_label || 'Medium',
      addons: [],
      unitPrice: Math.round(variant.price_paise / 100),
      qty: first.qty || 1,
    });
    navigate('/');
    setIsCartOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#FFF4DE] text-[#211F1B] pb-24">
      <header className="sticky top-0 z-30 bg-[#FFF4DE]/95 backdrop-blur-md border-b-2 border-[#211F1B]">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <button onClick={() => navigate('/')} className="text-left cursor-pointer">
            <BrandLogo compact />
          </button>
        </div>
      </header>

      {!selectedLocation?.serviceable && (
        <div className="bg-red-600 text-white px-4 py-2.5 text-xs font-bold flex items-center justify-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            Delivery unavailable in {selectedLocation?.name}. Switch to Self-Pickup or{' '}
            <button onClick={() => setIsLocationOpen(true)} className="underline cursor-pointer">
              change location
            </button>
            .
          </span>
        </div>
      )}

      <main className="max-w-3xl mx-auto px-4 pt-5">
        <Routes>
          <Route
            path="/"
            element={
              <MenuCustomizer
                catalog={catalog}
                cart={cart}
                onQuickAdd={handleQuickAdd}
                onUpdateSizeQty={handleUpdateSizeQty}
                onAddCustomized={handleAddToCart}
                selectedLocation={selectedLocation}
                onOpenLocation={() => setIsLocationOpen(true)}
              />
            }
          />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/track"
            element={
              <ProtectedRoute>
                {activeOrder ? (
                  <LiveTrackingScreen
                    order={activeOrder}
                    delivery={activeDelivery}
                    onBackToMenu={() => navigate('/')}
                  />
                ) : (
                  <div className="bg-white border-2 border-[#211F1B] rounded-3xl p-8 text-center shadow-[4px_4px_0px_#211F1B]">
                    <Navigation className="w-10 h-10 text-[#F15A24] mx-auto mb-3" />
                    <h2 className="font-display font-bold text-xl">No Active Order</h2>
                    <p className="text-sm text-[#211F1B]/65 mt-1">
                      Place a biryani order to watch live kitchen prep and rider tracking here.
                    </p>
                    <button
                      onClick={() => navigate('/')}
                      className="mt-4 px-5 py-2.5 rounded-xl bg-[#F15A24] text-white font-bold text-sm border-2 border-[#211F1B] cursor-pointer"
                    >
                      Order Biryani
                    </button>
                  </div>
                )}
              </ProtectedRoute>
            }
          />
          <Route
            path="/account"
            element={
              <ProtectedRoute>
                <AccountScreen
                  userPhone={profile?.phone || user?.phone || ''}
                  fullName={profile?.full_name || ''}
                  pastOrders={pastOrders}
                  selectedLocation={selectedLocation}
                  onReorder={handleReorder}
                  onLogout={async () => {
                    await signOut();
                    navigate('/');
                  }}
                  onOpenLogin={() => navigate('/login')}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/kitchen"
            element={
              <ProtectedRoute>
                <KitchenDashboard />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>

      {cartCount > 0 && activeTab === 'menu' && (
        <div className="fixed bottom-[66px] inset-x-0 z-30 px-4 pb-2 pointer-events-none">
          <div className="max-w-3xl mx-auto pointer-events-auto">
            <button
              onClick={() => setIsCartOpen(true)}
              className="w-full py-3.5 px-4 rounded-2xl bg-[#F15A24] text-white border-2 border-[#211F1B] shadow-[0_6px_20px_rgba(33,31,27,0.28)] flex items-center justify-between cursor-pointer hover:bg-[#d94d1b] transition"
            >
              <span className="font-extrabold text-sm">
                {cartCount} {cartCount === 1 ? 'Item' : 'Items'} • ₹{bill.itemTotal}
              </span>
              <span className="inline-flex items-center gap-2 font-extrabold text-sm">
                <span className="relative inline-flex items-center">
                  <ShoppingBag className="w-5 h-5" />
                  <span className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-[#211F1B] text-[#FFF4DE] text-[10px] font-extrabold flex items-center justify-center">
                    {cartCount}
                  </span>
                </span>
                View Cart <ChevronRight className="w-4 h-4" />
              </span>
            </button>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t-2 border-[#211F1B]">
        <div className="max-w-3xl mx-auto grid grid-cols-3">
          <button
            onClick={() => navigate('/')}
            className={`py-3 flex flex-col items-center gap-1 text-xs font-bold cursor-pointer ${
              activeTab === 'menu' ? 'text-[#F15A24]' : 'text-[#211F1B]/60'
            }`}
          >
            <ShoppingBag className="w-5 h-5" />
            Menu
          </button>
          <button
            onClick={() => navigate('/track')}
            className={`py-3 flex flex-col items-center gap-1 text-xs font-bold cursor-pointer relative ${
              activeTab === 'track' ? 'text-[#F15A24]' : 'text-[#211F1B]/60'
            }`}
          >
            <Navigation className="w-5 h-5" />
            Track Order
            {activeOrder && !['delivered', 'cancelled'].includes(activeOrder.status) && (
              <span className="absolute top-2 right-1/3 w-2 h-2 rounded-full bg-[#F15A24] animate-ping" />
            )}
          </button>
          <button
            onClick={() => navigate('/account')}
            className={`py-3 flex flex-col items-center gap-1 text-xs font-bold cursor-pointer ${
              activeTab === 'account' ? 'text-[#F15A24]' : 'text-[#211F1B]/60'
            }`}
          >
            <User className="w-5 h-5" />
            Account
          </button>
        </div>
      </nav>

      <LocationGateModal
        isOpen={isLocationOpen}
        onClose={() => setIsLocationOpen(false)}
        selectedLocation={selectedLocation}
        onSelectLocation={handleSelectLocation}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        upsells={catalog?.upsells || []}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onAddUpsell={handleAddUpsell}
        fulfillment={fulfillment}
        onChangeFulfillment={setFulfillment}
        selectedLocation={selectedLocation}
        appliedPromo={appliedPromo}
        onApplyPromo={setAppliedPromo}
        instructions={instructions}
        onChangeInstructions={setInstructions}
        bill={bill}
        onProceedToCheckout={handleProceedToCheckout}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => {
          setIsAuthOpen(false);
          setPendingCheckout(false);
        }}
        onVerified={handleAuthVerified}
      />

      <PaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        grandTotal={bill.grandTotal}
        fulfillment={fulfillment}
        userPhone={profile?.phone || user?.phone || ''}
        userName={profile?.full_name || ''}
        cart={cart}
        selectedLocation={selectedLocation}
        appliedPromo={appliedPromo}
        instructions={instructions}
        onPaymentSuccess={handlePaymentSuccess}
      />
    </div>
  );
}
