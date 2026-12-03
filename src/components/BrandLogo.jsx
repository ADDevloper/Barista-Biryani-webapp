import React from 'react';

export function BrandLogo({ variant = 'light', compact = false }) {
  const textColor = variant === 'dark' ? 'text-[#FFF4DE]' : 'text-[#211F1B]';
  const subColor = variant === 'dark' ? 'text-[#FFF4DE]/75' : 'text-[#8D351F]';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* Stylized Onion/Handi Emblem */}
      <div className="w-10 h-10 rounded-xl bg-[#FFF4DE] border-2 border-[#211F1B] flex items-center justify-center shadow-sm shrink-0">
        <svg viewBox="0 0 40 40" className="w-7 h-7" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M20 6C20 6 18 9 16.5 9.5C12 11 8 16.5 8 23C8 29.5 13.5 34 20 34C26.5 34 32 29.5 32 23C32 16.5 28 11 23.5 9.5C22 9 20 6 20 6Z"
            fill="#D9A441"
            stroke="#211F1B"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M20 9.5C17 13.5 15.5 18.5 15.5 23.5C15.5 28.5 17.5 32 20 33.5"
            stroke="#211F1B"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M20 9.5C23 13.5 24.5 18.5 24.5 23.5C24.5 28.5 22.5 32 20 33.5"
            stroke="#211F1B"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M17 6.5L20 4L23 6.5"
            stroke="#F15A24"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="leading-none">
        <div className={`font-display font-extrabold tracking-tight ${compact ? 'text-lg' : 'text-xl'} ${textColor}`}>
          Barista <span className="text-[#F15A24]">Biryani</span>
        </div>
        {!compact && (
          <div className={`text-[10px] font-bold tracking-[0.14em] uppercase mt-0.5 ${subColor}`}>
            Good Food. Better Together.
          </div>
        )}
      </div>
    </div>
  );
}
