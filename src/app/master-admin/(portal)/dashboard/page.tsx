'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  CheckSquare,
  Clock,
  CreditCard,
  Hourglass,
  IndianRupee,
  PlusCircle,
  RefreshCw,
  Scale,
  Truck,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiClient, extractApiError } from '@/lib/api';
import { AdminDashboardData } from '@/types';
import { formatINR, formatISTDate, formatISTDateTime, formatNumber, formatShiftLabel } from '@/lib/format';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DashboardSkeleton, EmptyState, ErrorState } from '@/components/ui/States';

export default function MasterAdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDashboard = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setIsLoading(true);
    }
    setErrorMsg(null);
    try {
      const response = await apiClient.get('/dashboard/admin');
      setData(response.data?.data || null);
    } catch (error) {
      const parsed = extractApiError(error, 'Failed to fetch Master Admin dashboard.');
      setErrorMsg(parsed.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiClient
      .get('/dashboard/admin')
      .then((response) => {
        if (active) setData(response.data?.data || null);
      })
      .catch((error) => {
        if (!active) return;
        const parsed = extractApiError(error, 'Failed to fetch Master Admin dashboard.');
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
        message={errorMsg || 'Dashboard metrics unavailable.'}
        onRetry={() => loadDashboard(true)}
      />
    );
  }

  const {
    summary,
    activeSeason,
    activeRate,
    currentShift,
    dailyProcurementChart,
    paymentOverviewChart,
    shiftWiseSummary,
    recentTrolleyEntries,
    recentFarmerPayments,
    pendingApprovalsList,
    recentActivityLogs,
  } = data;

  return (
    <div className="space-y-6">
      {/* Top Banner + Quick Actions */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-[#0F172A]">
              Master Admin Operations Dashboard
            </h1>
            {activeSeason && (
              <span className="rounded-md bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-semibold text-[#14532D]">
                {activeSeason.seasonCode} · {activeSeason.status}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            Live MongoDB overview · Active Rate:{' '}
            <span className="font-semibold text-[#0F172A]">
              {activeRate ? `${formatINR(activeRate.ratePerQuintal)} / Quintal` : 'Not Set'}
            </span>{' '}
            · Current Shift:{' '}
            <span className="font-semibold text-[#15803D]">
              {currentShift.shiftName} ({currentShift.timingLabel})
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/master-admin/farmers/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#14532D] transition-colors"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Register Farmer
          </Link>
          <Link
            href="/master-admin/weight-entry"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#15803D] bg-white px-3.5 py-2 text-xs font-semibold text-[#15803D] hover:bg-[#DCFCE7]/50 transition-colors"
          >
            <Scale className="h-3.5 w-3.5" />
            New Weight Entry
          </Link>
          <Link
            href="/master-admin/payments"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 transition-colors"
          >
            <PlusCircle className="h-3.5 w-3.5 text-[#15803D]" />
            Add Payment
          </Link>
          <Link
            href="/master-admin/employees/new"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 transition-colors"
          >
            <UserCheck className="h-3.5 w-3.5 text-[#15803D]" />
            Add Employee
          </Link>
          <button
            type="button"
            onClick={() => loadDashboard(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            title="Refresh Dashboard"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 10 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard
          title="Total Registered Farmers"
          value={formatNumber(summary.totalRegisteredFarmers)}
          subtitle={`${formatNumber(summary.farmersRegisteredToday ?? 0)} registered today (IST)`}
          icon={Users}
        />
        <StatCard
          title="Today's Weighments"
          value={formatNumber(summary.todayLoadedEntries ?? summary.todayTrolleyEntries)}
          subtitle={`${formatNumber(summary.todayCompletedWeighments ?? 0)} completed · ${formatNumber(summary.totalTrolleys ?? 0)} total`}
          icon={Truck}
        />
        <StatCard
          title="Pending Weighment"
          value={formatNumber(summary.pendingWeighment)}
          subtitle="Awaiting empty trolley weight"
          icon={Hourglass}
          tone={summary.pendingWeighment > 0 ? 'warning' : 'success'}
        />
        <StatCard
          title="Today's Sugarcane Purchase"
          value={`${formatNumber(summary.todaySugarcanePurchaseQuintals, 2)} Qtl`}
          subtitle="Completed net weight today"
          icon={Scale}
          tone="success"
        />
        <StatCard
          title="Season Sugarcane Purchase"
          value={`${formatNumber(summary.totalSeasonSugarcanePurchaseQuintals, 2)} Qtl`}
          subtitle={activeSeason?.seasonCode || 'Active Season'}
          icon={Scale}
        />
        <StatCard
          title="Total Purchase Amount"
          value={formatINR(summary.totalPurchaseAmount)}
          subtitle="Cumulative season value"
          icon={IndianRupee}
        />
        <StatCard
          title="Total Payment Done"
          value={formatINR(summary.totalPaymentDone)}
          subtitle="Disbursed to farmers"
          icon={CreditCard}
          tone="success"
        />
        <StatCard
          title="Total Pending Payment"
          value={formatINR(summary.totalPendingPayment)}
          subtitle="Net farmer balance due"
          icon={Wallet}
          tone={summary.totalPendingPayment > 0 ? 'warning' : 'success'}
        />
        <StatCard
          title="Active Employees"
          value={formatNumber(summary.activeEmployees)}
          subtitle="Across Shifts A, B & C"
          icon={UserCheck}
        />
        <StatCard
          title="Pending Approval Requests"
          value={formatNumber(summary.pendingApprovalRequests)}
          subtitle="Edit & delete requests"
          icon={CheckSquare}
          tone={summary.pendingApprovalRequests > 0 ? 'warning' : 'default'}
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Daily Sugarcane Procurement Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">
                Daily Sugarcane Procurement (Last 7 Days)
              </h2>
              <p className="text-xs text-[#64748B]">
                Net crushed cane weight in Quintals (Asia/Kolkata IST)
              </p>
            </div>
            <span className="rounded-md bg-[#DCFCE7] px-2.5 py-1 text-[11px] font-semibold text-[#14532D]">
              Quintals (Qtl)
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyProcurementChart} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    borderColor: '#E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="quintals" name="Net Quintals" fill="#15803D" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payment Overview Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">Payment Overview</h2>
              <p className="text-xs text-[#64748B]">
                Season disbursement vs pending balance
              </p>
            </div>
            <Link
              href="/master-admin/payments"
              className="text-xs font-semibold text-[#15803D] hover:underline"
            >
              View Payments →
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={paymentOverviewChart} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => formatINR(Number(value ?? 0))}
                  contentStyle={{
                    borderRadius: '8px',
                    borderColor: '#E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="amount" name="Amount (INR)" radius={[6, 6, 0, 0]} barSize={56}>
                  {paymentOverviewChart.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Shift-wise Entry Summary */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#15803D]" />
            <h2 className="text-sm font-bold text-[#0F172A]">Shift-wise Entry Summary</h2>
          </div>
          <Link
            href="/master-admin/shifts"
            className="text-xs font-semibold text-[#15803D] hover:underline"
          >
            Configure Shifts →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {shiftWiseSummary.map((shift) => {
            const isCurrent = shift.shiftCode === currentShift.shiftCode;
            return (
              <div
                key={shift.shiftCode}
                className={`rounded-xl border p-4 ${
                  isCurrent
                    ? 'border-[#15803D] bg-[#DCFCE7]/30'
                    : 'border-slate-200 bg-[#F8FAFC]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#0F172A]">{shift.shiftName}</span>
                    {shift.isOvernight && (
                      <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                        Overnight
                      </span>
                    )}
                  </div>
                  {isCurrent && (
                    <span className="rounded-full bg-[#15803D] px-2 py-0.5 text-[10px] font-semibold text-white">
                      Active Now
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-[#64748B]">{shift.timingLabel} (IST)</p>
                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-200/80 pt-3 text-center">
                  <div>
                    <p className="text-[11px] text-[#64748B]">Entries</p>
                    <p className="text-sm font-bold text-[#0F172A] tabular-nums">
                      {shift.totalEntries}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#64748B]">Pending</p>
                    <p className="text-sm font-bold text-[#F59E0B] tabular-nums">
                      {shift.pendingEntries}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#64748B]">Quintals</p>
                    <p className="text-sm font-bold text-[#15803D] tabular-nums">
                      {formatNumber(shift.totalQuintals, 1)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Trolley Entries Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#0F172A]">Recent Trolley Entries</h2>
            <p className="text-xs text-[#64748B]">
              Latest weighbridge receipts (synthetic demo procurement dataset)
            </p>
          </div>
          <Link
            href="/master-admin/receipts"
            className="text-xs font-semibold text-[#15803D] hover:underline"
          >
            All Receipts →
          </Link>
        </div>

        {recentTrolleyEntries.length === 0 ? (
          <EmptyState title="No trolley entries found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="px-3 py-2.5">Receipt No</th>
                  <th className="px-3 py-2.5">Farmer</th>
                  <th className="px-3 py-2.5">Vehicle</th>
                  <th className="px-3 py-2.5">Shift</th>
                  <th className="px-3 py-2.5 text-right">Loaded (Kg)</th>
                  <th className="px-3 py-2.5 text-right">Empty (Kg)</th>
                  <th className="px-3 py-2.5 text-right">Net (Qtl)</th>
                  <th className="px-3 py-2.5 text-right">Amount</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Loaded At (IST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentTrolleyEntries.map((entry) => (
                  <tr key={entry._id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-semibold text-[#15803D]">
                      <Link
                        href={`/master-admin/receipts/${entry._id}`}
                        className="font-mono hover:underline"
                      >
                        {entry.receiptNumber}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-[#0F172A]">{entry.farmerName}</p>
                      <p className="text-[11px] text-[#64748B]">{entry.farmerIdCode}</p>
                    </td>
                    <td className="px-3 py-2.5 text-[#0F172A]">{entry.vehicleNumber}</td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={entry.shiftCode} />
                    </td>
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
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                      {entry.weighmentStatus === 'COMPLETED'
                        ? formatINR(entry.purchaseAmount || 0)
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

      {/* Bottom Grid: Recent Farmer Payments + Pending Approval Requests */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Farmer Payments Table */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">Recent Farmer Payments</h2>
              <p className="text-xs text-[#64748B]">
                Disbursements with masked bank account details
              </p>
            </div>
            <Link
              href="/master-admin/payments"
              className="text-xs font-semibold text-[#15803D] hover:underline"
            >
              Manage Payments →
            </Link>
          </div>

          {recentFarmerPayments.length === 0 ? (
            <EmptyState title="No payments recorded yet" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    <th className="px-3 py-2.5">Payment ID</th>
                    <th className="px-3 py-2.5">Farmer</th>
                    <th className="px-3 py-2.5">Bank Account</th>
                    <th className="px-3 py-2.5">Reference</th>
                    <th className="px-3 py-2.5 text-right">Amount</th>
                    <th className="px-3 py-2.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentFarmerPayments.map((pay) => (
                    <tr key={pay._id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 font-semibold text-[#0F172A]">
                        {pay.paymentNumber}
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-[#0F172A]">{pay.farmerName}</p>
                        <p className="text-[11px] text-[#64748B]">{pay.farmerIdCode}</p>
                      </td>
                      <td className="px-3 py-2.5 text-[#64748B]">
                        {pay.farmer?.bankAccountMasked || 'XXXX'}
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="font-mono text-[11px] text-[#0F172A]">
                          {pay.transactionReference}
                        </p>
                        <p className="text-[10px] text-[#64748B]">{pay.paymentMode}</p>
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-[#15803D] tabular-nums">
                        {formatINR(pay.amount)}
                      </td>
                      <td className="px-3 py-2.5 text-[#64748B] whitespace-nowrap">
                        {formatISTDate(pay.paymentDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pending Approval Requests */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">Pending Approval Requests</h2>
              <p className="text-xs text-[#64748B]">
                Employee edit &amp; deletion requests awaiting review
              </p>
            </div>
            <Link
              href="/master-admin/approvals"
              className="text-xs font-semibold text-[#15803D] hover:underline"
            >
              Review Queue →
            </Link>
          </div>

          {pendingApprovalsList.length === 0 ? (
            <EmptyState
              title="No pending approval requests"
              description="All receipt edit or delete requests have been processed."
            />
          ) : (
            <div className="space-y-3">
              {pendingApprovalsList.map((req) => (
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
                    Receipt: {req.receiptNumber} · By{' '}
                    {req.requestedBy?.fullName || 'Employee'} (
                    {formatShiftLabel(req.requestedByShift)})
                  </p>
                  <p className="mt-1 text-xs text-[#64748B] line-clamp-2">{req.reason}</p>
                </div>
              ))}
            </div>
          )}

          {/* Compact Activity Feed */}
          <div className="mt-5 border-t border-slate-200 pt-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                <Activity className="h-3.5 w-3.5 text-[#15803D]" />
                Recent System Activity
              </span>
              <Link
                href="/master-admin/activity-logs"
                className="text-[11px] font-semibold text-[#15803D] hover:underline"
              >
                All Logs →
              </Link>
            </div>
            <div className="space-y-2">
              {recentActivityLogs.slice(0, 4).map((log) => (
                <div
                  key={log._id}
                  className="flex items-start justify-between gap-2 text-[11px]"
                >
                  <span className="text-[#0F172A] line-clamp-1">{log.description}</span>
                  <span className="shrink-0 text-[#64748B]">
                    {formatISTDateTime(log.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
