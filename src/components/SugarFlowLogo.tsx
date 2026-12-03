import React from 'react';

interface SugarFlowLogoProps {
  variant?: 'default' | 'inverted';
  compact?: boolean;
  showVersion?: boolean;
}

export function SugarFlowLogo({
  variant = 'default',
  compact = false,
  showVersion = false,
}: SugarFlowLogoProps) {
  const titleColor = variant === 'inverted' ? 'text-white' : 'text-[#0F172A]';
  const accentColor = variant === 'inverted' ? 'text-[#DCFCE7]' : 'text-[#15803D]';
  const subColor = variant === 'inverted' ? 'text-emerald-100/80' : 'text-[#64748B]';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#15803D] text-white shadow-xs ring-1 ring-[#14532D]/20">
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Sugarcane stalk nodes */}
          <path
            d="M8.5 20V5.5M14.5 20V3.5"
            stroke="#FFFFFF"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M6.8 15.5H10.2M6.8 10.5H10.2M12.8 14H16.2M12.8 8.5H16.2"
            stroke="#DCFCE7"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Sugarcane leaves */}
          <path
            d="M8.5 7.5C6 6.8 4.4 5 4 3C6.2 3.2 7.9 4.5 8.5 7.5Z"
            fill="#DCFCE7"
          />
          <path
            d="M14.5 6.5C17 5.8 18.8 4.1 19.5 2C17.2 2.2 15.4 3.6 14.5 6.5Z"
            fill="#DCFCE7"
          />
          {/* Weighbridge base bar */}
          <path
            d="M4 20.5H20"
            stroke="#DCFCE7"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {!compact && (
        <div className="flex flex-col leading-tight">
          <div className="flex items-center gap-2">
            <span className={`text-lg font-bold tracking-tight ${titleColor}`}>
              SugarFlow <span className={accentColor}>ERP</span>
            </span>
            {showVersion && (
              <span className="rounded-md bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-semibold text-[#14532D] border border-[#15803D]/20">
                V1.0
              </span>
            )}
          </div>
          <span className={`text-[11px] font-medium tracking-wide ${subColor}`}>
            Sugarcane Procurement System
          </span>
        </div>
      )}
    </div>
  );
}
