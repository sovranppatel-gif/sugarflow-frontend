'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Hourglass,
  Printer,
  Scale,
  Search,
} from 'lucide-react';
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

interface MyEntriesSummary {
  totalEntries: number;
  loadedCount: number;
  completedCount: number;
  pendingCount: number;
  netSugarcaneQuintals: number;
}

export default function EmployeeMyEntriesPage() {
  const [entries, setEntries] = useState<TrolleyEntryItem[]>([]);
  const [summary, setSummary] = useState<MyEntriesSummary | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [roleInEntry, setRoleInEntry] = useState('ALL');
  const [weighmentStatus, setWeighmentStatus] = useState('ALL');
  const [shiftScope, setShiftScope] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [slipModalId, setSlipModalId] = useState<string | null>(null);
  const [receiptModalId, setReceiptModalId] = useState<string | null>(null);

  const fetchEntries = useCallback(async () => {
    try {
      const res = await apiClient.get('/employee/my-entries', {
        params: {
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          roleInEntry,
          weighmentStatus,
          shiftScope,
          search: search.trim() || undefined,
          page,
          limit: 20,
        },
      });
      setEntries(res.data?.data?.entries || []);
      setSummary(res.data?.data?.summary || null);
      setTotalPages(res.data?.data?.pagination?.totalPages || 1);
      setErrorMsg(null);
    } catch (error) {
      setErrorMsg(extractApiError(error, 'Failed to load your weighment entries.').message);
    } finally {
      setIsLoading(false);
    }
  }, [endDate, page, roleInEntry, search, shiftScope, startDate, weighmentStatus]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchEntries();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchEntries]);

  if (isLoading) return <DashboardSkeleton />;
  if (errorMsg) return <ErrorState message={errorMsg} onRetry={() => void fetchEntries()} />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
            <ClipboardList className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#0F172A]">My Weighment Entries</h1>
            <p className="text-xs text-[#64748B]">
              Loaded entries initiated or empty weighments completed under your Employee ID
            </p>
          </div>
        </div>

        <Link
          href="/employee/weight-entry"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2 text-xs font-bold text-white hover:bg-[#14532D]"
        >
          <Scale className="h-3.5 w-3.5" />
          Open Weight Entry
        </Link>
      </div>

      {/* Summary KPIs */}
      {summary && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            title="My Total Entries"
            value={formatNumber(summary.totalEntries)}
            subtitle={`${summary.loadedCount} loaded initiated`}
            icon={ClipboardList}
          />
          <StatCard
            title="Completed Weighments"
            value={formatNumber(summary.completedCount)}
            subtitle="Finalized receipts"
            icon={CheckCircle2}
            tone="success"
          />
          <StatCard
            title="Pending Empty Weighment"
            value={formatNumber(summary.pendingCount)}
            subtitle="In active yard queue"
            icon={Hourglass}
            tone="warning"
          />
          <StatCard
            title="Net Sugarcane Recorded"
            value={`${formatNumber(summary.netSugarcaneQuintals, 2)} Qtl`}
            subtitle="Matching current filters"
            icon={Scale}
          />
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs md:grid-cols-12">
        <div className="relative md:col-span-3">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Receipt #, Farmer, Vehicle..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs focus:border-[#15803D] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={roleInEntry}
          onChange={(e) => {
            setRoleInEntry(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs md:col-span-2"
        >
          <option value="ALL">All Involvement</option>
          <option value="INITIATED">Initiated Loaded</option>
          <option value="COMPLETED">Completed Empty</option>
        </select>

        <select
          value={weighmentStatus}
          onChange={(e) => {
            setWeighmentStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs md:col-span-2"
        >
          <option value="ALL">All Statuses</option>
          <option value="COMPLETED">Completed</option>
          <option value="PENDING_WEIGHMENT">Pending Weighment</option>
        </select>

        <select
          value={shiftScope}
          onChange={(e) => {
            setShiftScope(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs md:col-span-2"
        >
          <option value="ALL">All Shifts</option>
          <option value="CURRENT_SHIFT">Current Shift</option>
          <option value="PREVIOUS_SHIFTS">Previous Shifts</option>
          <option value="SHIFT_A">Shift A</option>
          <option value="SHIFT_B">Shift B</option>
          <option value="SHIFT_C">Shift C</option>
        </select>

        <input
          type="date"
          value={startDate}
          onChange={(e) => {
            setStartDate(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs md:col-span-1"
          title="From Date"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => {
            setEndDate(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs md:col-span-2"
          title="To Date"
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        {entries.length === 0 ? (
          <EmptyState title="No weighment entries found matching your filters" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Receipt &amp; Date</th>
                  <th className="px-4 py-3">Farmer</th>
                  <th className="px-4 py-3">Vehicle &amp; Cane</th>
                  <th className="px-4 py-3 text-right">Net Weight</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">My Role / Shift</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((entry) => (
                  <tr key={entry._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 align-top">
                      <Link
                        href={`/employee/receipts/${entry._id}`}
                        className="font-mono font-bold text-[#15803D] hover:underline"
                      >
                        {entry.receiptNumber}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {formatISTDateTime(entry.loadedAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <p className="font-bold text-slate-900">{entry.farmerName}</p>
                      <p className="font-mono text-[11px] text-slate-500">{entry.farmerIdCode}</p>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <p className="font-mono font-semibold text-slate-800">{entry.vehicleNumber}</p>
                      <p className="text-[11px] text-slate-500">{entry.caneVariety}</p>
                    </td>
                    <td className="px-4 py-3 text-right align-top">
                      <p className="font-bold text-slate-900">
                        {entry.weighmentStatus === 'COMPLETED'
                          ? `${formatNumber(entry.netWeightQuintals, 2)} Qtl`
                          : `${formatNumber(entry.loadedWeightKg)} kg Loaded`}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right align-top font-bold text-[#15803D]">
                      {entry.weighmentStatus === 'COMPLETED'
                        ? formatINR(entry.purchaseAmount || 0)
                        : '—'}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="flex flex-wrap gap-1">
                        {entry.initiatedByThisEmployee && (
                          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                            Loaded
                          </span>
                        )}
                        {entry.completedByThisEmployee && (
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                            Completed
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {formatShiftLabel(entry.loadedWeightShiftSnapshot?.shiftCode || entry.shiftCode)}
                        {entry.emptyWeightShiftSnapshot?.shiftCode
                          ? ` → ${formatShiftLabel(entry.emptyWeightShiftSnapshot.shiftCode)}`
                          : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <StatusBadge status={entry.weighmentStatus} />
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
                            Receipt
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSlipModalId(entry._id)}
                            className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Printer className="h-3 w-3" />
                            Loaded Slip
                          </button>
                        )}
                        <Link
                          href={`/employee/receipts/${entry._id}`}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-[#15803D]"
                        >
                          Details
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <span>
            Page <strong>{page}</strong> of <strong>{totalPages}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1 font-semibold disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1 font-semibold disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <LoadedSlipModal entryId={slipModalId} onClose={() => setSlipModalId(null)} />
      <CompletedReceiptModal
        entryId={receiptModalId}
        portalMode="EMPLOYEE"
        onClose={() => setReceiptModalId(null)}
      />
    </div>
  );
}
