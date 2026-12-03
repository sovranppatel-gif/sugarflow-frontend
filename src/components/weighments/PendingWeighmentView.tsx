'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Hourglass,
  Loader2,
  Printer,
  RefreshCw,
  Scale,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient, extractApiError } from '@/lib/api';
import {
  FarmerRecord,
  TrolleyEntryItem,
  WeighmentStatsData,
} from '@/types';
import {
  formatINR,
  formatISTDateTime,
  formatNumber,
  formatShiftLabel,
} from '@/lib/format';
import { calculateWeighmentPreview } from '@/lib/weighmentCalc';
import { StatCard } from '@/components/ui/StatCard';
import { DashboardSkeleton, EmptyState, ErrorState } from '@/components/ui/States';
import {
  CompletedReceiptModal,
  LoadedSlipModal,
} from '@/components/weighments/ReceiptAndSlipModals';

export function PendingWeighmentView({
  portalMode,
}: {
  portalMode: 'ADMIN' | 'EMPLOYEE';
}) {
  const basePath = portalMode === 'ADMIN' ? '/master-admin' : '/employee';

  const [statsData, setStatsData] = useState<WeighmentStatsData | null>(null);
  const [entries, setEntries] = useState<TrolleyEntryItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [search, setSearch] = useState('');
  const [shiftScope, setShiftScope] = useState('ALL');
  const [durationFilter, setDurationFilter] = useState('ALL');
  const [sortOrder, setSortOrder] = useState<'OLDEST_FIRST' | 'NEWEST_FIRST'>('OLDEST_FIRST');

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Quick inline completion modal state
  const [completingEntry, setCompletingEntry] = useState<TrolleyEntryItem | null>(null);
  const [emptyWeightInput, setEmptyWeightInput] = useState('');
  const [completionRemarks, setCompletionRemarks] = useState('');
  const [allowInactiveOverride, setAllowInactiveOverride] = useState(false);
  const [submittingCompletion, setSubmittingCompletion] = useState(false);

  // Slip & Receipt modals
  const [slipModalId, setSlipModalId] = useState<string | null>(null);
  const [receiptModalId, setReceiptModalId] = useState<string | null>(null);

  const fetchQueue = useCallback(
    async (silent = false) => {
      if (!silent) setIsRefreshing(true);
      try {
        const [statsRes, queueRes] = await Promise.all([
          apiClient.get<{ data: WeighmentStatsData }>('/weighments/stats'),
          apiClient.get<{
            data: {
              entries: TrolleyEntryItem[];
              pagination: { total: number; page: number; totalPages: number };
            };
          }>('/weighments/pending', {
            params: {
              search: search.trim(),
              shiftScope,
              durationFilter,
              sortOrder,
              page,
              limit: 15,
            },
          }),
        ]);
        setStatsData(statsRes.data.data);
        setEntries(queueRes.data.data.entries || []);
        setTotalPages(queueRes.data.data.pagination?.totalPages || 1);
        setTotalCount(queueRes.data.data.pagination?.total || 0);
        setErrorMsg(null);
      } catch (err) {
        if (!silent) {
          setErrorMsg(extractApiError(err, 'Failed to load pending weighment queue.').message);
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [search, shiftScope, durationFilter, sortOrder, page]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchQueue(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchQueue]);

  // Periodic refresh every 30s while tab is visible
  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        void fetchQueue(true);
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [fetchQueue]);

  const handleOpenCompleteModal = (entry: TrolleyEntryItem) => {
    setCompletingEntry(entry);
    setEmptyWeightInput('');
    setCompletionRemarks('');
    setAllowInactiveOverride(false);
  };

  const pendingFarmerObj =
    completingEntry?.farmer && typeof completingEntry.farmer === 'object'
      ? (completingEntry.farmer as FarmerRecord)
      : null;
  const isInactiveFarmer = pendingFarmerObj?.status === 'INACTIVE';

  const limits = statsData?.weightLimits || {
    minEmptyWeightKg: 300,
    maxEmptyWeightKg: 50000,
    unusualNetLowKg: 500,
    unusualNetHighKg: 30000,
  };

  const parsedEmptyKg = Number(emptyWeightInput);
  const preview = calculateWeighmentPreview({
    loadedWeightKg: completingEntry?.loadedWeightKg || 0,
    emptyWeightKg: emptyWeightInput || null,
    appliedRatePerQuintal: completingEntry?.appliedRatePerQuintal || 0,
  });

  const handleCompleteSubmit = async () => {
    if (!completingEntry || submittingCompletion) return;
    if (
      !Number.isInteger(parsedEmptyKg) ||
      parsedEmptyKg < limits.minEmptyWeightKg ||
      parsedEmptyKg > limits.maxEmptyWeightKg
    ) {
      toast.error(
        `Empty weight must be an integer between ${formatNumber(limits.minEmptyWeightKg)} and ${formatNumber(limits.maxEmptyWeightKg)} kg.`
      );
      return;
    }
    if (parsedEmptyKg >= completingEntry.loadedWeightKg) {
      toast.error('Empty weight must be strictly less than loaded weight.');
      return;
    }

    setSubmittingCompletion(true);
    try {
      const res = await apiClient.post<{
        data: { entry: TrolleyEntryItem; unusualWeightWarning?: string | null };
      }>(`/weighments/${completingEntry._id}/complete`, {
        emptyWeightKg: parsedEmptyKg,
        completionRemarks: completionRemarks.trim(),
        allowInactiveFarmerOverride: allowInactiveOverride,
        expectedRecordVersion: completingEntry.recordVersion || 1,
      });

      toast.success(`Completed ${res.data.data.entry.receiptNumber}!`);
      if (res.data.data.unusualWeightWarning) {
        toast.warning(res.data.data.unusualWeightWarning);
      }
      setCompletingEntry(null);
      setReceiptModalId(res.data.data.entry._id);
      await fetchQueue(false);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to complete empty weight entry.').message);
    } finally {
      setSubmittingCompletion(false);
    }
  };

  if (isLoading) return <DashboardSkeleton />;
  if (errorMsg || !statsData) {
    return (
      <ErrorState
        message={errorMsg || 'Unable to load pending weighments.'}
        onRetry={() => void fetchQueue(false)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
              <Hourglass className="h-3.5 w-3.5" />
              Active Shift: {statsData.currentShift.shiftName} ({statsData.currentShift.timingLabel})
            </span>
            <span className="text-xs text-slate-500">Auto-refreshes every 30s</span>
          </div>
          <h1 className="mt-2 text-xl font-extrabold text-slate-900 sm:text-2xl">
            Pending Weighment Queue (Cross-Shift Handover)
          </h1>
          <p className="text-sm text-slate-600">
            Vehicles awaiting empty tare weighment. Oldest entries surface first to prioritize yard turnaround.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchQueue(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh Queue
          </button>
          <Link
            href={`${basePath}/weight-entry`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2 text-xs font-bold text-white hover:bg-[#14532D]"
          >
            <Scale className="h-3.5 w-3.5" />
            New Loaded Weight Entry
          </Link>
        </div>
      </div>

      {/* 5 Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard
          title="Total Pending Weighments"
          value={formatNumber(statsData.stats?.totalPendingWeighments ?? 0)}
          subtitle="All active yard queue"
          icon={Hourglass}
          tone="warning"
        />
        <StatCard
          title="Current Shift Pending"
          value={formatNumber(statsData.stats?.currentShiftPending ?? 0)}
          subtitle={statsData.currentShift.shiftName}
          icon={Scale}
        />
        <StatCard
          title="Previous Shift Carried"
          value={formatNumber(statsData.stats?.previousShiftPending ?? 0)}
          subtitle="Handover queue"
          icon={ArrowLeftRight}
          tone="default"
        />
        <StatCard
          title="Pending > 2 Hours"
          value={formatNumber(statsData.stats?.pendingOver2Hours ?? 0)}
          subtitle="Needs priority empty tare"
          icon={Clock}
          tone="warning"
        />
        <StatCard
          title="Pending > 4 Hours"
          value={formatNumber(statsData.stats?.pendingOver4Hours ?? 0)}
          subtitle="Extended yard wait"
          icon={AlertTriangle}
          tone="error"
        />
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search Receipt #, Farmer ID, Name, Vehicle #..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-10 pr-3 text-xs focus:border-[#15803D] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={shiftScope}
          onChange={(e) => {
            setShiftScope(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 md:col-span-3"
        >
          <option value="ALL">All Shifts (Queue)</option>
          <option value="PREVIOUS_SHIFTS">Carried From Previous Shifts Only</option>
          <option value="CURRENT_SHIFT">Current Shift Only</option>
          <option value="SHIFT_A">Loaded in Shift A</option>
          <option value="SHIFT_B">Loaded in Shift B</option>
          <option value="SHIFT_C">Loaded in Shift C</option>
        </select>

        <select
          value={durationFilter}
          onChange={(e) => {
            setDurationFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 md:col-span-2"
        >
          <option value="ALL">All Wait Durations</option>
          <option value="OVER_2H">Pending &gt; 2 Hours</option>
          <option value="OVER_4H">Pending &gt; 4 Hours</option>
        </select>

        <select
          value={sortOrder}
          onChange={(e) => {
            setSortOrder(e.target.value as 'OLDEST_FIRST' | 'NEWEST_FIRST');
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 md:col-span-2"
        >
          <option value="OLDEST_FIRST">Oldest First (Default)</option>
          <option value="NEWEST_FIRST">Newest First</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        {entries.length === 0 ? (
          <EmptyState
            title="No Pending Weighments Found"
            description="No trolleys match the selected filters right now."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Receipt / Age</th>
                  <th className="px-4 py-3">Farmer</th>
                  <th className="px-4 py-3">Vehicle &amp; Cane</th>
                  <th className="px-4 py-3 text-right">Loaded Weight</th>
                  <th className="px-4 py-3">Loaded Shift &amp; Operator</th>
                  <th className="px-4 py-3 text-right">Locked Rate</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((entry) => {
                  const farmerObj =
                    entry.farmer && typeof entry.farmer === 'object'
                      ? (entry.farmer as FarmerRecord)
                      : null;
                  const farmerInactive = farmerObj?.status === 'INACTIVE';

                  return (
                    <tr key={entry._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 align-top">
                        <p className="font-mono font-bold text-[#14532D]">{entry.receiptNumber}</p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              entry.pendingBucket === 'OVER_4H'
                                ? 'bg-red-100 text-red-800'
                                : entry.pendingBucket === 'OVER_2H'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {entry.pendingDurationLabel}
                          </span>
                          {entry.isCarriedFromPreviousShift && (
                            <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800">
                              Previous Shift
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3 align-top">
                        <p className="font-bold text-slate-900">{entry.farmerName}</p>
                        <p className="font-mono text-[11px] text-slate-500">{entry.farmerIdCode}</p>
                        {farmerInactive && (
                          <span className="mt-1 inline-block rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                            Farmer Inactive
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 align-top">
                        <p className="font-mono font-bold text-slate-800">{entry.vehicleNumber}</p>
                        <p className="text-[11px] text-slate-500">
                          {entry.caneVariety}
                          {entry.trolleyNumber ? ` · ${entry.trolleyNumber}` : ''}
                        </p>
                      </td>

                      <td className="px-4 py-3 text-right align-top">
                        <p className="text-sm font-extrabold text-slate-900">
                          {formatNumber(entry.loadedWeightKg)} kg
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatNumber(entry.loadedWeightKg / 100, 2)} Qtl
                        </p>
                      </td>

                      <td className="px-4 py-3 align-top">
                        <p className="font-semibold text-slate-800">
                          {entry.loadedWeightShiftSnapshot?.shiftName ||
                            formatShiftLabel(entry.shiftCode)}
                        </p>
                        <p className="text-[11px] text-slate-600">
                          {entry.loadedWeightEnteredBySnapshot?.fullName ||
                            entry.recordedBy?.fullName ||
                            '—'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {formatISTDateTime(entry.loadedAt)}
                        </p>
                      </td>

                      <td className="px-4 py-3 text-right align-top font-semibold text-slate-800">
                        {formatINR(entry.appliedRatePerQuintal || 0)}/Qtl
                      </td>

                      <td className="px-4 py-3 text-right align-top">
                        <div className="flex flex-col items-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenCompleteModal(entry)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#15803D] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#14532D] cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Complete Empty Weight
                          </button>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSlipModalId(entry._id)}
                              className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                            >
                              <Printer className="h-3 w-3" />
                              Loaded Slip
                            </button>
                            <Link
                              href={`${basePath}/receipts/${entry._id}`}
                              className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                            >
                              View
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          </div>

                          <span
                            title="Correction and cancellation approval workflows will be enabled in the upcoming Approval Phase"
                            className="text-[10px] text-slate-400"
                          >
                            Correction / Cancel Request (Upcoming Phase)
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <span>
            Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> (
            {formatNumber(totalCount)} pending entries)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1 font-semibold hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1 font-semibold hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Inline Empty Weight Completion Modal */}
      {completingEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-base font-extrabold text-[#15803D]">
                    {completingEntry.receiptNumber}
                  </span>
                  {completingEntry.isCarriedFromPreviousShift && (
                    <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
                      Cross-Shift Handover Completion
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {completingEntry.farmerName} ({completingEntry.farmerIdCode}) ·{' '}
                  <span className="font-mono">{completingEntry.vehicleNumber}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompletingEntry(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs">
                <div>
                  <p className="text-slate-500">Loaded Weight</p>
                  <p className="text-base font-extrabold text-slate-900">
                    {formatNumber(completingEntry.loadedWeightKg)} kg
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Loaded Shift</p>
                  <p className="font-bold text-slate-800">
                    {formatShiftLabel(
                      completingEntry.loadedWeightShiftSnapshot?.shiftCode ||
                        completingEntry.shiftCode
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Locked Rate</p>
                  <p className="font-bold text-[#15803D]">
                    {formatINR(completingEntry.appliedRatePerQuintal || 0)}/Qtl
                  </p>
                </div>
              </div>

              {isInactiveFarmer && (
                <div className="rounded-xl border border-red-300 bg-red-50 p-3.5 text-xs text-red-800">
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    <div>
                      <p className="font-bold">Farmer account is Inactive.</p>
                      {portalMode === 'ADMIN' ? (
                        <label className="mt-1.5 inline-flex items-center gap-2 font-bold text-red-900 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={allowInactiveOverride}
                            onChange={(e) => setAllowInactiveOverride(e.target.checked)}
                            className="h-4 w-4 accent-red-700"
                          />
                          Master Admin Override: Allow completion
                        </label>
                      ) : (
                        <p className="mt-0.5">
                          Master Admin review is required before this weighment can be completed.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Empty Trolley Weight (kg) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step={1}
                  autoFocus
                  min={limits.minEmptyWeightKg}
                  max={Math.min(limits.maxEmptyWeightKg, completingEntry.loadedWeightKg - 1)}
                  value={emptyWeightInput}
                  onChange={(e) => setEmptyWeightInput(e.target.value)}
                  placeholder={`Whole kg (${formatNumber(limits.minEmptyWeightKg)} – ${formatNumber(completingEntry.loadedWeightKg - 1)})`}
                  className="w-full rounded-xl border-2 border-slate-300 px-4 py-2.5 text-lg font-extrabold focus:border-[#15803D] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3 rounded-xl border border-[#15803D]/25 bg-[#DCFCE7]/40 p-3.5 text-xs">
                <div>
                  <p className="text-slate-600">Net Weight</p>
                  <p className="text-sm font-black text-slate-900">
                    {preview.isValidNet
                      ? `${formatNumber(preview.netWeightKg)} kg`
                      : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-600">Net Quintals</p>
                  <p className="text-sm font-black text-slate-900">
                    {preview.isValidNet ? `${formatNumber(preview.netWeightQuintals, 2)} Qtl` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[#14532D]">Purchase Amount</p>
                  <p className="text-base font-black text-[#15803D]">
                    {preview.isValidNet ? formatINR(preview.purchaseAmount) : '—'}
                  </p>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Completion Remarks (Optional)
                </label>
                <input
                  type="text"
                  value={completionRemarks}
                  onChange={(e) => setCompletionRemarks(e.target.value)}
                  placeholder="Optional tare weighment remarks..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-[#15803D] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  disabled={submittingCompletion}
                  onClick={() => setCompletingEntry(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={
                    submittingCompletion ||
                    !preview.isValidNet ||
                    (isInactiveFarmer && (portalMode !== 'ADMIN' || !allowInactiveOverride))
                  }
                  onClick={() => void handleCompleteSubmit()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-5 py-2 text-xs font-bold text-white hover:bg-[#14532D] disabled:opacity-50 cursor-pointer"
                >
                  {submittingCompletion && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Finalize &amp; Generate Receipt
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <LoadedSlipModal entryId={slipModalId} onClose={() => setSlipModalId(null)} />
      <CompletedReceiptModal
        entryId={receiptModalId}
        portalMode={portalMode}
        onClose={() => setReceiptModalId(null)}
      />
    </div>
  );
}
