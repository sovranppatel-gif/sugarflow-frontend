'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  Edit3,
  FileBarChart2,
  Hourglass,
  RefreshCw,
  Timer,
  Truck,
  UserCheck,
  Users,
} from 'lucide-react';
import { apiClient, extractApiError } from '@/lib/api';
import { ShiftCode, ShiftOverviewData, TrolleyEntryItem } from '@/types';
import { formatISTDateTime, formatNumber, formatShiftLabel } from '@/lib/format';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DashboardSkeleton, EmptyState, ErrorState } from '@/components/ui/States';
import {
  BulkAssignShiftModal,
  CoordinatedScheduleModal,
  ShiftReportModal,
} from '@/components/shifts/ShiftModals';

export default function AdminShiftsPage() {
  const [overview, setOverview] = useState<ShiftOverviewData | null>(null);
  const [handoverEntries, setHandoverEntries] = useState<TrolleyEntryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [assignModalShift, setAssignModalShift] = useState<ShiftCode | null>(null);
  const [reportModalShift, setReportModalShift] = useState<ShiftCode | null>(null);

  const loadData = useCallback(async () => {
    setErrorMsg(null);
    try {
      const [overviewRes, handoverRes] = await Promise.all([
        apiClient.get('/shifts/overview'),
        apiClient.get('/shifts/handover'),
      ]);
      setOverview(overviewRes.data?.data || null);
      setHandoverEntries(handoverRes.data?.data?.entries || []);
    } catch (error) {
      setErrorMsg(extractApiError(error, 'Failed to load shift management data.').message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([apiClient.get('/shifts/overview'), apiClient.get('/shifts/handover')])
      .then(([overviewRes, handoverRes]) => {
        if (!active) return;
        setOverview(overviewRes.data?.data || null);
        setHandoverEntries(handoverRes.data?.data?.entries || []);
      })
      .catch((error) => {
        if (active) {
          setErrorMsg(extractApiError(error, 'Failed to load shift management data.').message);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (isLoading) return <DashboardSkeleton />;
  if (errorMsg || !overview) {
    return (
      <ErrorState
        message={errorMsg || 'Shift management data unavailable.'}
        onRetry={loadData}
      />
    );
  }

  const { currentShift, summary, shifts, configurationHistory } = overview;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">
            Shift Management &amp; 24-Hour Handover
          </h1>
          <p className="mt-0.5 text-xs text-[#64748B]">
            24-hour sugar mill shift rotation in Asia/Kolkata (IST) with continuous overnight coverage and cross-shift trolley handover.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setScheduleModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#15803D] bg-white px-3.5 py-2 text-xs font-semibold text-[#15803D] hover:bg-[#DCFCE7]/50 cursor-pointer"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Configure 24h Schedule
          </button>
          <button
            type="button"
            onClick={() => setAssignModalShift(currentShift.shiftCode)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D] cursor-pointer"
          >
            <Users className="h-3.5 w-3.5" />
            Bulk Assign Shift
          </button>
          <button
            type="button"
            onClick={() => {
              setIsLoading(true);
              loadData();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Shift Dashboard Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Current Active Shift"
          value={summary.currentShiftName}
          subtitle={`${summary.timingLabel} (IST)`}
          icon={Clock}
          tone="success"
        />
        <StatCard
          title="Remaining Shift Time"
          value={summary.remainingLabel}
          subtitle={`Ends at ${currentShift.endTime} IST`}
          icon={Timer}
        />
        <StatCard
          title="Assigned / Active in Shift"
          value={`${summary.assignedEmployeesInCurrentShift} / ${summary.activeAccountsInCurrentShift}`}
          subtitle="Assigned roster / Active accounts"
          icon={UserCheck}
        />
        <StatCard
          title="Today's Entries / Pending"
          value={`${summary.todayTrolleyEntries} / ${summary.pendingWeighmentsTotal}`}
          subtitle={`${summary.completedWeighmentsToday} completed today`}
          icon={Truck}
          tone={summary.pendingWeighmentsTotal > 0 ? 'warning' : 'success'}
        />
      </div>

      {/* 24-Hour Shift Timeline */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#0F172A]">24-Hour Mill Shift Timeline (IST)</h2>
            <p className="text-xs text-[#64748B]">
              Current IST Time: <strong className="text-[#0F172A]">{currentShift.istTime}</strong> · Upcoming Shift:{' '}
              <strong className="text-[#15803D]">
                {currentShift.upcomingShift?.shiftName} ({currentShift.upcomingShift?.timingLabel})
              </strong>
            </p>
          </div>
          <span className="rounded-md bg-[#DCFCE7] px-2.5 py-1 text-xs font-semibold text-[#14532D]">
            Continuous 24h Coverage (3 × 8h)
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
          {shifts.map((shift) => (
            <div
              key={shift.shiftCode}
              className={`rounded-lg border p-3.5 transition-colors ${
                shift.isCurrent
                  ? 'border-[#15803D] bg-[#15803D] text-white'
                  : 'border-slate-200 bg-[#F8FAFC] text-[#0F172A]'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span>{shift.shiftName}</span>
                <span
                  className={`rounded px-2 py-0.5 text-[10px] ${
                    shift.isCurrent
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-200 text-[#0F172A]'
                  }`}
                >
                  {shift.isCurrent ? 'ACTIVE NOW' : shift.isOvernight ? 'OVERNIGHT' : '8 HOURS'}
                </span>
              </div>
              <p
                className={`mt-1 text-xs font-semibold ${
                  shift.isCurrent ? 'text-[#DCFCE7]' : 'text-[#64748B]'
                }`}
              >
                {shift.timingLabel}
              </p>
              <div
                className={`mt-2 h-2 w-full rounded-full ${
                  shift.isCurrent ? 'bg-white/30' : 'bg-slate-200'
                }`}
              >
                <div
                  className={`h-2 rounded-full ${
                    shift.isCurrent ? 'bg-[#DCFCE7] w-full' : 'bg-[#15803D]/35 w-full'
                  }`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Three Shift Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {shifts.map((shift) => (
          <div
            key={shift.shiftCode}
            className={`flex flex-col justify-between rounded-xl border bg-white p-5 shadow-2xs ${
              shift.isCurrent ? 'border-[#15803D] ring-1 ring-[#15803D]/20' : 'border-slate-200'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-[#0F172A]">{shift.shiftName}</h3>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#64748B]">
                      {shift.shiftCode}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#15803D]">
                    {shift.timingLabel} ({shift.durationHours || 8} Hours)
                  </p>
                </div>
                {shift.isCurrent ? (
                  <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#14532D]">
                    Active Shift
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#64748B]">
                    Standby
                  </span>
                )}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3 text-center text-xs">
                <div>
                  <p className="text-[11px] text-[#64748B]">Assigned</p>
                  <p className="font-bold text-[#0F172A]">{shift.assignedEmployeeCount}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#64748B]">Active Accts</p>
                  <p className="font-bold text-[#15803D]">{shift.activeEmployeeCount}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#64748B]">Today Entries</p>
                  <p className="font-bold text-[#0F172A]">{shift.todayEntries}</p>
                </div>
              </div>

              <div className="mt-4">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Assigned Employees ({shift.employees.length})
                </p>
                {shift.employees.length === 0 ? (
                  <p className="text-xs text-[#64748B]">No employees assigned yet.</p>
                ) : (
                  <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                    {shift.employees.map((emp) => (
                      <Link
                        key={emp._id}
                        href={`/master-admin/employees/${emp._id}`}
                        className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-1.5 text-xs hover:border-[#15803D]/30"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-[#0F172A] truncate block">
                            {emp.fullName}
                          </span>
                          <span className="text-[10px] text-[#64748B]">
                            {emp.employeeId} · {emp.designation}
                          </span>
                        </div>
                        <StatusBadge status={emp.status} />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setScheduleModalOpen(true)}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Shift
              </button>
              <button
                type="button"
                onClick={() => setAssignModalShift(shift.shiftCode)}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#15803D] bg-white px-2.5 py-2 text-xs font-semibold text-[#15803D] hover:bg-[#DCFCE7]/40 cursor-pointer"
              >
                <Users className="h-3.5 w-3.5" />
                Assign
              </button>
              <button
                type="button"
                onClick={() => setReportModalShift(shift.shiftCode)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#F8FAFC] border border-slate-200 px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-100 cursor-pointer"
              >
                <FileBarChart2 className="h-3.5 w-3.5 text-[#15803D]" />
                View Shift Report
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Shift Handover Visibility Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-[#F59E0B]">
              <ArrowRightLeft className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">
                Active Shift Handover Queue (Pending Empty Weighments)
              </h2>
              <p className="text-xs text-[#64748B]">
                Loaded tractor trolleys awaiting tare weight — carried seamlessly across shifts without duplicating records.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 border border-amber-200">
            <Hourglass className="h-3.5 w-3.5" />
            {handoverEntries.length} Pending Trolleys
          </span>
        </div>

        {handoverEntries.length === 0 ? (
          <EmptyState
            title="No pending trolleys in handover queue"
            description="All loaded trolleys have completed tare weighment."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="px-3 py-2.5">Receipt Number</th>
                  <th className="px-3 py-2.5">Farmer Name</th>
                  <th className="px-3 py-2.5">Tractor Number</th>
                  <th className="px-3 py-2.5 text-right">Loaded Weight</th>
                  <th className="px-3 py-2.5">Loaded Entry Time (IST)</th>
                  <th className="px-3 py-2.5">Created By</th>
                  <th className="px-3 py-2.5">Original Shift</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Pending Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {handoverEntries.map((entry) => (
                  <tr key={entry._id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-bold text-[#0F172A]">
                      {entry.receiptNumber}
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-[#0F172A]">{entry.farmerName}</p>
                      <p className="text-[11px] text-[#64748B]">{entry.farmerIdCode}</p>
                    </td>
                    <td className="px-3 py-2.5">{entry.vehicleNumber}</td>
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                      {formatNumber(entry.loadedWeightKg)} Kg
                    </td>
                    <td className="px-3 py-2.5 text-[#64748B] whitespace-nowrap">
                      {formatISTDateTime(entry.loadedAt)}
                    </td>
                    <td className="px-3 py-2.5">
                      {entry.recordedBy?.fullName || 'Operator'}{' '}
                      <span className="text-[#64748B]">({entry.recordedBy?.employeeId})</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <StatusBadge status={entry.originalShiftCode || entry.shiftCode} />
                        {entry.isCarriedFromPreviousShift && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                            Carry-over
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={entry.weighmentStatus} />
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-[#F59E0B] tabular-nums">
                      {entry.pendingDurationLabel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Shift Configuration History */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <h2 className="mb-3 text-sm font-bold text-[#0F172A]">
          Shift Schedule Version History
        </h2>
        {configurationHistory.length === 0 ? (
          <EmptyState title="No schedule history available" />
        ) : (
          <div className="space-y-2.5">
            {configurationHistory.map((ver) => (
              <div
                key={ver._id}
                className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-bold text-[#14532D]">
                      <CheckCircle2 className="h-3 w-3" />
                      v{ver.version}
                    </span>
                    <span className="font-semibold text-[#0F172A]">{ver.reason}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    {ver.schedules
                      .map((s) => `${formatShiftLabel(s.shiftCode)}: ${s.startTime}-${s.endTime}`)
                      .join(' · ')}
                  </p>
                </div>
                <div className="text-[11px] text-[#64748B] shrink-0">
                  By {ver.changedBy?.fullName || 'Master Admin'} · {formatISTDateTime(ver.effectiveAt)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      <CoordinatedScheduleModal
        shifts={shifts}
        isOpen={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        onSuccess={loadData}
      />
      <BulkAssignShiftModal
        defaultShiftCode={assignModalShift || currentShift.shiftCode}
        isOpen={Boolean(assignModalShift)}
        onClose={() => setAssignModalShift(null)}
        onSuccess={loadData}
      />
      <ShiftReportModal
        shiftCode={reportModalShift}
        isOpen={Boolean(reportModalShift)}
        onClose={() => setReportModalShift(null)}
      />
    </div>
  );
}
