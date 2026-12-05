import React from 'react';
import { CheckCircle2, ChefHat, Package, Bike, Home, PhoneCall, KeyRound, MapPin } from 'lucide-react';

const STAGES = [
  { key: 'placed', label: 'Order Placed', desc: 'Waiting for kitchen confirmation', icon: CheckCircle2 },
  { key: 'accepted', label: 'Accepted by Kitchen', desc: 'Kitchen has received your order', icon: CheckCircle2 },
  { key: 'preparing', label: 'Dum Cooking', desc: 'Chef is sealing your fresh handi', icon: ChefHat },
  { key: 'ready', label: 'Packed & Ready', desc: 'Quality checked & sealed with birista', icon: Package },
  { key: 'out_for_delivery', label: 'Out for Delivery', desc: 'Delivery partner is on the way', icon: Bike },
  { key: 'delivered', label: 'Delivered', desc: 'Enjoy your Barista Biryani!', icon: Home },
];

export function LiveTrackingScreen({ order, delivery, onBackToMenu }) {
  if (!order) return null;

  const isPickup = order.fulfillment === 'pickup';
  const stageIndex = Math.max(
    0,
    STAGES.findIndex((s) => s.key === order.status)
  );
  const currentStage = STAGES[stageIndex] || STAGES[0];
  const progressPct = (stageIndex / (STAGES.length - 1)) * 100;

  return (
    <div className="space-y-5">
      {/* Top Status Banner */}
      <div className="bg-[#211F1B] text-[#FFF4DE] border-2 border-[#211F1B] rounded-3xl p-5 shadow-[4px_4px_0px_#F15A24]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#D9A441]">
            Order #{order.order_code}
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-[#F15A24] text-white text-xs font-extrabold">
            {order.status === 'delivered'
              ? 'Completed'
              : order.status === 'cancelled'
                ? 'Cancelled'
                : isPickup
                  ? `Ready in ~${order.estimated_minutes || 22} mins`
                  : `ETA ${order.estimated_minutes || 25} mins`}
          </span>
        </div>

        <h2 className="font-display text-2xl font-extrabold mt-2">{currentStage.label}</h2>
        <p className="text-sm text-[#FFF4DE]/75 mt-0.5">{currentStage.desc}</p>

        {/* Live Route Bar */}
        {!isPickup && (
          <div className="mt-4 relative h-32 rounded-2xl bg-[#312D26] border border-white/10 overflow-hidden p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#FFF4DE]/70">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#D9A441]" /> Cloud Kitchen
              </span>
              <span className="inline-flex items-center gap-1 truncate max-w-[180px]">
                <Home className="w-3.5 h-3.5 text-[#F15A24] shrink-0" />
                {order.delivery_address_snapshot?.name || 'Your Location'}
              </span>
            </div>

            <div className="relative h-2 bg-white/15 rounded-full my-auto">
              <div
                className="h-full bg-[#F15A24] rounded-full transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-[#D9A441] border-2 border-[#211F1B] flex items-center justify-center shadow-md transition-all duration-500"
                style={{ left: `${progressPct}%` }}
              >
                <Bike className="w-4 h-4 text-[#211F1B]" />
              </div>
            </div>

            <div className="text-[11px] text-[#FFF4DE]/60 text-center">
              Live updates via Supabase Realtime
            </div>
          </div>
        )}
      </div>

      {/* Stepper */}
      <div className="bg-white border-2 border-[#211F1B] rounded-3xl p-5 space-y-4">
        <h3 className="font-display font-bold text-base text-[#211F1B]">Order Progress</h3>
        <div className="space-y-3">
          {STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const done = idx <= stageIndex;
            const active = idx === stageIndex;
            return (
              <div key={stage.key} className="flex items-center gap-3.5">
                <div
                  className={`w-9 h-9 rounded-xl border-2 flex items-center justify-center shrink-0 transition ${
                    done
                      ? 'bg-[#F15A24] border-[#211F1B] text-white'
                      : 'bg-[#FFF4DE] border-[#211F1B]/20 text-[#211F1B]/35'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className={`text-sm font-bold ${done ? 'text-[#211F1B]' : 'text-[#211F1B]/40'}`}>
                    {stage.label}
                  </div>
                  {active && <div className="text-xs text-[#8D351F] font-medium">{stage.desc}</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Delivery PIN + 3PL Partner Card */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-white border-2 border-[#211F1B] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase text-[#8D351F] flex items-center gap-1">
              <KeyRound className="w-3.5 h-3.5" /> Delivery PIN
            </div>
            <div className="font-display font-extrabold text-2xl tracking-widest text-[#211F1B] mt-0.5">
              {order.delivery_pin}
            </div>
          </div>
          <span className="text-[11px] text-[#211F1B]/65 max-w-[120px] text-right">
            Share with rider to confirm handoff
          </span>
        </div>

        <div className="bg-white border-2 border-[#211F1B] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase text-[#8D351F]">Delivery Partner</div>
            <div className="font-bold text-sm text-[#211F1B] mt-0.5">
              {delivery?.rider_name || 'Assigning 3PL Rider...'}
            </div>
            <div className="text-xs text-[#211F1B]/60">
              {delivery?.vehicle_number || delivery?.provider || 'Third-Party Logistics'}
            </div>
          </div>
          {delivery?.rider_phone && (
            <a
              href={`tel:${delivery.rider_phone}`}
              className="p-2.5 rounded-xl bg-[#FFF4DE] border border-[#211F1B] text-[#F15A24] hover:bg-[#F15A24] hover:text-white transition"
              title="Call Rider"
            >
              <PhoneCall className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>

      <button
        onClick={onBackToMenu}
        className="w-full py-3 rounded-xl bg-[#211F1B] text-[#FFF4DE] font-bold text-sm hover:bg-[#35322c] transition cursor-pointer"
      >
        Back to Menu
      </button>
    </div>
  );
}
