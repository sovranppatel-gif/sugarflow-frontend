'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRightLeft,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileEdit,
  Hourglass,
  Printer,
  RefreshCw,
  Scale,
  Search,
  Timer,
  Truck,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { apiClient, extractApiError } from '@/lib/api';
import { EmployeeDashboardData } from '@/types';
import { formatISTDateTime, formatNumber, formatShiftLabel } from '@/lib/format';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DashboardSkeleton, EmptyState, ErrorState } from '@/components/ui/States';

export default function EmployeeDashboardPage() {
  const [data, setData] = useState<EmployeeDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDashboard = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setIsLoading(true);
    }
    setErrorMsg(null);
    try {
      const response = await apiClient.get('/dashboard/employee');
      setData(response.data?.data || null);
    } catch (error) {
      const parsed = extractApiError(error, 'Failed to fetch Employee dashboard.');
      setErrorMsg(parsed.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiClient
      .get('/dashboard/employee')
      .then((response) => {
        if (active) setData(response.data?.data || null);
      })
      .catch((error) => {
        if (!active) return;
        const parsed = extractApiError(error, 'Failed to fetch Employee dashboard.');
        setErrorMsg(parsed.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (errorMsg || !data) {
    return (
      <ErrorState
        message={errorMsg || 'Employee dashboard data unavailable.'}
        onRetry={() => loadDashboard(true)}
      />
    );
  }

  const {
    employee,
    currentShift,
    activeSeason,
    summary,
    myRecentEntries,
    pendingWeighmentQueue,
    previousShiftPendingEntries = [],
    myRecentRequests,
    recentlyRegisteredFarmers = [],
    recentFarmerActivity = [],
  } = data;

  const pendingApprovalsTotal =
    summary.myPendingApprovalRequests ??
    summary.pendingEditRequests + summary.pendingDeleteRequests;

  return (
    <div className="space-y-6">
      {/* Welcome & Shift Status Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#15803D]">
                Welcome back to SugarFlow Weighbridge Desk
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-[#0F172A]">{employee.fullName}</h1>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-[#0F172A]">
                  {employee.employeeId}
                </span>
                {activeSeason && (
                  <span className="rounded-md bg-[#DCFCE7] px-2 py-0.5 text-xs font-semibold text-[#14532D]">
                    {activeSeason.seasonCode}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-[#64748B]">{employee.designation}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Assigned Shift
              </p>
              <p className="mt-0.5 text-xs font-bold text-[#0F172A]">
                {formatShiftLabel(employee.assignedShift)} ·{' '}
                {employee.assignedShiftDetails?.timingLabel || 'IST'}
              </p>
            </div>
            <div className="rounded-lg border border-[#15803D]/25 bg-[#DCFCE7]/50 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#14532D]">
                Current Operational Shift
              </p>
              <p className="mt-0.5 text-xs font-bold text-[#14532D]">
                {currentShift.shiftName} · {currentShift.timingLabel}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Shift Remaining
                </p>
                <button
                  type="button"
                  onClick={() => loadDashboard(true)}
                  className="text-[#15803D] hover:text-[#14532D] cursor-pointer"
                  title="Refresh Dashboard"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A] tabular-nums">
                <Timer className="h-3.5 w-3.5 text-[#15803D]" />
                {currentShift.remainingLabel || 'Active'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Fast Data-Entry Quick Actions */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#64748B]">
          Quick Weighbridge &amp; Farmer Desk Actions
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/employee/register-farmer"
            className="flex items-center gap-3 rounded-xl border border-[#15803D]/25 bg-[#DCFCE7]/40 px-4 py-3 text-xs font-semibold text-[#14532D] hover:bg-[#DCFCE7] transition-colors"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#15803D] shadow-2xs">
              <UserPlus className="h-4 w-4" />
            </span>
            <span>Register New Farmer</span>
          </Link>
          <Link
            href="/employee/search-farmer"
            className="flex items-center gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs font-semibold text-[#0F172A] hover:border-[#15803D]/40 transition-colors"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#15803D] ring-1 ring-slate-200">
              <Search className="h-4 w-4" />
            </span>
            <span>Search Existing Farmer</span>
          </Link>
          <Link
            href="/employee/weight-entry"
            className="flex items-center gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs font-semibold text-[#0F172A] hover:border-[#15803D]/40 transition-colors"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#15803D] ring-1 ring-slate-200">
              <Truck className="h-4 w-4" />
            </span>
            <span>Add Loaded Weight</span>
          </Link>
          <Link
            href="/employee/pending-weighment"
            className="flex items-center gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs font-semibold text-[#0F172A] hover:border-[#15803D]/40 transition-colors"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#15803D] ring-1 ring-slate-200">
              <Scale className="h-4 w-4" />
            </span>
            <span>Add Empty Weight</span>
          </Link>
          <Link
            href="/employee/shift-summary"
            className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs font-semibold text-amber-900 hover:bg-amber-100/70 transition-colors"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#F59E0B] ring-1 ring-amber-200">
              <Clock className="h-4 w-4" />
            </span>
            <span>Shift Summary</span>
          </Link>
          <Link
            href="/employee/receipts"
            className="flex items-center gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs font-semibold text-[#0F172A] hover:border-[#15803D]/40 transition-colors"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#15803D] ring-1 ring-slate-200">
              <Printer className="h-4 w-4" />
            </span>
            <span>Print Receipt</span>
          </Link>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Today's Entries"
          value={formatNumber(summary.todayEntries)}
          subtitle={`${formatNumber(summary.currentShiftEntries ?? 0)} in current shift · ${formatNumber(summary.myLoadedEntries ?? 0)} loaded total`}
          icon={ClipboardList}
        />
        <StatCard
          title="Completed Weighments"
          value={formatNumber(summary.myCompletedWeighments ?? summary.completedWeighments)}
          subtitle="Loaded & empty finalized"
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          title="Pending Weighments"
          value={formatNumber(summary.pendingWeighments)}
          subtitle={`${summary.previousShiftPendingCount ?? previousShiftPendingEntries.length} from previous shifts`}
          icon={Hourglass}
          tone={summary.pendingWeighments > 0 ? 'warning' : 'success'}
        />
        <StatCard
          title="Total Cane Recorded"
          value={`${formatNumber(summary.totalSugarcaneRecordedQuintals, 2)} Qtl`}
          subtitle="Distinct completed trolleys"
          icon={Scale}
          tone="success"
        />
        <StatCard
          title="Farmers Registered"
          value={formatNumber(summary.farmersRegisteredByCurrentEmployee ?? 0)}
          subtitle="Registered by your account"
          icon={Users}
        />
        <StatCard
          title="My Pending Approvals"
          value={formatNumber(pendingApprovalsTotal)}
          subtitle={`${summary.pendingEditRequests} edit · ${summary.pendingDeleteRequests} delete`}
          icon={FileEdit}
          tone={pendingApprovalsTotal > 0 ? 'warning' : 'default'}
        />
      </div>

      {/* Pending Entries from Previous Shifts (Handover Section) */}
      <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-[#F59E0B]">
              <ArrowRightLeft className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">
                Pending Entries from Previous Shifts (Shift Handover)
              </h2>
              <p className="text-xs text-[#64748B]">
                Loaded trolleys from earlier shifts waiting for empty tare weight completion in{' '}
                <strong>{currentShift.shiftName}</strong>
              </p>
            </div>
          </div>
          <Link
            href="/employee/shift-summary"
            className="text-xs font-semibold text-[#15803D] hover:underline"
          >
            Open Shift Summary →
          </Link>
        </div>

        {previousShiftPendingEntries.length === 0 ? (
          <EmptyState
            title="No pending entries carried over from previous shifts"
            description="All previous-shift loaded trolleys have completed tare weighment."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-amber-50/50 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="px-3 py-2.5">Receipt No</th>
                  <th className="px-3 py-2.5">Farmer</th>
                  <th className="px-3 py-2.5">Tractor No</th>
                  <th className="px-3 py-2.5 text-right">Loaded Weight</th>
                  <th className="px-3 py-2.5">Created By</th>
                  <th className="px-3 py-2.5">Original Shift</th>
                  <th className="px-3 py-2.5">Loaded At (IST)</th>
                  <th className="px-3 py-2.5 text-right">Pending Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previousShiftPendingEntries.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-bold text-[#0F172A]">
                      {item.receiptNumber}
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-[#0F172A]">{item.farmerName}</p>
                      <p className="text-[11px] text-[#64748B]">{item.farmerIdCode}</p>
                    </td>
                    <td className="px-3 py-2.5">{item.vehicleNumber}</td>
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                      {formatNumber(item.loadedWeightKg)} Kg
                    </td>
                    <td className="px-3 py-2.5">
                      {item.recordedBy?.fullName || 'Operator'}{' '}
                      <span className="text-[#64748B]">({item.recordedBy?.employeeId})</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={item.originalShiftCode || item.shiftCode} />
                    </td>
                    <td className="px-3 py-2.5 text-[#64748B] whitespace-nowrap">
                      {formatISTDateTime(item.loadedAt)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-[#F59E0B] tabular-nums">
                      {item.pendingDurationLabel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* All Open Pending Weighment Queue + My Requests */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">
                All Open Pending Weighments
              </h2>
              <p className="text-xs text-[#64748B]">
                Active mill queue across all shifts
              </p>
            </div>
            <Link
              href="/employee/pending-weighment"
              className="text-xs font-semibold text-[#15803D] hover:underline"
            >
              Open Queue →
            </Link>
          </div>

          {pendingWeighmentQueue.length === 0 ? (
            <EmptyState title="No pending weighments" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-[#64748B]">
                    <th className="px-3 py-2.5">Receipt No</th>
                    <th className="px-3 py-2.5">Farmer</th>
                    <th className="px-3 py-2.5">Vehicle</th>
                    <th className="px-3 py-2.5">Shift</th>
                    <th className="px-3 py-2.5 text-right">Loaded (Kg)</th>
                    <th className="px-3 py-2.5">Loaded At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingWeighmentQueue.slice(0, 6).map((item) => (
                    <tr key={item._id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 font-semibold text-[#15803D]">
                        <Link
                          href={`/employee/weight-entry?tab=complete&entryId=${item._id}`}
                          className="font-mono hover:underline"
                          title="Complete empty weighment"
                        >
                          {item.receiptNumber}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-[#0F172A]">{item.farmerName}</p>
                        <p className="text-[11px] text-[#64748B]">{item.farmerIdCode}</p>
                      </td>
                      <td className="px-3 py-2.5">{item.vehicleNumber}</td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={item.shiftCode} />
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                        {formatNumber(item.loadedWeightKg)}
                      </td>
                      <td className="px-3 py-2.5 text-[#64748B] whitespace-nowrap">
                        {formatISTDateTime(item.loadedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">My Receipt Requests</h2>
              <p className="text-xs text-[#64748B]">
                Edit &amp; deletion requests sent to Master Admin
              </p>
            </div>
            <Link
              href="/employee/my-requests"
              className="text-xs font-semibold text-[#15803D] hover:underline"
            >
              View All →
            </Link>
          </div>

          {myRecentRequests.length === 0 ? (
            <EmptyState
              title="No requests submitted"
              description="Saved receipts cannot be edited directly; submit an approval request when corrections are needed."
            />
          ) : (
            <div className="space-y-3">
              {myRecentRequests.map((req) => (
                <div
                  key={req._id}
                  className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#0F172A]">
                        {req.requestNumber}
                      </span>
                      <StatusBadge status={req.requestType} />
                    </div>
                    <StatusBadge status={req.status} />
                  </div>
                  <p className="mt-1.5 text-xs font-medium text-[#0F172A]">
                    Receipt: {req.receiptNumber}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B] line-clamp-2">{req.reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* My Recent Weighment Entries */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#15803D]" />
            <h2 className="text-sm font-bold text-[#0F172A]">My Recent Weighment Entries</h2>
          </div>
          <Link
            href="/employee/my-entries"
            className="text-xs font-semibold text-[#15803D] hover:underline"
          >
            All My Entries →
          </Link>
        </div>

        {myRecentEntries.length === 0 ? (
          <EmptyState title="No weighment entries recorded by you yet" />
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
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Recorded At (IST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myRecentEntries.map((entry) => (
                  <tr key={entry._id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-semibold text-[#15803D]">
                      <Link
                        href={`/employee/receipts/${entry._id}`}
                        className="font-mono hover:underline"
                      >
                        {entry.receiptNumber}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-[#0F172A]">{entry.farmerName}</p>
                      <p className="text-[11px] text-[#64748B]">{entry.farmerIdCode}</p>
                    </td>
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
                      <StatusBadge status={entry.weighmentStatus} />
                    </td>
                    <td className="px-3 py-2.5 text-[#64748B] whitespace-nowrap">
                      {formatISTDateTime(entry.loadedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recently Registered Farmers & Recent Farmer Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#15803D]" />
              <h2 className="text-sm font-bold text-[#0F172A]">Recently Registered Farmers</h2>
            </div>
            <Link
              href="/employee/search-farmer"
              className="text-xs font-semibold text-[#15803D] hover:underline"
            >
              Search Farmers →
            </Link>
          </div>
          {recentlyRegisteredFarmers.length === 0 ? (
            <EmptyState title="No farmers registered yet" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-[#64748B]">
                    <th className="px-3 py-2">Farmer ID</th>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Village</th>
                    <th className="px-3 py-2">Bank Status</th>
                    <th className="px-3 py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentlyRegisteredFarmers.map((f) => (
                    <tr key={f._id}>
                      <td className="px-3 py-2 font-mono font-bold text-[#15803D]">{f.farmerId}</td>
                      <td className="px-3 py-2 font-medium text-[#0F172A]">{f.fullName}</td>
                      <td className="px-3 py-2 text-[#64748B]">{f.village}</td>
                      <td className="px-3 py-2">
                        <StatusBadge status={f.bankDetailsStatus} />
                      </td>
                      <td className="px-3 py-2">
                        <Link
                          href={`/employee/farmers/${f._id}`}
                          className="font-semibold text-[#15803D] hover:underline"
                        >
                          Profile
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#15803D]" />
            <h2 className="text-sm font-bold text-[#0F172A]">Recent Farmer Activity</h2>
          </div>
          {recentFarmerActivity.length === 0 ? (
            <EmptyState title="No recent farmer activity" />
          ) : (
            <div className="space-y-2.5">
              {recentFarmerActivity.map((log) => (
                <div
                  key={log._id}
                  className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3 text-xs"
                >
                  <p className="font-semibold text-[#0F172A]">{log.description}</p>
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    {log.action} · {formatISTDateTime(log.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
