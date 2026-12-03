'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  History,
  IndianRupee,
  Loader2,
  PlusCircle,
  Scale,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient, extractApiError } from '@/lib/api';
import { RateConfigItem } from '@/types';
import { formatINR, formatISTDateTime, formatNumber } from '@/lib/format';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DashboardSkeleton, EmptyState, ErrorState } from '@/components/ui/States';

interface SeasonOption {
  _id: string;
  seasonCode: string;
  seasonName: string;
  status: string;
}

export default function MasterAdminRatesPage() {
  const [activeSeason, setActiveSeason] = useState<SeasonOption | null>(null);
  const [activeRate, setActiveRate] = useState<RateConfigItem | null>(null);
  const [rates, setRates] = useState<RateConfigItem[]>([]);
  const [seasons, setSeasons] = useState<SeasonOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Create form
  const [seasonId, setSeasonId] = useState('');
  const [ratePerQuintal, setRatePerQuintal] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchRates = useCallback(async () => {
    try {
      const res = await apiClient.get<{
        data: {
          activeSeason: SeasonOption | null;
          activeRate: RateConfigItem | null;
          rates: RateConfigItem[];
          seasons: SeasonOption[];
        };
      }>('/rates');
      const d = res.data.data;
      setActiveSeason(d.activeSeason);
      setActiveRate(d.activeRate);
      setRates(d.rates || []);
      setSeasons(d.seasons || []);
      if (d.activeSeason && !seasonId) {
        setSeasonId(d.activeSeason._id);
      }
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Failed to load sugarcane rate settings.').message);
    } finally {
      setIsLoading(false);
    }
  }, [seasonId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchRates();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchRates]);

  const handleSubmitRate = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericRate = Number(ratePerQuintal);
    if (!Number.isFinite(numericRate) || numericRate <= 0 || numericRate > 5000) {
      toast.error('Enter a valid sugarcane rate between ₹1 and ₹5,000 per Quintal.');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post('/rates', {
        seasonId: seasonId || undefined,
        ratePerQuintal: numericRate,
        effectiveFrom: effectiveFrom ? new Date(effectiveFrom).toISOString() : undefined,
        remarks: remarks.trim() || 'Updated crushing season cane rate',
      });
      toast.success(`New sugarcane rate ₹${formatNumber(numericRate, 2)}/Qtl saved.`);
      setRatePerQuintal('');
      setEffectiveFrom('');
      setRemarks('');
      await fetchRates();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to create sugarcane rate configuration.').message);
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) return <DashboardSkeleton />;
  if (errorMsg) {
    return <ErrorState message={errorMsg} onRetry={() => void fetchRates()} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
            Sugarcane Rate Settings (FRP &amp; Mill Rate)
          </h1>
          <p className="text-sm text-slate-600">
            Configure season sugarcane procurement rate per quintal. Older receipts retain their original locked rate snapshot.
          </p>
        </div>
        <Link
          href="/master-admin/weight-entry"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2 text-xs font-bold text-white hover:bg-[#14532D]"
        >
          <Scale className="h-3.5 w-3.5" />
          Go to Weight Entry
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard
          title="Active Crushing Season"
          value={activeSeason?.seasonCode || 'None'}
          subtitle={activeSeason?.seasonName || 'No active season'}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          title="Current Active Cane Rate"
          value={activeRate ? `${formatINR(activeRate.ratePerQuintal)} / Qtl` : 'Not Set'}
          subtitle={
            activeRate
              ? `${activeRate.rateCode} · Effective ${formatISTDateTime(activeRate.effectiveFrom)}`
              : 'Configure a rate below'
          }
          icon={IndianRupee}
          tone="success"
        />
        <StatCard
          title="Configured Rate Versions"
          value={formatNumber(rates.length)}
          subtitle="Immutable audit trail preserved"
          icon={History}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* New Rate Config Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <PlusCircle className="h-4 w-4 text-[#15803D]" />
            <h2 className="text-base font-bold text-slate-900">Configure New Sugarcane Rate</h2>
          </div>

          <form onSubmit={(e) => void handleSubmitRate(e)} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Crushing Season
              </label>
              <select
                value={seasonId}
                onChange={(e) => setSeasonId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              >
                {seasons.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.seasonCode} — {s.seasonName} ({s.status})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Rate per Quintal (INR ₹) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min={1}
                max={5000}
                required
                value={ratePerQuintal}
                onChange={(e) => setRatePerQuintal(e.target.value)}
                placeholder="e.g. 355.00"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base font-bold focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Effective From Date &amp; Time (Optional — defaults to Now)
              </label>
              <input
                type="datetime-local"
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-[#15803D] focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Must be strictly later than previous rate effective timestamps to prevent overlap.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Revision Remarks / Authority Note
              </label>
              <textarea
                rows={2}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="e.g. Revised FRP + state bonus per board circular"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              Existing loaded or completed receipts preserve their locked snapshot rate. Only newly saved loaded weighments after the effective timestamp will apply this new rate.
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#14532D] disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Save &amp; Activate Sugarcane Rate
            </button>
          </form>
        </div>

        {/* Rate Config History Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs lg:col-span-7">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-slate-900">Historical Sugarcane Rate Log</h2>
            <p className="text-xs text-slate-500">
              Chronological record of rate revisions across seasons.
            </p>
          </div>

          {rates.length === 0 ? (
            <EmptyState title="No rate configurations found" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Rate Code</th>
                    <th className="px-4 py-3">Season</th>
                    <th className="px-4 py-3 text-right">Rate / Qtl</th>
                    <th className="px-4 py-3">Effective Period</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rates.map((r) => {
                    const seasonObj =
                      r.season && typeof r.season === 'object' ? r.season : null;
                    return (
                      <tr key={r._id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 align-top">
                          <p className="font-mono font-bold text-[#14532D]">{r.rateCode}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {r.remarks || '—'}
                          </p>
                        </td>
                        <td className="px-4 py-3 align-top">
                          <span className="font-semibold text-slate-800">
                            {seasonObj?.seasonCode || '—'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right align-top">
                          <span className="text-sm font-black text-slate-900">
                            {formatINR(r.ratePerQuintal)}
                          </span>
                        </td>
                        <td className="px-4 py-3 align-top text-[11px] text-slate-600">
                          <p>From: {formatISTDateTime(r.effectiveFrom)}</p>
                          <p className="text-slate-400">
                            To: {r.effectiveTo ? formatISTDateTime(r.effectiveTo) : 'Ongoing'}
                          </p>
                        </td>
                        <td className="px-4 py-3 align-top">
                          <StatusBadge status={r.isActive ? 'ACTIVE' : 'INACTIVE'} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
