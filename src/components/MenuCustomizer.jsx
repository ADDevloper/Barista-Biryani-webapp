import React, { useState } from 'react';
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
import { BIRYANI_PRODUCT } from '../data/menuData';

export function MenuCustomizer({
  cart,
  onQuickAdd,
  onUpdateSizeQty,
  onAddCustomized,
  selectedLocation,
  onOpenLocation,
}) {
  const [customizingSize, setCustomizingSize] = useState(null);
  const [selectedSpice, setSelectedSpice] = useState(BIRYANI_PRODUCT.spiceLevels[1]);
  const [selectedAddons, setSelectedAddons] = useState([]);

  const openCustomizer = (size) => {
    setCustomizingSize(size);
    setSelectedSpice(BIRYANI_PRODUCT.spiceLevels[1]);
    setSelectedAddons([]);
  };

  const toggleAddon = (addon) => {
    setSelectedAddons((prev) =>
      prev.some((a) => a.id === addon.id)
        ? prev.filter((a) => a.id !== addon.id)
        : [...prev, addon]
    );
  };

  const getSizeQty = (sizeId) =>
    cart
      .filter((item) => item.sizeId === sizeId)
      .reduce((sum, item) => sum + item.qty, 0);

  const handleSaveCustomized = () => {
    if (!customizingSize) return;
    const addonsTotal = selectedAddons.reduce((sum, a) => sum + a.price, 0);
    const unitPrice = customizingSize.price + addonsTotal;
    onAddCustomized({
      cartItemId: `${customizingSize.id}-${selectedSpice.id}-${selectedAddons
        .map((a) => a.id)
        .sort()
        .join(',')}`,
      name: BIRYANI_PRODUCT.name,
      sizeId: customizingSize.id,
      sizeLabel: customizingSize.label,
      spice: selectedSpice.label,
      addons: selectedAddons,
      unitPrice,
      qty: 1,
    });
    setCustomizingSize(null);
  };

  const customizerAddonsTotal = selectedAddons.reduce((sum, a) => sum + a.price, 0);
  const customizerUnitPrice = customizingSize ? customizingSize.price + customizerAddonsTotal : 0;

  return (
    <div className="space-y-4">
      {/* 5. Location Selector above Bestseller • Chef's Special */}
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

      {/* Hero Product Card */}
      <div className="bg-white border-2 border-[#211F1B] rounded-3xl overflow-hidden shadow-[4px_4px_0px_#211F1B]">
        <div className="relative bg-gradient-to-br from-[#211F1B] via-[#35261D] to-[#8D351F] p-5 text-[#FFF4DE]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D9A441] text-[#211F1B] text-xs font-extrabold uppercase tracking-wide">
              <Sparkles className="w-3.5 h-3.5" /> {BIRYANI_PRODUCT.tag}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-xs font-bold">
              <Star className="w-3.5 h-3.5 fill-[#D9A441] text-[#D9A441]" />
              {BIRYANI_PRODUCT.rating} ({BIRYANI_PRODUCT.ratingCount})
            </span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
            {BIRYANI_PRODUCT.name}
          </h1>
          <p className="text-sm text-[#FFF4DE]/80 mt-1.5 leading-relaxed">
            {BIRYANI_PRODUCT.subtitle}
          </p>

          <div className="flex items-center gap-4 mt-4 text-xs font-semibold text-[#D9A441]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4" /> Freshly packed in {BIRYANI_PRODUCT.prepTime}
            </span>
          </div>
        </div>

        {/* 1. Choose Portion Size in Stack Position */}
        <div className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[#211F1B]">
              Choose Portion Size
            </h3>
            <span className="text-[11px] font-semibold text-[#8D351F]">
              Tap card to customize
            </span>
          </div>

          <div className="flex flex-col gap-3">
            {BIRYANI_PRODUCT.sizes.map((size) => {
              const qty = getSizeQty(size.id);
              return (
                <div
                  key={size.id}
                  className="relative text-left p-4 rounded-2xl border-2 border-[#211F1B]/20 bg-[#FFF4DE]/55 hover:border-[#F15A24] transition flex flex-col justify-between min-h-[104px]"
                >
                  <button
                    type="button"
                    onClick={() => openCustomizer(size)}
                    className="w-full text-left flex items-start justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-base text-[#211F1B]">
                          {size.label}
                        </span>
                        {size.popular && (
                          <span className="px-2 py-0.5 rounded-full bg-[#F15A24] text-white text-[10px] font-extrabold uppercase">
                            Popular
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#211F1B]/65 mt-0.5">{size.sublabel}</div>
                      <div className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8D351F] mt-1.5">
                        <SlidersHorizontal className="w-3 h-3" /> Customize spice & add-ons
                      </div>
                    </div>

                    <div className="font-display font-extrabold text-lg text-[#211F1B]">
                      ₹{size.price}
                    </div>
                  </button>

                  {/* 2 & 6. Bottom-Right Add Button -> Individual - 1 + Stepper */}
                  <div className="flex justify-end mt-3">
                    {qty === 0 ? (
                      <button
                        onClick={() => onQuickAdd(size)}
                        className="px-6 py-1.5 rounded-xl bg-[#F15A24] text-white font-extrabold text-sm border-2 border-[#211F1B] shadow-[2px_2px_0px_#211F1B] hover:bg-[#d94d1b] active:translate-y-[1px] transition cursor-pointer"
                      >
                        Add
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-3 bg-[#211F1B] text-[#FFF4DE] border-2 border-[#211F1B] rounded-xl px-2.5 py-1 shadow-[2px_2px_0px_#F15A24]">
                        <button
                          onClick={() => onUpdateSizeQty(size.id, -1)}
                          className="p-0.5 hover:text-[#F15A24] transition cursor-pointer"
                          aria-label={`Decrease ${size.label} quantity`}
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="font-extrabold text-sm min-w-[16px] text-center">
                          {qty}
                        </span>
                        <button
                          onClick={() => onUpdateSizeQty(size.id, 1)}
                          className="p-0.5 hover:text-[#F15A24] transition cursor-pointer"
                          aria-label={`Increase ${size.label} quantity`}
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

      {/* 4. Portion Size Customizer Page / Modal (Spice Level + Add-ons & Accompaniments) */}
      {customizingSize && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#211F1B]/70 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full max-w-md bg-[#FFF4DE] border-2 border-[#211F1B] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-[#211F1B] text-[#FFF4DE] px-5 py-4 flex items-center justify-between shrink-0">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#D9A441]">
                  Customize Portion
                </div>
                <h2 className="font-display font-bold text-lg">
                  {customizingSize.label} • ₹{customizingSize.price}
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
              {/* Spice Level */}
              <div>
                <h3 className="font-display font-bold text-base text-[#211F1B] mb-2.5 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-[#F15A24]" /> Spice Level
                </h3>
                <div className="grid grid-cols-3 gap-2.5">
                  {BIRYANI_PRODUCT.spiceLevels.map((spice) => {
                    const active = selectedSpice.id === spice.id;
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
                        <div
                          className={`text-[10px] mt-0.5 ${
                            active ? 'text-[#FFF4DE]/75' : 'text-[#211F1B]/55'
                          }`}
                        >
                          {spice.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Add-ons & Accompaniments */}
              <div>
                <h3 className="font-display font-bold text-base text-[#211F1B] mb-2.5">
                  Add-ons & Accompaniments
                </h3>
                <div className="space-y-2">
                  {BIRYANI_PRODUCT.addons.map((addon) => {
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
                              addon.veg ? 'border-green-600' : 'border-red-600'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                addon.veg ? 'bg-green-600' : 'bg-red-600'
                              }`}
                            />
                          </span>
                          <span className="font-semibold text-sm text-[#211F1B]">{addon.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-[#8D351F]">+₹{addon.price}</span>
                          <div
                            className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                              checked
                                ? 'bg-[#F15A24] border-[#F15A24] text-white'
                                : 'border-[#211F1B]/30'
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
                <span>Add Item</span>
                <span>₹{customizerUnitPrice}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
