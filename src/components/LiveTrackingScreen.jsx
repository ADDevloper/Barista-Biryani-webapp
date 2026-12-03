import React from 'react';
import { CheckCircle2, ChefHat, Package, Bike, Home, PhoneCall, KeyRound, MapPin, FastForward } from 'lucide-react';

const STAGES = [
  { id: 0, label: 'Order Placed', desc: 'Waiting for kitchen confirmation', icon: CheckCircle2 },
  { id: 1, label: 'Dum Cooking', desc: 'Chef is sealing your fresh handi', icon: ChefHat },
  { id: 2, label: 'Packed & Ready', desc: 'Quality checked & sealed with birista', icon: Package },
  { id: 3, label: 'Out for Delivery', desc: 'Rider Arjun is on the way', icon: Bike },
  { id: 4, label: 'Delivered', desc: 'Enjoy your Barista Biryani!', icon: Home },
];

export function LiveTrackingScreen({ order, stageIndex, onAdvanceStage, onBackToMenu }) {
  if (!order) return null;

  const isPickup = order.fulfillment === 'pickup';
  const currentStage = STAGES[stageIndex] || STAGES[0];
  const progressPct = (stageIndex / (STAGES.length - 1)) * 100;

  return (
    <div className="space-y-5">
      {/* Top Status Banner */}
      <div className="bg-[#211F1B] text-[#FFF4DE] border-2 border-[#211F1B] rounded-3xl p-5 shadow-[4px_4px_0px_#F15A24]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#D9A441]">
            Order #{order.id}
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-[#F15A24] text-white text-xs font-extrabold">
            {stageIndex === 4 ? 'Completed' : isPickup ? 'Ready in ~20 mins' : 'ETA 24 mins'}
          </span>
        </div>

        <h2 className="font-display text-2xl font-extrabold mt-2">{currentStage.label}</h2>
        <p className="text-sm text-[#FFF4DE]/75 mt-0.5">{currentStage.desc}</p>

        {/* Simulated Live Map */}
        {!isPickup && (
          <div className="mt-4 relative h-36 rounded-2xl bg-[#312D26] border border-white/10 overflow-hidden p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#FFF4DE]/70">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#D9A441]" /> Cloud Kitchen
              </span>
              <span className="inline-flex items-center gap-1">
                <Home className="w-3.5 h-3.5 text-[#F15A24]" /> {order.locationName}
              </span>
            </div>

            {/* Route Line + Moving Rider */}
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
              Live GPS simulation • Updates every 5s in production
            </div>
          </div>
        )}
      </div>

      {/* Domino's-style Stepper */}
      <div className="bg-white border-2 border-[#211F1B] rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-base text-[#211F1B]">Order Progress</h3>
          {stageIndex < 4 && (
            <button
              onClick={onAdvanceStage}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFF4DE] border border-[#211F1B] text-xs font-extrabold text-[#F15A24] hover:bg-[#F15A24] hover:text-white transition cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" /> Simulate Next Stage
            </button>
          )}
        </div>

        <div className="space-y-3">
          {STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const done = idx <= stageIndex;
            const active = idx === stageIndex;
            return (
              <div key={stage.id} className="flex items-center gap-3.5">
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

      {/* Delivery Confirmation PIN + Rider Card */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-white border-2 border-[#211F1B] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase text-[#8D351F] flex items-center gap-1">
              <KeyRound className="w-3.5 h-3.5" /> Delivery PIN
            </div>
            <div className="font-display font-extrabold text-2xl tracking-widest text-[#211F1B] mt-0.5">
              {order.deliveryPin}
            </div>
          </div>
          <span className="text-[11px] text-[#211F1B]/65 max-w-[120px] text-right">
            Share with rider to confirm handoff
          </span>
        </div>

        <div className="bg-white border-2 border-[#211F1B] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase text-[#8D351F]">Delivery Partner</div>
            <div className="font-bold text-sm text-[#211F1B] mt-0.5">Arjun K. • 4.9★</div>
            <div className="text-xs text-[#211F1B]/60">KA-01-EV-4821</div>
          </div>
          <a
            href="tel:+919876543210"
            className="p-2.5 rounded-xl bg-[#FFF4DE] border border-[#211F1B] text-[#F15A24] hover:bg-[#F15A24] hover:text-white transition"
            title="Call Rider"
          >
            <PhoneCall className="w-4 h-4" />
          </a>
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
