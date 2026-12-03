import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'default' | 'success' | 'warning' | 'error';
  isLoading?: boolean;
}

const toneStyles: Record<NonNullable<StatCardProps['tone']>, string> = {
  default: 'bg-[#DCFCE7] text-[#15803D]',
  success: 'bg-[#DCFCE7] text-[#16A34A]',
  warning: 'bg-amber-50 text-[#F59E0B]',
  error: 'bg-red-50 text-[#DC2626]',
};

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'default',
  isLoading = false,
}: StatCardProps) {
  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs animate-pulse">
        <div className="flex items-start justify-between">
          <div className="space-y-2.5 w-2/3">
            <div className="h-3.5 w-28 rounded bg-slate-200" />
            <div className="h-7 w-24 rounded bg-slate-200" />
            <div className="h-3 w-32 rounded bg-slate-100" />
          </div>
          <div className="h-10 w-10 rounded-lg bg-slate-100" />
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs transition-colors hover:border-[#15803D]/35">
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] leading-snug">
            {title}
          </p>
          <p className="mt-1.5 text-xl font-bold text-[#0F172A] tabular-nums tracking-tight break-words sm:text-2xl">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-[#64748B] leading-snug">{subtitle}</p>
          )}
        </div>
        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${toneStyles[tone]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
    </div>
  );
}
