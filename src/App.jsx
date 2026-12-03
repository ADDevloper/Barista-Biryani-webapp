import React, { useState, useMemo, useEffect } from 'react';
import { ShoppingBag, User, Navigation, AlertTriangle, ChevronRight } from 'lucide-react';
import { fetchCurrentUser } from './api/client';
import { BrandLogo } from './components/BrandLogo';
import { LocationGateModal } from './components/LocationGateModal';
import { MenuCustomizer } from './components/MenuCustomizer';
import { CartDrawer } from './components/CartDrawer';
import { AuthModal } from './components/AuthModal';
import { PaymentModal } from './components/PaymentModal';
import { LiveTrackingScreen } from './components/LiveTrackingScreen';
import { AccountScreen } from './components/AccountScreen';
import { SERVICEABLE_LOCATIONS, INITIAL_PAST_ORDERS, BIRYANI_PRODUCT } from './data/menuData';

export default function App() {
  const [activeTab, setActiveTab] = useState('menu'); // 'menu' | 'track' | 'account'
  const [selectedLocation, setSelectedLocation] = useState(() => {
    try {
      const saved = localStorage.getItem('bb_location');
      return saved ? JSON.parse(saved) : SERVICEABLE_LOCATIONS[0];
    } catch {
      return SERVICEABLE_LOCATIONS[0];
    }
  });
  const [isLocationOpen, setIsLocationOpen] = useState(false);

  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [fulfillment, setFulfillment] = useState('delivery'); // 'delivery' | 'pickup'
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [instructions, setInstructions] = useState('');

  const [userPhone, setUserPhone] = useState('');
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [pendingCheckout, setPendingCheckout] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);

  const [activeOrder, setActiveOrder] = useState(null);
  const [trackingStage, setTrackingStage] = useState(0);
  const [pastOrders, setPastOrders] = useState(INITIAL_PAST_ORDERS);

  useEffect(() => {
    const token = localStorage.getItem('bb_auth_token');
    if (!token) return;
    fetchCurrentUser(token)
      .then((data) => {
        if (data?.user?.phone) setUserPhone(data.user.phone);
      })
      .catch(() => {
        localStorage.removeItem('bb_auth_token');
      });
  }, []);

  const handleSelectLocation = (loc) => {
    setSelectedLocation(loc);
    try {
      localStorage.setItem('bb_location', JSON.stringify(loc));
    } catch {
      // ignore storage errors
    }
  };

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  // Estimate Bill Calculation
  const bill = useMemo(() => {
    const itemTotal = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
    const packaging = cart.length > 0 ? 25 : 0;
    const deliveryFee =
      cart.length === 0 || fulfillment === 'pickup' ? 0 : selectedLocation?.fee || 35;
    const gst = Math.round(itemTotal * 0.05);
    const discount =
      appliedPromo && itemTotal >= appliedPromo.minOrder ? appliedPromo.discount : 0;
    const grandTotal = Math.max(0, itemTotal + packaging + deliveryFee + gst - discount);
    return { itemTotal, packaging, deliveryFee, gst, discount, grandTotal };
  }, [cart, fulfillment, selectedLocation, appliedPromo]);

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

  const handleQuickAdd = (size) => {
    handleAddToCart({
      cartItemId: `${size.id}-medium-`,
      name: BIRYANI_PRODUCT.name,
      sizeId: size.id,
      sizeLabel: size.label,
      spice: 'Medium',
      addons: [],
      unitPrice: size.price,
      qty: 1,
    });
  };

  const handleUpdateSizeQty = (sizeId, delta) => {
    setCart((prev) => {
      if (delta > 0) {
        const idx = prev.findIndex((i) => i.sizeId === sizeId);
        if (idx !== -1) {
          return prev.map((item, i) => (i === idx ? { ...item, qty: item.qty + 1 } : item));
        }
        return prev;
      }
      // delta < 0: decrement the last matching item for this sizeId
      let lastIdx = -1;
      for (let i = prev.length - 1; i >= 0; i--) {
        if (prev[i].sizeId === sizeId) {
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
      name: upsell.name,
      sizeId: 'standard',
      sizeLabel: 'Add-on',
      spice: '',
      addons: [],
      unitPrice: upsell.price,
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
    if (!userPhone) {
      setPendingCheckout(true);
      setIsAuthOpen(true);
    } else {
      setIsPaymentOpen(true);
    }
  };

  const handleAuthVerified = (phone, token) => {
    setUserPhone(phone);
    if (token) localStorage.setItem('bb_auth_token', token);
    setIsAuthOpen(false);
    if (pendingCheckout) {
      setPendingCheckout(false);
      setIsPaymentOpen(true);
    }
  };

  const handleLogout = () => {
    setUserPhone('');
    localStorage.removeItem('bb_auth_token');
  };

  const handlePaymentSuccess = (method) => {
    const newOrder = {
      id: `BB-${Math.floor(1000 + Math.random() * 9000)}`,
      date: 'Just now',
      status: 'Active',
      fulfillment,
      paymentMethod: method.toUpperCase(),
      locationName: selectedLocation?.name || 'Indiranagar',
      deliveryPin: String(Math.floor(1000 + Math.random() * 9000)),
      total: bill.grandTotal,
      items: cart.map((i) => ({
        sizeId: i.sizeId,
        sizeLabel: i.sizeLabel,
        spice: i.spice,
        addons: i.addons?.map((a) => a.name) || [],
        qty: i.qty,
        unitPrice: i.unitPrice,
      })),
    };

    setActiveOrder(newOrder);
    setTrackingStage(0);
    setPastOrders((prev) => [{ ...newOrder, status: 'Placed' }, ...prev]);
    setCart([]);
    setAppliedPromo(null);
    setIsPaymentOpen(false);
    setActiveTab('track');
  };

  const handleReorder = (order) => {
    const first = order.items[0];
    if (!first) return;
    const sizeObj =
      BIRYANI_PRODUCT.sizes.find((s) => s.id === first.sizeId) || BIRYANI_PRODUCT.sizes[1];
    handleAddToCart({
      cartItemId: `${sizeObj.id}-Medium-`,
      name: BIRYANI_PRODUCT.name,
      sizeId: sizeObj.id,
      sizeLabel: sizeObj.label,
      spice: first.spice || 'Medium',
      addons: [],
      unitPrice: sizeObj.price,
      qty: first.qty || 1,
    });
    setActiveTab('menu');
    setIsCartOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#FFF4DE] text-[#211F1B] pb-24">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 bg-[#FFF4DE]/95 backdrop-blur-md border-b-2 border-[#211F1B]">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <button onClick={() => setActiveTab('menu')} className="text-left cursor-pointer">
            <BrandLogo compact />
          </button>
        </div>
      </header>

      {/* Non-Serviceable Warning Banner */}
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

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-4 pt-5">
        {activeTab === 'menu' && (
          <MenuCustomizer
            cart={cart}
            onQuickAdd={handleQuickAdd}
            onUpdateSizeQty={handleUpdateSizeQty}
            onAddCustomized={handleAddToCart}
            selectedLocation={selectedLocation}
            onOpenLocation={() => setIsLocationOpen(true)}
          />
        )}

        {activeTab === 'track' && (
          activeOrder ? (
            <LiveTrackingScreen
              order={activeOrder}
              stageIndex={trackingStage}
              onAdvanceStage={() => setTrackingStage((s) => Math.min(4, s + 1))}
              onBackToMenu={() => setActiveTab('menu')}
            />
          ) : (
            <div className="bg-white border-2 border-[#211F1B] rounded-3xl p-8 text-center shadow-[4px_4px_0px_#211F1B]">
              <Navigation className="w-10 h-10 text-[#F15A24] mx-auto mb-3" />
              <h2 className="font-display font-bold text-xl">No Active Order</h2>
              <p className="text-sm text-[#211F1B]/65 mt-1">
                Place a biryani order to watch live kitchen prep and rider tracking here.
              </p>
              <button
                onClick={() => setActiveTab('menu')}
                className="mt-4 px-5 py-2.5 rounded-xl bg-[#F15A24] text-white font-bold text-sm border-2 border-[#211F1B] cursor-pointer"
              >
                Order Biryani
              </button>
            </div>
          )
        )}

        {activeTab === 'account' && (
          <AccountScreen
            userPhone={userPhone}
            pastOrders={pastOrders}
            selectedLocation={selectedLocation}
            onReorder={handleReorder}
            onLogout={handleLogout}
            onOpenLogin={() => setIsAuthOpen(true)}
          />
        )}
      </main>

      {/* Domino's-style Floating Cart Bar (Total quantity of all 3 combined) */}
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

      {/* Bottom Mobile Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t-2 border-[#211F1B]">
        <div className="max-w-3xl mx-auto grid grid-cols-3">
          <button
            onClick={() => setActiveTab('menu')}
            className={`py-3 flex flex-col items-center gap-1 text-xs font-bold cursor-pointer ${
              activeTab === 'menu' ? 'text-[#F15A24]' : 'text-[#211F1B]/60'
            }`}
          >
            <ShoppingBag className="w-5 h-5" />
            Menu
          </button>
          <button
            onClick={() => setActiveTab('track')}
            className={`py-3 flex flex-col items-center gap-1 text-xs font-bold cursor-pointer relative ${
              activeTab === 'track' ? 'text-[#F15A24]' : 'text-[#211F1B]/60'
            }`}
          >
            <Navigation className="w-5 h-5" />
            Track Order
            {activeOrder && trackingStage < 4 && (
              <span className="absolute top-2 right-1/3 w-2 h-2 rounded-full bg-[#F15A24] animate-ping" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('account')}
            className={`py-3 flex flex-col items-center gap-1 text-xs font-bold cursor-pointer ${
              activeTab === 'account' ? 'text-[#F15A24]' : 'text-[#211F1B]/60'
            }`}
          >
            <User className="w-5 h-5" />
            Account
          </button>
        </div>
      </nav>

      {/* Modals & Drawers */}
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
        userPhone={userPhone}
        onPaymentSuccess={handlePaymentSuccess}
      />
    </div>
  );
}
