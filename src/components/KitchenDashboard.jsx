import React, { useEffect, useState } from 'react';
import { ChefHat, CheckCircle2, Flame, Package, Bike, XCircle, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { kitchenUpdateOrder } from '../api/client';
import { useAuth } from '../context/AuthContext';

const NEXT_ACTION = {
  placed: { next: 'accepted', label: 'Accept Order', icon: CheckCircle2 },
  accepted: { next: 'preparing', label: 'Start Cooking', icon: Flame },
  preparing: { next: 'ready', label: 'Mark Ready', icon: Package },
  ready: { next: 'out_for_delivery', label: 'Out for Delivery', icon: Bike },
  out_for_delivery: { next: 'delivered', label: 'Mark Delivered', icon: CheckCircle2 },
};

export function KitchenDashboard() {
  const { role } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = async () => {
    setLoading(true);
    const { data, error: err } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .in('status', ['placed', 'accepted', 'preparing', 'ready', 'out_for_delivery'])
      .order('created_at', { ascending: false });
    if (err) setError(err.message);
    else setOrders(data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadOrders();
    const channel = supabase
      .channel('kitchen-orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
        loadOrders();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  if (!['kitchen', 'admin'].includes(role)) {
    return (
      <div className="bg-white border-2 border-[#211F1B] rounded-3xl p-8 text-center shadow-[4px_4px_0px_#211F1B]">
        <ChefHat className="w-10 h-10 text-[#F15A24] mx-auto mb-3" />
        <h2 className="font-display font-bold text-xl">Kitchen Access Required</h2>
        <p className="text-sm text-[#211F1B]/65 mt-1">
          Sign in with a kitchen or admin account to view live orders.
        </p>
      </div>
    );
  }

  const handleAdvance = async (orderId, nextStatus) => {
    try {
      await kitchenUpdateOrder({ orderId, nextStatus });
      loadOrders();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ChefHat className="w-6 h-6 text-[#F15A24]" />
          <h1 className="font-display font-extrabold text-xl">Kitchen Display (KDS)</h1>
        </div>
        <button
          onClick={loadOrders}
          className="px-3 py-1.5 rounded-xl bg-white border-2 border-[#211F1B] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {error && <p className="text-xs font-bold text-red-600">{error}</p>}

      {loading ? (
        <div className="bg-white border-2 border-[#211F1B] rounded-2xl p-6 text-center text-sm">
          Loading active orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white border-2 border-[#211F1B] rounded-2xl p-8 text-center text-sm text-[#211F1B]/65">
          No active orders right now. New orders will appear here automatically.
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const action = NEXT_ACTION[order.status];
            const ActionIcon = action?.icon;
            return (
              <div
                key={order.id}
                className="bg-white border-2 border-[#211F1B] rounded-2xl p-4 shadow-[3px_3px_0px_#211F1B] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-display font-extrabold text-base">#{order.order_code}</span>
                    <span className="ml-2 text-xs font-bold px-2 py-0.5 rounded bg-[#FFF4DE] border border-[#211F1B]/20 uppercase">
                      {order.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <span className="font-extrabold text-sm text-[#F15A24]">
                    ₹{Math.round(order.grand_total_paise / 100)} • {order.payment_method.toUpperCase()}
                  </span>
                </div>

                <div className="text-xs space-y-1 text-[#211F1B]/80">
                  {(order.order_items || []).map((item) => (
                    <div key={item.id} className="font-semibold">
                      {item.qty}× {item.item_name} ({item.variant_label})
                      {item.spice_label ? ` • ${item.spice_label}` : ''}
                    </div>
                  ))}
                  {order.instructions && (
                    <div className="text-[#8D351F] font-bold">Note: {order.instructions}</div>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  {action && (
                    <button
                      onClick={() => handleAdvance(order.id, action.next)}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-[#F15A24] text-white font-extrabold text-xs border-2 border-[#211F1B] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ActionIcon className="w-4 h-4" /> {action.label}
                    </button>
                  )}
                  <button
                    onClick={() => handleAdvance(order.id, 'cancelled')}
                    className="py-2.5 px-3 rounded-xl bg-red-50 text-red-700 font-bold text-xs border-2 border-red-300 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" /> Cancel
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
