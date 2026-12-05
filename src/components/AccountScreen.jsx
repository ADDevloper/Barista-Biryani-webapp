import React from 'react';
import { RotateCcw, MapPin, LogOut, Phone, ShoppingBag, User } from 'lucide-react';

export function AccountScreen({
  userPhone,
  fullName,
  pastOrders,
  selectedLocation,
  onReorder,
  onLogout,
  onOpenLogin,
}) {
  if (!userPhone) {
    return (
      <div className="bg-white border-2 border-[#211F1B] rounded-3xl p-8 text-center shadow-[4px_4px_0px_#211F1B]">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FFF4DE] border-2 border-[#211F1B] flex items-center justify-center mb-3">
          <Phone className="w-6 h-6 text-[#F15A24]" />
        </div>
        <h2 className="font-display font-bold text-xl text-[#211F1B]">Login to Your Account</h2>
        <p className="text-sm text-[#211F1B]/65 mt-1 max-w-xs mx-auto">
          View past biryani orders, 1-tap reorder, and saved delivery addresses.
        </p>
        <button
          onClick={onOpenLogin}
          className="mt-5 px-6 py-3 rounded-xl bg-[#F15A24] text-white font-extrabold border-2 border-[#211F1B] shadow-[3px_3px_0px_#211F1B] cursor-pointer"
        >
          Login with Mobile No.
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Profile Card */}
      <div className="bg-[#211F1B] text-[#FFF4DE] border-2 border-[#211F1B] rounded-3xl p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#F15A24] text-white flex items-center justify-center border-2 border-[#FFF4DE]/20 shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#D9A441]">
              Barista Biryani Member
            </div>
            <div className="font-display font-extrabold text-xl mt-0.5">
              {fullName || 'Guest'}
            </div>
            <div className="text-xs text-[#FFF4DE]/75 font-semibold">{userPhone}</div>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-[#FFF4DE] transition cursor-pointer"
          title="Logout"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </div>

      {/* Active Delivery Address */}
      <div className="bg-white border-2 border-[#211F1B] rounded-2xl p-4 flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-[#FFF4DE] border border-[#211F1B]/20 text-[#F15A24]">
          <MapPin className="w-5 h-5" />
        </div>
        <div>
          <div className="text-xs font-bold uppercase text-[#8D351F]">Active Delivery Address</div>
          <div className="font-bold text-sm text-[#211F1B]">
            {selectedLocation ? `${selectedLocation.name}, ${selectedLocation.city || 'Bengaluru'}` : 'No address selected'}
          </div>
        </div>
      </div>

      {/* Order History & 1-Tap Reorder */}
      <div className="space-y-3">
        <h3 className="font-display font-bold text-lg text-[#211F1B] flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-[#F15A24]" /> Past Orders
        </h3>
        {pastOrders.length === 0 ? (
          <div className="bg-white border-2 border-[#211F1B] rounded-2xl p-6 text-center text-sm text-[#211F1B]/65">
            No orders yet. Your past biryani orders will appear here.
          </div>
        ) : (
          pastOrders.map((order) => (
            <div
              key={order.id}
              className="bg-white border-2 border-[#211F1B] rounded-2xl p-4 flex items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm text-[#211F1B]">#{order.order_code}</span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-green-100 text-green-800 uppercase">
                    {order.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="text-xs text-[#211F1B]/65 mt-0.5">
                  {new Date(order.created_at).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </div>
                <div className="text-xs font-semibold text-[#8D351F] mt-1">
                  {(order.order_items || [])
                    .map((i) => `${i.qty}× ${i.variant_label || i.item_name}`)
                    .join(', ')}{' '}
                  • ₹{Math.round(order.grand_total_paise / 100)}
                </div>
              </div>
              <button
                onClick={() => onReorder(order)}
                className="px-3.5 py-2 rounded-xl bg-[#FFF4DE] border-2 border-[#211F1B] text-xs font-extrabold text-[#F15A24] hover:bg-[#F15A24] hover:text-white transition inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reorder
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
