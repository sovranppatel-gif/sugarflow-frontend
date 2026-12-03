'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck2,
  Hourglass,
  Printer,
  Scale,
} from 'lucide-react';
import { apiClient, extractApiError } from '@/lib/api';
import { EmployeeShiftSummaryData } from '@/types';
import { formatISTDateTime, formatNumber, formatShiftLabel } from '@/lib/format';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DashboardSkeleton, EmptyState, ErrorState } from '@/components/ui/States';

export default function EmployeeShiftSummaryPage() {
  const [preset, setPreset] = useState<'today' | 'previous' | 'custom'>('today');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState<EmployeeShiftSummaryData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadSummary = useCallback(
    async (
      targetPreset: 'today' | 'previous' | 'custom' = preset,
      customStart = startDate,
      customEnd = endDate
    ) => {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const res = await apiClient.get('/employee/shift-summary', {
          params: {
            preset: targetPreset,
            startDate: targetPreset === 'custom' ? customStart : undefined,
            endDate: targetPreset === 'custom' ? customEnd : undefined,
          },
        });
        setData(res.data?.data || null);
      } catch (error) {
        setErrorMsg(extractApiError(error, 'Failed to load shift summary.').message);
      } finally {
        setIsLoading(false);
      }
    },
    [endDate, preset, startDate]
  );

  useEffect(() => {
    let active = true;
    apiClient
      .get('/employee/shift-summary', { params: { preset: 'today' } })
      .then((res) => {
        if (active) setData(res.data?.data || null);
      })
      .catch((error) => {
        if (active) setErrorMsg(extractApiError(error, 'Failed to load shift summary.').message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (isLoading) return <DashboardSkeleton />;
  if (errorMsg || !data) {
    return (
      <ErrorState
        message={errorMsg || 'Shift summary unavailable.'}
        onRetry={() => loadSummary()}
      />
    );
  }

  const { employee, operationalDateIST, currentShift, metrics, entries, previousShiftPendingEntries } =
    data;

  return (
    <div className="space-y-6">
      {/* Header & Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-xl font-bold text-[#0F172A]">Shift Summary &amp; Handover</h1>
            <p className="mt-1 text-xs text-[#64748B]">
              Operational Shift Date (IST):{' '}
              <strong className="text-[#0F172A]">{operationalDateIST}</strong> · Assigned Shift:{' '}
              <strong className="text-[#0F172A]">
                {formatShiftLabel(employee.assignedShift)} (
                {employee.assignedShiftDetails?.timingLabel || 'IST'})
              </strong>{' '}
              · Actual Operational Shift:{' '}
              <strong className="text-[#15803D]">
                {currentShift.shiftName} ({currentShift.startTime} – {currentShift.endTime} IST)
              </strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => {
                setPreset('today');
                loadSummary('today');
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                preset === 'today'
                  ? 'bg-[#15803D] text-white'
                  : 'border border-slate-300 bg-white text-[#0F172A] hover:bg-slate-50'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => {
                setPreset('previous');
                loadSummary('previous');
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                preset === 'previous'
                  ? 'bg-[#15803D] text-white'
                  : 'border border-slate-300 bg-white text-[#0F172A] hover:bg-slate-50'
              }`}
            >
              Previous Day
            </button>
            <button
              type="button"
              onClick={() => setPreset('custom')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                preset === 'custom'
                  ? 'bg-[#15803D] text-white'
                  : 'border border-slate-300 bg-white text-[#0F172A] hover:bg-slate-50'
              }`}
            >
              Custom Range
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5 text-[#15803D]" />
              Print Summary
            </button>
          </div>
        </div>

        {preset === 'custom' && (
          <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4 print:hidden">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                Start Date (IST)
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                End Date (IST)
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>
            <button
              type="button"
              disabled={!startDate || !endDate}
              onClick={() => loadSummary('custom', startDate, endDate)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#14532D] disabled:opacity-50 cursor-pointer"
            >
              <Calendar className="h-3.5 w-3.5" />
              Apply Range
            </button>
          </div>
        )}
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          title="Entries Initiated"
          value={formatNumber(metrics.entriesInitiated)}
          subtitle="Loaded weights entered"
          icon={ClipboardList}
        />
        <StatCard
          title="Weighments Completed"
          value={formatNumber(metrics.weighmentsCompleted)}
          subtitle="Empty weights finalized"
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          title="Total Pending Entries"
          value={formatNumber(metrics.pendingEntries)}
          subtitle="Active open weighments"
          icon={Hourglass}
          tone={metrics.pendingEntries > 0 ? 'warning' : 'success'}
        />
        <StatCard
          title="Net Weight Completed"
          value={`${formatNumber(metrics.totalNetWeightCompletedQuintals, 2)} Qtl`}
          subtitle="Finalized in window"
          icon={Scale}
          tone="success"
        />
        <StatCard
          title="Prev Shift Pending"
          value={formatNumber(metrics.previousShiftPendingCount)}
          subtitle="Carried over to this shift"
          icon={ArrowRightLeft}
          tone={metrics.previousShiftPendingCount > 0 ? 'warning' : 'default'}
        />
        <StatCard
          title="My Approval Requests"
          value={formatNumber(metrics.myApprovalRequestsCount)}
          subtitle="Pending Admin review"
          icon={FileCheck2}
        />
      </div>

      {/* Previous Shift Pending Entries */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-3 flex items-center gap-2">
          <Clock className="h-4 w-4 text-[#F59E0B]" />
          <h2 className="text-sm font-bold text-[#0F172A]">
            Previous Shift Pending Entries ({previousShiftPendingEntries.length})
          </h2>
        </div>

        {previousShiftPendingEntries.length === 0 ? (
          <EmptyState title="No pending entries carried from previous shifts" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-[#64748B]">
                  <th className="px-3 py-2.5">Receipt No</th>
                  <th className="px-3 py-2.5">Farmer</th>
                  <th className="px-3 py-2.5">Tractor No</th>
                  <th className="px-3 py-2.5 text-right">Loaded Weight</th>
                  <th className="px-3 py-2.5">Original Shift</th>
                  <th className="px-3 py-2.5">Entered By</th>
                  <th className="px-3 py-2.5">Loaded At (IST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previousShiftPendingEntries.map((item) => (
                  <tr key={item._id}>
                    <td className="px-3 py-2.5 font-bold">{item.receiptNumber}</td>
                    <td className="px-3 py-2.5">{item.farmerName}</td>
                    <td className="px-3 py-2.5">{item.vehicleNumber}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {formatNumber(item.loadedWeightKg)} Kg
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={item.shiftCode} />
                    </td>
                    <td className="px-3 py-2.5">
                      {item.recordedBy?.fullName || 'Operator'}
                    </td>
                    <td className="px-3 py-2.5 text-[#64748B]">
                      {formatISTDateTime(item.loadedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Shift Entries List */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <h2 className="mb-3 text-sm font-bold text-[#0F172A]">
          My Activity in Selected Shift Window ({entries.length})
        </h2>
        {entries.length === 0 ? (
          <EmptyState title="No weighment entries recorded in this shift window" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-[#64748B]">
                  <th className="px-3 py-2.5">Receipt No</th>
                  <th className="px-3 py-2.5">Farmer</th>
                  <th className="px-3 py-2.5">Vehicle</th>
                  <th className="px-3 py-2.5 text-right">Loaded (Kg)</th>
                  <th className="px-3 py-2.5 text-right">Empty (Kg)</th>
                  <th className="px-3 py-2.5 text-right">Net (Qtl)</th>
                  <th className="px-3 py-2.5">Shift</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Loaded At (IST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((entry) => (
                  <tr key={entry._id}>
                    <td className="px-3 py-2.5 font-semibold">{entry.receiptNumber}</td>
                    <td className="px-3 py-2.5">{entry.farmerName}</td>
                    <td className="px-3 py-2.5">{entry.vehicleNumber}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {formatNumber(entry.loadedWeightKg)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {entry.emptyWeightKg !== null ? formatNumber(entry.emptyWeightKg) : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-[#15803D] tabular-nums">
                      {entry.weighmentStatus === 'COMPLETED'
                        ? formatNumber(entry.netWeightQuintals, 2)
                        : '—'}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={entry.shiftCode} />
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={entry.weighmentStatus} />
                    </td>
                    <td className="px-3 py-2.5 text-[#64748B]">
                      {formatISTDateTime(entry.loadedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
