import React from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Clock, Layers, LucideIcon } from 'lucide-react';

interface ModulePlaceholderProps {
  title: string;
  subtitle: string;
  phaseLabel?: string;
  icon: LucideIcon;
  backHref: string;
  backLabel?: string;
  plannedCapabilities: string[];
  architectureNotes?: string[];
}

export function ModulePlaceholder({
  title,
  subtitle,
  phaseLabel = 'Phase 02+ Upcoming Module Preview',
  icon: Icon,
  backHref,
  backLabel = 'Back to Dashboard',
  plannedCapabilities,
  architectureNotes = [],
}: ModulePlaceholderProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 border border-amber-200">
              <Clock className="h-3 w-3" />
              {phaseLabel}
            </div>
            <h1 className="mt-2 text-xl font-bold text-[#0F172A]">{title}</h1>
            <p className="mt-1 text-sm text-[#64748B]">{subtitle}</p>
          </div>
        </div>
        <Link
          href={backHref}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {backLabel}
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
            <Layers className="h-4 w-4 text-[#15803D]" />
            Planned Capabilities (Next Development Phase)
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            This module&apos;s backend models and role-based route boundaries are established in Phase 01. Full interactive workflows will be enabled in the upcoming phase.
          </p>
          <ul className="mt-4 space-y-2.5">
            {plannedCapabilities.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-[#0F172A]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-[#15803D]/20 bg-[#DCFCE7]/35 p-6">
          <h3 className="text-sm font-bold text-[#14532D]">
            ERP Business Rules &amp; Controls Prepared
          </h3>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#0F172A]">
            {(architectureNotes.length > 0
              ? architectureNotes
              : [
                  'All database records maintain UTC timestamps and render in Asia/Kolkata (IST) timezone.',
                  'Sensitive farmer banking details are masked in API responses and protected by RBAC.',
                  'Every financial and weighment mutation is designed for audit logging and soft cancellation.',
                ]
            ).map((note) => (
              <li key={note} className="rounded-lg border border-[#15803D]/15 bg-white px-3.5 py-2.5">
                {note}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
