'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeftRight,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Hourglass,
  IndianRupee,
  Printer,
  RefreshCw,
  Scale,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient, extractApiError } from '@/lib/api';
import { TrolleyEntryItem } from '@/types';
import {
  formatINR,
  formatISTDateTime,
  formatNumber,
  formatShiftLabel,
} from '@/lib/format';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DashboardSkeleton, EmptyState, ErrorState } from '@/components/ui/States';
import {
  CompletedReceiptModal,
  LoadedSlipModal,
} from '@/components/weighments/ReceiptAndSlipModals';

interface ReceiptsSummary {
  totalEntries: number;
  completedCount: number;
  pendingCount: number;
  totalNetKg: number;
  totalNetQuintals: number;
  totalPurchaseAmount: number;
}

interface SeasonOption {
  _id: string;
  seasonCode: string;
  seasonName: string;
  status: string;
}

export function AllReceiptsView({
  portalMode,
}: {
  portalMode: 'ADMIN' | 'EMPLOYEE';
}) {
  const basePath = portalMode === 'ADMIN' ? '/master-admin' : '/employee';

  const [entries, setEntries] = useState<TrolleyEntryItem[]>([]);
  const [summary, setSummary] = useState<ReceiptsSummary | null>(null);
  const [seasons, setSeasons] = useState<SeasonOption[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [search, setSearch] = useState('');
  const [season, setSeason] = useState('ALL');
  const [weighmentStatus, setWeighmentStatus] = useState('ALL');
  const [shiftCode, setShiftCode] = useState('ALL');
  const [paymentStatus, setPaymentStatus] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [slipModalId, setSlipModalId] = useState<string | null>(null);
  const [receiptModalId, setReceiptModalId] = useState<string | null>(null);

  const fetchReceipts = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const res = await apiClient.get<{
        data: {
          entries: TrolleyEntryItem[];
          summary: ReceiptsSummary;
          seasons: SeasonOption[];
          pagination: { total: number; page: number; totalPages: number };
        };
      }>('/weighments', {
        params: {
          search: search.trim(),
          season,
          weighmentStatus,
          shiftCode,
          paymentStatus,
          startDate,
          endDate,
          page,
          limit: 15,
        },
      });
      setEntries(res.data.data.entries || []);
      setSummary(res.data.data.summary);
      setSeasons(res.data.data.seasons || []);
      setTotalPages(res.data.data.pagination?.totalPages || 1);
      setTotalCount(res.data.data.pagination?.total || 0);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Failed to load procurement receipts.').message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [search, season, weighmentStatus, shiftCode, paymentStatus, startDate, endDate, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchReceipts();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchReceipts]);

  const handleExportCsv = async () => {
    if (portalMode !== 'ADMIN' || exportingCsv) return;
    setExportingCsv(true);
    try {
      const res = await apiClient.get('/weighments/export', {
        params: {
          search: search.trim(),
          season,
          weighmentStatus,
          shiftCode,
          paymentStatus,
          startDate,
          endDate,
        },
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sugarflow-receipts-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Procurement receipts CSV exported.');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to export CSV.').message);
    } finally {
      setExportingCsv(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setSeason('ALL');
    setWeighmentStatus('ALL');
    setShiftCode('ALL');
    setPaymentStatus('ALL');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  if (isLoading) return <DashboardSkeleton />;
  if (errorMsg) {
    return <ErrorState message={errorMsg} onRetry={() => void fetchReceipts()} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
            {portalMode === 'ADMIN'
              ? 'All Weighment Receipts & Procurement Ledger'
              : 'Sugarcane Weighment Receipts'}
          </h1>
          <p className="text-sm text-slate-600">
            View completed procurement slips, cross-shift handover timestamps, locked rates, and pending weighments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchReceipts()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          {portalMode === 'ADMIN' && (
            <button
              type="button"
              disabled={exportingCsv}
              onClick={() => void handleExportCsv()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#15803D]/30 bg-[#DCFCE7]/50 px-3.5 py-2 text-xs font-bold text-[#14532D] hover:bg-[#DCFCE7] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          )}

          <Link
            href={`${basePath}/weight-entry`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2 text-xs font-bold text-white hover:bg-[#14532D]"
          >
            <Scale className="h-3.5 w-3.5" />
            Weight Entry
          </Link>
        </div>
      </div>

      {/* Summary KPIs */}
      {summary && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <StatCard
            title="Matching Records"
            value={formatNumber(summary.totalEntries)}
            subtitle="Filtered dataset"
            icon={FileText}
          />
          <StatCard
            title="Completed Receipts"
            value={formatNumber(summary.completedCount)}
            subtitle="Two-stage verified"
            icon={CheckCircle2}
            tone="success"
          />
          <StatCard
            title="Pending Weighments"
            value={formatNumber(summary.pendingCount)}
            subtitle="Awaiting empty tare"
            icon={Hourglass}
            tone="warning"
          />
          <StatCard
            title="Net Sugarcane"
            value={`${formatNumber(summary.totalNetQuintals, 2)} Qtl`}
            subtitle={`${formatNumber(summary.totalNetKg)} kg`}
            icon={Scale}
          />
          <StatCard
            title="Total Purchase Value"
            value={formatINR(summary.totalPurchaseAmount)}
            subtitle="Completed receipts"
            icon={IndianRupee}
          />
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Receipt #, Farmer ID, Name, or Vehicle #..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-10 pr-3 text-xs focus:border-[#15803D] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={season}
            onChange={(e) => {
              setSeason(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium md:col-span-2"
          >
            <option value="ALL">All Seasons</option>
            {seasons.map((s) => (
              <option key={s._id} value={s._id}>
                {s.seasonCode} ({s.status})
              </option>
            ))}
          </select>

          <select
            value={weighmentStatus}
            onChange={(e) => {
              setWeighmentStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium md:col-span-2"
          >
            <option value="ALL">All Statuses</option>
            <option value="COMPLETED">Completed Only</option>
            <option value="PENDING_WEIGHMENT">Pending Weighment</option>
          </select>

          <select
            value={shiftCode}
            onChange={(e) => {
              setShiftCode(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium md:col-span-2"
          >
            <option value="ALL">All Shifts</option>
            <option value="CROSS_SHIFT">Cross-Shift Only</option>
            <option value="SHIFT_A">Shift A</option>
            <option value="SHIFT_B">Shift B</option>
            <option value="SHIFT_C">Shift C</option>
          </select>

          <select
            value={paymentStatus}
            onChange={(e) => {
              setPaymentStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium md:col-span-2"
          >
            <option value="ALL">All Payment Status</option>
            <option value="UNPAID">Unpaid</option>
            <option value="PARTIAL">Partial</option>
            <option value="PAID">Paid</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-500">Loaded Date Range:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            />
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="font-semibold text-[#15803D] hover:underline cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      </div>

      {/* Receipts Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        {entries.length === 0 ? (
          <EmptyState
            title="No Weighment Receipts Found"
            description="Adjust search filters or start a new loaded weight entry."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Receipt &amp; Date</th>
                  <th className="px-4 py-3">Farmer</th>
                  <th className="px-4 py-3">Vehicle &amp; Cane</th>
                  <th className="px-4 py-3 text-right">Weights (L / E / Net)</th>
                  <th className="px-4 py-3 text-right">Rate &amp; Purchase</th>
                  <th className="px-4 py-3">Shift Trail</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((entry) => {
                  const loadedShift =
                    entry.loadedWeightShiftSnapshot?.shiftCode || entry.shiftCode;
                  const emptyShift = entry.emptyWeightShiftSnapshot?.shiftCode;
                  const isCrossShift = Boolean(emptyShift && emptyShift !== loadedShift);

                  return (
                    <tr key={entry._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 align-top">
                        <Link
                          href={`${basePath}/receipts/${entry._id}`}
                          className="font-mono font-bold text-[#15803D] hover:underline"
                        >
                          {entry.receiptNumber}
                        </Link>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {formatISTDateTime(entry.completedAt || entry.emptyAt || entry.loadedAt)}
                        </p>
                      </td>

                      <td className="px-4 py-3 align-top">
                        <p className="font-bold text-slate-900">{entry.farmerName}</p>
                        <p className="font-mono text-[11px] text-slate-500">{entry.farmerIdCode}</p>
                      </td>

                      <td className="px-4 py-3 align-top">
                        <p className="font-mono font-semibold text-slate-800">
                          {entry.vehicleNumber}
                        </p>
                        <p className="text-[11px] text-slate-500">{entry.caneVariety}</p>
                      </td>

                      <td className="px-4 py-3 text-right align-top">
                        <p className="text-[11px] text-slate-500">
                          {formatNumber(entry.loadedWeightKg)} /{' '}
                          {entry.emptyWeightKg !== null
                            ? formatNumber(entry.emptyWeightKg)
                            : 'Pending'}
                        </p>
                        <p className="font-bold text-slate-900">
                          {entry.weighmentStatus === 'COMPLETED'
                            ? `${formatNumber(entry.netWeightKg)} kg (${formatNumber(entry.netWeightQuintals, 2)} Qtl)`
                            : '—'}
                        </p>
                      </td>

                      <td className="px-4 py-3 text-right align-top">
                        <p className="text-[11px] text-slate-500">
                          {formatINR(entry.appliedRatePerQuintal || 0)}/Qtl
                        </p>
                        <p className="text-sm font-extrabold text-[#15803D]">
                          {entry.weighmentStatus === 'COMPLETED'
                            ? formatINR(entry.purchaseAmount || 0)
                            : 'Pending'}
                        </p>
                      </td>

                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-wrap items-center gap-1 text-[11px]">
                          <span className="font-semibold text-slate-700">
                            {formatShiftLabel(loadedShift)}
                          </span>
                          {emptyShift && (
                            <>
                              <span className="text-slate-400">→</span>
                              <span className="font-semibold text-slate-700">
                                {formatShiftLabel(emptyShift)}
                              </span>
                            </>
                          )}
                        </div>
                        {isCrossShift && (
                          <span className="mt-1 inline-flex items-center gap-1 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                            <ArrowLeftRight className="h-2.5 w-2.5" />
                            Cross-Shift
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-col gap-1">
                          <StatusBadge status={entry.weighmentStatus} />
                          {entry.weighmentStatus === 'COMPLETED' && entry.paymentStatus && (
                            <StatusBadge status={entry.paymentStatus} />
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right align-top">
                        <div className="flex flex-col items-end gap-1">
                          {entry.weighmentStatus === 'COMPLETED' ? (
                            <button
                              type="button"
                              onClick={() => setReceiptModalId(entry._id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#15803D] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#14532D] cursor-pointer"
                            >
                              <Printer className="h-3 w-3" />
                              Print Receipt
                            </button>
                          ) : (
                            <div className="flex items-center gap-1">
                              <Link
                                href={`${basePath}/weight-entry?tab=complete&entryId=${entry._id}`}
                                className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-700"
                              >
                                Complete Empty
                              </Link>
                              <button
                                type="button"
                                onClick={() => setSlipModalId(entry._id)}
                                className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                              >
                                <Printer className="h-3 w-3" />
                                Slip
                              </button>
                            </div>
                          )}

                          <Link
                            href={`${basePath}/receipts/${entry._id}`}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-[#15803D]"
                          >
                            Full Details
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <span>
            Page <strong>{page}</strong> of <strong>{totalPages}</strong> (
            {formatNumber(totalCount)} records)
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

      <LoadedSlipModal entryId={slipModalId} onClose={() => setSlipModalId(null)} />
      <CompletedReceiptModal
        entryId={receiptModalId}
        portalMode={portalMode}
        onClose={() => setReceiptModalId(null)}
      />
    </div>
  );
}
