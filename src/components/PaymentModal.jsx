import React, { useState } from 'react';
import { CreditCard, Smartphone, Banknote, Lock, X, Loader2, CheckCircle2 } from 'lucide-react';
import { createOrderServer, verifyPaymentServer } from '../api/client';

export function PaymentModal({
  isOpen,
  onClose,
  grandTotal,
  fulfillment,
  userPhone,
  userName,
  cart,
  selectedLocation,
  appliedPromo,
  instructions,
  onPaymentSuccess,
}) {
  const [method, setMethod] = useState('upi');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const methods = [
    { id: 'upi', label: 'UPI (GPay / PhonePe / Paytm)', desc: 'Instant verification • Zero extra fee', icon: Smartphone },
    { id: 'card', label: 'Credit / Debit Card', desc: 'Visa, Mastercard, RuPay', icon: CreditCard },
    {
      id: 'cod',
      label: fulfillment === 'pickup' ? 'Pay at Kitchen Counter' : 'Cash on Delivery (COD)',
      desc: 'Pay when you receive your handi',
      icon: Banknote,
    },
  ];

  const handlePay = async () => {
    setError('');
    setProcessing(true);
    try {
      const idempotencyKey =
        crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;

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

      const res = await createOrderServer({
        items: payloadItems,
        fulfillment,
        paymentMethod: method,
        addressSnapshot: selectedLocation
          ? {
              name: selectedLocation.name,
              city: selectedLocation.city || 'Bengaluru',
              lat: selectedLocation.lat,
              lng: selectedLocation.lng,
            }
          : null,
        promoCode: appliedPromo?.code || null,
        instructions,
        idempotencyKey,
      });

      if (method === 'cod') {
        setProcessing(false);
        onPaymentSuccess(res.order);
        return;
      }

      if (!window.Razorpay || !res.razorpayOrderId || !res.razorpayKeyId) {
        throw new Error('Razorpay checkout is not configured yet.');
      }

      const rzp = new window.Razorpay({
        key: res.razorpayKeyId,
        amount: res.order.grand_total_paise,
        currency: 'INR',
        name: 'Barista Biryani',
        description: `Order #${res.order.order_code}`,
        order_id: res.razorpayOrderId,
        prefill: {
          name: userName || '',
          contact: userPhone || '',
        },
        theme: { color: '#F15A24' },
        handler: async (response) => {
          try {
            await verifyPaymentServer({
              orderId: res.order.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setProcessing(false);
            onPaymentSuccess({ ...res.order, status: 'placed', payment_status: 'captured' });
          } catch (err) {
            setProcessing(false);
            setError(err.message || 'Payment verification failed');
          }
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
          },
        },
      });
      rzp.open();
    } catch (err) {
      setProcessing(false);
      setError(err.message || 'Could not place order');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#211F1B]/70 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-md bg-[#FFF4DE] border-2 border-[#211F1B] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden">
        <div className="bg-[#211F1B] text-[#FFF4DE] px-5 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-lg">Checkout & Payment</h2>
            <p className="text-xs text-[#FFF4DE]/70">Logged in as {userPhone}</p>
          </div>
          <button onClick={onClose} disabled={processing} className="p-1 rounded-full hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-white border-2 border-[#211F1B] rounded-2xl p-4 flex items-center justify-between">
            <span className="text-sm font-bold text-[#211F1B]">Total Payable</span>
            <span className="font-display font-extrabold text-2xl text-[#F15A24]">₹{grandTotal}</span>
          </div>

          <div className="space-y-2.5">
            {methods.map((m) => {
              const Icon = m.icon;
              const active = method === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setMethod(m.id)}
                  disabled={processing}
                  className={`w-full text-left p-3.5 rounded-2xl border-2 transition flex items-center gap-3.5 cursor-pointer ${
                    active
                      ? 'bg-white border-[#F15A24] shadow-[2px_2px_0px_#F15A24]'
                      : 'bg-white/75 border-[#211F1B]/15 hover:border-[#211F1B]/40'
                  }`}
                >
                  <div className={`p-2.5 rounded-xl ${active ? 'bg-[#F15A24] text-white' : 'bg-[#FFF4DE] text-[#211F1B]'}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <div className="font-bold text-sm text-[#211F1B]">{m.label}</div>
                    <div className="text-xs text-[#211F1B]/65">{m.desc}</div>
                  </div>
                  {active && <CheckCircle2 className="w-5 h-5 text-[#F15A24]" />}
                </button>
              );
            })}
          </div>

          {error && <p className="text-xs font-bold text-red-600">{error}</p>}

          <button
            onClick={handlePay}
            disabled={processing}
            className="w-full py-3.5 px-5 rounded-xl bg-[#F15A24] text-white font-extrabold text-base border-2 border-[#211F1B] shadow-[3px_3px_0px_#211F1B] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
          >
            {processing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" /> Confirming Order...
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                {method === 'cod' ? `Place Order • ₹${grandTotal}` : `Pay ₹${grandTotal} & Place Order`}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
