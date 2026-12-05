import React, { useState } from 'react';
import { X, Plus, Minus, Trash2, Bike, Store, Tag, Receipt, Sparkles, ArrowRight } from 'lucide-react';
import { validateCartServer } from '../api/client';

export function CartDrawer({
  isOpen,
  onClose,
  cart,
  upsells = [],
  onUpdateQty,
  onRemoveItem,
  onAddUpsell,
  fulfillment,
  onChangeFulfillment,
  selectedLocation,
  appliedPromo,
  onApplyPromo,
  instructions,
  onChangeInstructions,
  bill,
  onProceedToCheckout,
}) {
  const [promoInput, setPromoInput] = useState('');
  const [promoError, setPromoError] = useState('');

  if (!isOpen) return null;

  const handleApplyPromo = async (codeToApply) => {
    const code = (codeToApply || promoInput).trim().toUpperCase();
    if (!code) return;
    setPromoError('');
    try {
      const payloadItems = cart.map((i) =>
        i.itemType === 'upsell'
          ? { itemType: 'upsell', upsellItemId: i.upsellItemId, qty: i.qty }
          : {
              itemType: 'menu_item',
              variantId: i.variantId,
              addonIds: (i.addons || []).map((a) => a.id),
              spiceLabel: i.spice,
              qty: i.qty,
            }
      );
      const res = await validateCartServer({
        items: payloadItems,
        fulfillment,
        lat: selectedLocation?.lat,
        lng: selectedLocation?.lng,
        promoCode: code,
      });
      onApplyPromo({
        code,
        discount: Math.round(res.bill.discountPaise / 100),
      });
      setPromoInput('');
    } catch (err) {
      setPromoError(err.message || 'Invalid coupon');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#211F1B]/65 backdrop-blur-xs">
      <div className="w-full max-w-md bg-[#FFF4DE] h-full flex flex-col border-l-2 border-[#211F1B] shadow-2xl">
        {/* Header */}
        <div className="bg-[#211F1B] text-[#FFF4DE] px-5 py-4 flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-display font-bold text-lg">Your Cart</h2>
            <p className="text-xs text-[#FFF4DE]/70">
              {cart.length === 0 ? 'Empty handi' : `${cart.reduce((s, i) => s + i.qty, 0)} item(s) • Barista Biryani`}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 transition cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {cart.length === 0 ? (
            <div className="text-center py-16 px-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-white border-2 border-[#211F1B] flex items-center justify-center mb-3 text-2xl">
                🍲
              </div>
              <h3 className="font-display font-bold text-lg text-[#211F1B]">Your handi is empty</h3>
              <p className="text-sm text-[#211F1B]/65 mt-1">
                Pick a 300g, 500g HALF, or 1kg Full Dum Biryani to get started.
              </p>
            </div>
          ) : (
            <>
              {/* Step 4: Delivery vs Self-Pickup Toggle */}
              <div className="bg-white border-2 border-[#211F1B] rounded-2xl p-1.5 grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => onChangeFulfillment('delivery')}
                  className={`py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
                    fulfillment === 'delivery'
                      ? 'bg-[#F15A24] text-white shadow-xs'
                      : 'text-[#211F1B]/70 hover:bg-[#FFF4DE]'
                  }`}
                >
                  <Bike className="w-4 h-4" /> Delivery ({selectedLocation?.eta || '25m'})
                </button>
                <button
                  onClick={() => onChangeFulfillment('pickup')}
                  className={`py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
                    fulfillment === 'pickup'
                      ? 'bg-[#211F1B] text-[#FFF4DE] shadow-xs'
                      : 'text-[#211F1B]/70 hover:bg-[#FFF4DE]'
                  }`}
                >
                  <Store className="w-4 h-4" /> Self-Pickup (No Fee)
                </button>
              </div>

              {/* Cart Items */}
              <div className="bg-white border-2 border-[#211F1B] rounded-2xl divide-y divide-[#211F1B]/10">
                {cart.map((item) => (
                  <div key={item.cartItemId} className="p-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-sm text-[#211F1B]">{item.name}</div>
                      <div className="text-xs text-[#8D351F] font-semibold mt-0.5">
                        {item.sizeLabel} {item.spice ? `• ${item.spice}` : ''}
                      </div>
                      {item.addons?.length > 0 && (
                        <div className="text-[11px] text-[#211F1B]/65 mt-0.5">
                          + {item.addons.map((a) => a.name).join(', ')}
                        </div>
                      )}
                      <div className="font-extrabold text-sm text-[#211F1B] mt-1.5">
                        ₹{item.unitPrice * item.qty}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <div className="flex items-center gap-2 bg-[#FFF4DE] border border-[#211F1B] rounded-lg px-2 py-1">
                        <button
                          onClick={() => onUpdateQty(item.cartItemId, -1)}
                          className="p-0.5 hover:text-[#F15A24] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-extrabold w-4 text-center">{item.qty}</span>
                        <button
                          onClick={() => onUpdateQty(item.cartItemId, 1)}
                          className="p-0.5 hover:text-[#F15A24] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        onClick={() => onRemoveItem(item.cartItemId)}
                        className="text-[11px] text-red-600 font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Step 5: Upsell Section */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#8D351F]">
                  <Sparkles className="w-3.5 h-3.5 text-[#F15A24]" /> Complete Your Meal
                </div>
                <div className="flex gap-2.5 overflow-x-auto pb-1">
                  {upsells
                    .filter((u) => u.is_available)
                    .map((up) => (
                    <div
                      key={up.id}
                      className="min-w-[155px] bg-white border-2 border-[#211F1B]/20 rounded-xl p-3 flex flex-col justify-between shrink-0"
                    >
                      <div>
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#FFF4DE] text-[#8D351F]">
                          {up.tag}
                        </span>
                        <div className="font-bold text-xs text-[#211F1B] mt-1.5 leading-snug">
                          {up.name}
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-3">
                        <span className="font-extrabold text-xs">₹{Math.round(up.price_paise / 100)}</span>
                        <button
                          onClick={() => onAddUpsell(up)}
                          className="px-2.5 py-1 rounded-lg bg-[#FFF4DE] border border-[#211F1B] text-[#F15A24] font-extrabold text-xs hover:bg-[#F15A24] hover:text-white transition cursor-pointer"
                        >
                          + Add
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Coupon Code */}
              <div className="bg-white border-2 border-[#211F1B]/15 rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#211F1B]">
                  <Tag className="w-4 h-4 text-[#F15A24]" /> Apply Coupon
                </div>
                {appliedPromo ? (
                  <div className="flex items-center justify-between bg-green-50 border border-green-300 rounded-xl px-3 py-2">
                    <div>
                      <div className="text-xs font-extrabold text-green-800">{appliedPromo.code} Applied!</div>
                      <div className="text-[11px] text-green-700">You saved ₹{appliedPromo.discount}</div>
                    </div>
                    <button
                      onClick={() => onApplyPromo(null)}
                      className="text-xs font-bold text-red-600 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="Enter BIRYANI50 or FIRST100"
                        className="flex-1 px-3 py-2 rounded-xl border border-[#211F1B]/20 text-xs font-bold uppercase outline-none focus:border-[#F15A24]"
                      />
                      <button
                        onClick={() => handleApplyPromo()}
                        className="px-4 py-2 rounded-xl bg-[#211F1B] text-[#FFF4DE] text-xs font-bold hover:bg-[#35322c] cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                    {promoError && <p className="text-[11px] font-semibold text-red-600">{promoError}</p>}
                  </>
                )}
              </div>

              {/* Cooking / Delivery Instructions */}
              <input
                type="text"
                value={instructions}
                onChange={(e) => onChangeInstructions(e.target.value)}
                placeholder="Add delivery/cooking note (e.g., Leave at gate, extra tissue)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#211F1B]/15 text-xs font-medium outline-none focus:border-[#F15A24]"
              />

              {/* Step 6: Estimate Bill */}
              <div className="bg-white border-2 border-[#211F1B] rounded-2xl p-4 space-y-2">
                <div className="flex items-center gap-1.5 font-display font-bold text-sm text-[#211F1B] pb-1 border-b border-[#211F1B]/10">
                  <Receipt className="w-4 h-4 text-[#F15A24]" /> Estimate Bill
                </div>
                <div className="flex justify-between text-xs text-[#211F1B]/80">
                  <span>Item Total</span>
                  <span className="font-semibold">₹{bill.itemTotal}</span>
                </div>
                <div className="flex justify-between text-xs text-[#211F1B]/80">
                  <span>Handi Packaging Charges</span>
                  <span className="font-semibold">₹{bill.packaging}</span>
                </div>
                <div className="flex justify-between text-xs text-[#211F1B]/80">
                  <span>{fulfillment === 'pickup' ? 'Self-Pickup' : 'Delivery Partner Fee'}</span>
                  <span className="font-semibold">{bill.deliveryFee === 0 ? 'FREE' : `₹${bill.deliveryFee}`}</span>
                </div>
                <div className="flex justify-between text-xs text-[#211F1B]/80">
                  <span>GST (5%)</span>
                  <span className="font-semibold">₹{bill.gst}</span>
                </div>
                {bill.discount > 0 && (
                  <div className="flex justify-between text-xs text-green-700 font-bold">
                    <span>Promo Discount ({appliedPromo?.code})</span>
                    <span>-₹{bill.discount}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-dashed border-[#211F1B]/25 flex justify-between items-center">
                  <span className="font-extrabold text-sm text-[#211F1B]">To Pay</span>
                  <span className="font-display font-extrabold text-lg text-[#F15A24]">₹{bill.grandTotal}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer CTA */}
        {cart.length > 0 && (
          <div className="p-4 bg-white border-t-2 border-[#211F1B] shrink-0">
            <button
              onClick={onProceedToCheckout}
              className="w-full py-3.5 px-5 rounded-xl bg-[#F15A24] text-white font-extrabold text-sm sm:text-base border-2 border-[#211F1B] shadow-[3px_3px_0px_#211F1B] hover:translate-y-[-1px] active:translate-y-[1px] transition flex items-center justify-between cursor-pointer"
            >
              <span>Proceed to Checkout</span>
              <span className="inline-flex items-center gap-1.5">
                ₹{bill.grandTotal} <ArrowRight className="w-4 h-4" />
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
