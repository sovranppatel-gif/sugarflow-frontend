import React from 'react';

export function SugarcaneHeroVisual() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#15803D]/20 bg-[#14532D] shadow-sm">
      <svg
        viewBox="0 0 640 420"
        className="h-full w-full block"
        role="img"
        aria-label="Sugar factory weighbridge and sugarcane field illustration"
      >
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14532D" />
            <stop offset="100%" stopColor="#15803D" />
          </linearGradient>
          <linearGradient id="fieldGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#166534" />
            <stop offset="100%" stopColor="#14532D" />
          </linearGradient>
        </defs>

        {/* Subtle green backdrop */}
        <rect width="640" height="420" fill="url(#skyGrad)" />

        {/* Soft geometric grid lines for industrial ERP precision */}
        <g stroke="#DCFCE7" strokeOpacity="0.08" strokeWidth="1">
          <line x1="0" y1="80" x2="640" y2="80" />
          <line x1="0" y1="160" x2="640" y2="160" />
          <line x1="0" y1="240" x2="640" y2="240" />
          <line x1="160" y1="0" x2="160" y2="420" />
          <line x1="320" y1="0" x2="320" y2="420" />
          <line x1="480" y1="0" x2="480" y2="420" />
        </g>

        {/* Distant rolling sugarcane hills */}
        <path
          d="M0 285 Q 180 235 370 275 T 640 255 L 640 420 L 0 420 Z"
          fill="#166534"
          opacity="0.7"
        />

        {/* Sugar Mill Factory Silhouette */}
        <g transform="translate(340, 115)">
          {/* Chimneys */}
          <rect x="40" y="15" width="20" height="125" rx="2" fill="#DCFCE7" fillOpacity="0.18" />
          <rect x="75" y="30" width="18" height="110" rx="2" fill="#DCFCE7" fillOpacity="0.16" />
          <ellipse cx="50" cy="6" rx="14" ry="5" fill="#DCFCE7" fillOpacity="0.14" />
          <ellipse cx="84" cy="20" rx="11" ry="4" fill="#DCFCE7" fillOpacity="0.12" />

          {/* Main Mill Plant */}
          <polygon
            points="10,140 10,85 55,65 100,85 100,70 150,50 200,70 200,140"
            fill="#0F172A"
            fillOpacity="0.32"
            stroke="#DCFCE7"
            strokeOpacity="0.3"
            strokeWidth="1.5"
          />
          {/* Mill Windows */}
          <rect x="26" y="102" width="18" height="14" rx="2" fill="#DCFCE7" fillOpacity="0.45" />
          <rect x="54" y="102" width="18" height="14" rx="2" fill="#DCFCE7" fillOpacity="0.45" />
          <rect x="118" y="92" width="22" height="16" rx="2" fill="#DCFCE7" fillOpacity="0.45" />
          <rect x="152" y="92" width="22" height="16" rx="2" fill="#DCFCE7" fillOpacity="0.45" />
          <rect x="130" y="118" width="38" height="22" rx="2" fill="#DCFCE7" fillOpacity="0.25" />
        </g>

        {/* Foreground Sugarcane Field Stalks (Left) */}
        <g stroke="#DCFCE7" strokeLinecap="round">
          {[42, 72, 102, 132, 162].map((x, idx) => (
            <g key={x} opacity={0.85 - idx * 0.08}>
              <line x1={x} y1="365" x2={x + 6} y2={165 + idx * 14} strokeWidth="5" stroke="#86EFAC" />
              <line x1={x - 4} y1="320" x2={x + 8} y2="320" strokeWidth="2" />
              <line x1={x - 3} y1="275" x2={x + 9} y2="275" strokeWidth="2" />
              <line x1={x - 2} y1="230" x2={x + 10} y2="230" strokeWidth="2" />
              <path
                d={`M${x + 5} ${185 + idx * 14} Q ${x - 22} ${160 + idx * 14} ${x - 34} ${145 + idx * 14}`}
                strokeWidth="3"
                fill="none"
                stroke="#DCFCE7"
              />
              <path
                d={`M${x + 6} ${195 + idx * 14} Q ${x + 32} ${168 + idx * 14} ${x + 44} ${155 + idx * 14}`}
                strokeWidth="3"
                fill="none"
                stroke="#DCFCE7"
              />
            </g>
          ))}
        </g>

        {/* Foreground Weighbridge Deck & Tractor Trolley Graphic */}
        <rect x="0" y="340" width="640" height="80" fill="url(#fieldGrad)" />
        <line x1="0" y1="340" x2="640" y2="340" stroke="#DCFCE7" strokeOpacity="0.35" strokeWidth="2" />

        {/* Weighbridge Platform */}
        <rect x="230" y="330" width="330" height="14" rx="3" fill="#FFFFFF" fillOpacity="0.92" />
        <rect x="255" y="344" width="280" height="6" rx="2" fill="#16A34A" />

        {/* Trolley loaded with sugarcane */}
        <g transform="translate(260, 258)">
          {/* Cane Bundle */}
          <path
            d="M15 36 Q 55 8 115 14 Q 165 10 190 36 Z"
            fill="#86EFAC"
            fillOpacity="0.88"
          />
          {/* Trolley body */}
          <rect x="10" y="34" width="185" height="30" rx="4" fill="#FFFFFF" />
          <rect x="18" y="40" width="169" height="6" rx="2" fill="#15803D" fillOpacity="0.25" />
          {/* Trolley Wheels */}
          <circle cx="50" cy="68" r="12" fill="#0F172A" stroke="#FFFFFF" strokeWidth="3" />
          <circle cx="155" cy="68" r="12" fill="#0F172A" stroke="#FFFFFF" strokeWidth="3" />
          {/* Tractor Cab */}
          <rect x="205" y="26" width="54" height="38" rx="5" fill="#DCFCE7" />
          <rect x="215" y="33" width="26" height="16" rx="2" fill="#14532D" />
          <circle cx="225" cy="68" r="14" fill="#0F172A" stroke="#FFFFFF" strokeWidth="3" />
          <circle cx="262" cy="70" r="9" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2.5" />
          <rect x="258" y="42" width="18" height="22" rx="3" fill="#FFFFFF" />
        </g>

        {/* Live Telemetry Overlay Card inside Illustration */}
        <g transform="translate(36, 32)">
          <rect
            width="238"
            height="92"
            rx="10"
            fill="#FFFFFF"
            fillOpacity="0.96"
          />
          <text x="16" y="26" fill="#64748B" fontSize="11" fontWeight="600" fontFamily="sans-serif">
            WEIGHBRIDGE WORKFLOW
          </text>
          <text x="16" y="50" fill="#0F172A" fontSize="16" fontWeight="700" fontFamily="sans-serif">
            Loaded → Empty → Net (Qtl)
          </text>
          <rect x="16" y="62" width="96" height="18" rx="4" fill="#DCFCE7" />
          <text x="24" y="75" fill="#14532D" fontSize="10" fontWeight="700" fontFamily="sans-serif">
            3 SHIFTS · IST
          </text>
          <text x="122" y="75" fill="#15803D" fontSize="11" fontWeight="600" fontFamily="sans-serif">
            Manual Entry ERP
          </text>
        </g>
      </svg>
    </div>
  );
}
