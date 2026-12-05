import React, { useState, useEffect } from 'react';
import {
  Flame,
  Plus,
  Minus,
  Star,
  Clock,
  Sparkles,
  Check,
  MapPin,
  ChevronDown,
  X,
  SlidersHorizontal,
} from 'lucide-react';

export function MenuCustomizer({
  catalog,
  cart,
  onQuickAdd,
  onUpdateSizeQty,
  onAddCustomized,
  selectedLocation,
  onOpenLocation,
}) {
  const product = catalog?.menuItems?.[0] || null;
  const spiceLevels = catalog?.spiceLevels || [];
  const addons = catalog?.addons || [];

  const [customizingSize, setCustomizingSize] = useState(null);
  const [selectedSpice, setSelectedSpice] = useState(null);
  const [selectedAddons, setSelectedAddons] = useState([]);

  useEffect(() => {
    if (spiceLevels.length > 0 && !selectedSpice) {
      setSelectedSpice(spiceLevels.find((s) => s.is_default) || spiceLevels[0]);
    }
  }, [spiceLevels, selectedSpice]);

  if (!product) {
    return (
      <div className="bg-white border-2 border-[#211F1B] rounded-3xl p-8 text-center">
        Loading menu from Barista Biryani Kitchen...
      </div>
    );
  }

  const openCustomizer = (size) => {
    setCustomizingSize(size);
    setSelectedSpice(spiceLevels.find((s) => s.is_default) || spiceLevels[0] || null);
    setSelectedAddons([]);
  };

  const toggleAddon = (addon) => {
    setSelectedAddons((prev) =>
      prev.some((a) => a.id === addon.id)
        ? prev.filter((a) => a.id !== addon.id)
        : [...prev, addon]
    );
  };

  const getSizeQty = (variantId) =>
    cart
      .filter((item) => item.variantId === variantId)
      .reduce((sum, item) => sum + item.qty, 0);

  const handleSaveCustomized = () => {
    if (!customizingSize || !selectedSpice) return;
    const addonsTotalPaise = selectedAddons.reduce((sum, a) => sum + a.price_paise, 0);
    const unitPrice = Math.round((customizingSize.price_paise + addonsTotalPaise) / 100);
    onAddCustomized({
      cartItemId: `${customizingSize.id}-${selectedSpice.id}-${selectedAddons
        .map((a) => a.id)
        .sort()
        .join(',')}`,
      itemType: 'menu_item',
      menuItemId: product.id,
      variantId: customizingSize.id,
      name: product.name,
      sizeId: customizingSize.code,
      sizeLabel: customizingSize.label,
      spice: selectedSpice.label,
      addons: selectedAddons.map((a) => ({ id: a.id, name: a.name, price: Math.round(a.price_paise / 100) })),
      unitPrice,
      qty: 1,
    });
    setCustomizingSize(null);
  };

  const customizerAddonsTotal = selectedAddons.reduce(
    (sum, a) => sum + Math.round(a.price_paise / 100),
    0
  );
  const customizerUnitPrice = customizingSize
    ? Math.round(customizingSize.price_paise / 100) + customizerAddonsTotal
    : 0;

  return (
    <div className="space-y-4">
      <button
        onClick={onOpenLocation}
        className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border-2 transition cursor-pointer ${
          selectedLocation?.serviceable
            ? 'bg-white border-[#211F1B] text-[#211F1B] hover:border-[#F15A24]'
            : 'bg-red-50 border-red-500 text-red-700'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <MapPin className="w-4 h-4 text-[#F15A24] shrink-0" />
          <div className="text-left min-w-0">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#8D351F]">
              Delivering To
            </div>
            <div className="text-xs sm:text-sm font-bold truncate">
              {selectedLocation?.name || 'Select Delivery Location'}
            </div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#F15A24] shrink-0">
          Change <ChevronDown className="w-3.5 h-3.5" />
        </span>
      </button>

      <div className="bg-white border-2 border-[#211F1B] rounded-3xl overflow-hidden shadow-[4px_4px_0px_#211F1B]">
        <div className="relative bg-gradient-to-br from-[#211F1B] via-[#35261D] to-[#8D351F] p-5 text-[#FFF4DE]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D9A441] text-[#211F1B] text-xs font-extrabold uppercase tracking-wide">
              <Sparkles className="w-3.5 h-3.5" /> {product.tag}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-xs font-bold">
              <Star className="w-3.5 h-3.5 fill-[#D9A441] text-[#D9A441]" />
              {product.rating} ({product.rating_count_label})
            </span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
            {product.name}
          </h1>
          <p className="text-sm text-[#FFF4DE]/80 mt-1.5 leading-relaxed">{product.subtitle}</p>

          <div className="flex items-center gap-4 mt-4 text-xs font-semibold text-[#D9A441]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4" /> Freshly packed in {product.prep_time_label}
            </span>
          </div>
        </div>

        <div className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[#211F1B]">Choose Portion Size</h3>
            <span className="text-[11px] font-semibold text-[#8D351F]">Tap card to customize</span>
          </div>

          <div className="flex flex-col gap-3">
            {(product.variants || []).map((size) => {
              const qty = getSizeQty(size.id);
              const priceRupees = Math.round(size.price_paise / 100);
              const soldOut = !product.is_available || !size.is_available;
              return (
                <div
                  key={size.id}
                  className="relative text-left p-4 rounded-2xl border-2 border-[#211F1B]/20 bg-[#FFF4DE]/55 hover:border-[#F15A24] transition flex flex-col justify-between min-h-[104px]"
                >
                  <button
                    type="button"
                    disabled={soldOut}
                    onClick={() => openCustomizer(size)}
                    className="w-full text-left flex items-start justify-between gap-3 cursor-pointer disabled:opacity-50"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-base text-[#211F1B]">{size.label}</span>
                        {size.is_popular && (
                          <span className="px-2 py-0.5 rounded-full bg-[#F15A24] text-white text-[10px] font-extrabold uppercase">
                            Popular
                          </span>
                        )}
                        {soldOut && (
                          <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold uppercase">
                            Sold Out
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#211F1B]/65 mt-0.5">{size.sublabel}</div>
                      <div className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8D351F] mt-1.5">
                        <SlidersHorizontal className="w-3 h-3" /> Customize spice & add-ons
                      </div>
                    </div>

                    <div className="font-display font-extrabold text-lg text-[#211F1B]">₹{priceRupees}</div>
                  </button>

                  <div className="flex justify-end mt-3">
                    {soldOut ? null : qty === 0 ? (
                      <button
                        onClick={() => onQuickAdd(product, size)}
                        className="px-6 py-1.5 rounded-xl bg-[#F15A24] text-white font-extrabold text-sm border-2 border-[#211F1B] shadow-[2px_2px_0px_#211F1B] hover:bg-[#d94d1b] active:translate-y-[1px] transition cursor-pointer"
                      >
                        Add
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-3 bg-[#211F1B] text-[#FFF4DE] border-2 border-[#211F1B] rounded-xl px-2.5 py-1 shadow-[2px_2px_0px_#F15A24]">
                        <button
                          onClick={() => onUpdateSizeQty(size.id, -1)}
                          className="p-0.5 hover:text-[#F15A24] transition cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="font-extrabold text-sm min-w-[16px] text-center">{qty}</span>
                        <button
                          onClick={() => onUpdateSizeQty(size.id, 1)}
                          className="p-0.5 hover:text-[#F15A24] transition cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {customizingSize && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#211F1B]/70 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full max-w-md bg-[#FFF4DE] border-2 border-[#211F1B] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-[#211F1B] text-[#FFF4DE] px-5 py-4 flex items-center justify-between shrink-0">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#D9A441]">
                  Customize Portion
                </div>
                <h2 className="font-display font-bold text-lg">
                  {customizingSize.label} • ₹{Math.round(customizingSize.price_paise / 100)}
                </h2>
              </div>
              <button
                onClick={() => setCustomizingSize(null)}
                className="p-1.5 rounded-full hover:bg-white/10 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5 overflow-y-auto">
              <div>
                <h3 className="font-display font-bold text-base text-[#211F1B] mb-2.5 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-[#F15A24]" /> Spice Level
                </h3>
                <div className="grid grid-cols-3 gap-2.5">
                  {spiceLevels.map((spice) => {
                    const active = selectedSpice?.id === spice.id;
                    return (
                      <button
                        key={spice.id}
                        onClick={() => setSelectedSpice(spice)}
                        className={`p-2.5 rounded-xl border-2 text-center transition cursor-pointer ${
                          active
                            ? 'bg-[#211F1B] text-[#FFF4DE] border-[#211F1B]'
                            : 'bg-white text-[#211F1B] border-[#211F1B]/15 hover:border-[#211F1B]/40'
                        }`}
                      >
                        <div className="font-bold text-xs sm:text-sm">{spice.label}</div>
                        <div className={`text-[10px] mt-0.5 ${active ? 'text-[#FFF4DE]/75' : 'text-[#211F1B]/55'}`}>
                          {spice.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-display font-bold text-base text-[#211F1B] mb-2.5">
                  Add-ons & Accompaniments
                </h3>
                <div className="space-y-2">
                  {addons
                    .filter((a) => a.is_available)
                    .map((addon) => {
                      const checked = selectedAddons.some((a) => a.id === addon.id);
                      return (
                        <button
                          key={addon.id}
                          onClick={() => toggleAddon(addon)}
                          className={`w-full flex items-center justify-between p-3 rounded-xl border-2 transition cursor-pointer ${
                            checked
                              ? 'bg-white border-[#F15A24]'
                              : 'bg-white/80 border-[#211F1B]/15 hover:border-[#211F1B]/35'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`w-3.5 h-3.5 rounded-xs border flex items-center justify-center ${
                                addon.is_veg ? 'border-green-600' : 'border-red-600'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  addon.is_veg ? 'bg-green-600' : 'bg-red-600'
                                }`}
                              />
                            </span>
                            <span className="font-semibold text-sm text-[#211F1B]">{addon.name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-[#8D351F]">
                              +₹{Math.round(addon.price_paise / 100)}
                            </span>
                            <div
                              className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                                checked
                                  ? 'bg-[#F15A24] border-[#F15A24] text-white'
                                  : 'border-[#211F1B]/30 bg-white'
                              }`}
                            >
                              {checked && <Check className="w-3.5 h-3.5" />}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>

            <div className="p-4 bg-white border-t-2 border-[#211F1B] shrink-0">
              <button
                onClick={handleSaveCustomized}
                className="w-full py-3.5 px-5 rounded-xl bg-[#F15A24] text-white font-extrabold text-sm sm:text-base border-2 border-[#211F1B] shadow-[3px_3px_0px_#211F1B] flex items-center justify-between cursor-pointer"
              >
                <span>Add Customized Handi</span>
                <span>₹{customizerUnitPrice}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
