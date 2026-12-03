'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Activity,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Edit3,
  FileEdit,
  Hourglass,
  KeyRound,
  LogIn,
  Power,
  Scale,
  Trash2,
  XCircle,
} from 'lucide-react';
import { apiClient, extractApiError } from '@/lib/api';
import {
  ActivityLogItem,
  ApprovalRequestItem,
  EmployeeDetailData,
  ShiftAssignmentHistoryItem,
  TrolleyEntryItem,
} from '@/types';
import { formatISTDate, formatISTDateTime, formatNumber, formatShiftLabel } from '@/lib/format';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DashboardSkeleton, EmptyState, ErrorState } from '@/components/ui/States';
import {
  AccountStatusModal,
  ChangeShiftModal,
  ResetPasswordModal,
} from '@/components/employees/EmployeeModals';

type ProfileTab = 'overview' | 'entries' | 'shifts' | 'approvals' | 'activity' | 'logins';

export default function EmployeeDetailsPage() {
  const params = useParams<{ id: string }>();
  const employeeIdParam = params?.id;

  const [detail, setDetail] = useState<EmployeeDetailData | null>(null);
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Tab datasets
  const [entries, setEntries] = useState<TrolleyEntryItem[]>([]);
  const [entryStartDate, setEntryStartDate] = useState('');
  const [entryEndDate, setEntryEndDate] = useState('');
  const [entryRoleFilter, setEntryRoleFilter] = useState('ALL');
  const [shiftHistory, setShiftHistory] = useState<ShiftAssignmentHistoryItem[]>([]);
  const [approvalRequests, setApprovalRequests] = useState<ApprovalRequestItem[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogItem[]>([]);
  const [loginLogs, setLoginLogs] = useState<ActivityLogItem[]>([]);
  const [tabLoading, setTabLoading] = useState(false);

  // Modals
  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);

  const loadOverview = useCallback(async () => {
    if (!employeeIdParam) return;
    setErrorMsg(null);
    try {
      const res = await apiClient.get(`/employees/${employeeIdParam}`);
      setDetail(res.data?.data || null);
    } catch (error) {
      setErrorMsg(extractApiError(error, 'Failed to load employee profile.').message);
    } finally {
      setIsLoading(false);
    }
  }, [employeeIdParam]);

  useEffect(() => {
    if (!employeeIdParam) return;
    let active = true;
    apiClient
      .get(`/employees/${employeeIdParam}`)
      .then((res) => {
        if (active) setDetail(res.data?.data || null);
      })
      .catch((error) => {
        if (active) setErrorMsg(extractApiError(error, 'Failed to load employee profile.').message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [employeeIdParam]);

  const loadTabData = useCallback(async () => {
    if (!employeeIdParam) return;
    setTabLoading(true);
    try {
      if (activeTab === 'entries') {
        const res = await apiClient.get(`/employees/${employeeIdParam}/entries`, {
          params: {
            startDate: entryStartDate || undefined,
            endDate: entryEndDate || undefined,
            roleInEntry: entryRoleFilter,
          },
        });
        setEntries(res.data?.data?.entries || []);
      } else if (activeTab === 'shifts') {
        const res = await apiClient.get(`/employees/${employeeIdParam}/shift-history`);
        setShiftHistory(res.data?.data?.history || []);
      } else if (activeTab === 'approvals') {
        const res = await apiClient.get(`/employees/${employeeIdParam}/approval-requests`);
        setApprovalRequests(res.data?.data?.requests || []);
      } else if (activeTab === 'activity') {
        const res = await apiClient.get(`/employees/${employeeIdParam}/activity`);
        setActivityLogs(res.data?.data?.logs || []);
      } else if (activeTab === 'logins') {
        const res = await apiClient.get(`/employees/${employeeIdParam}/activity`, {
          params: { module: 'AUTH' },
        });
        setLoginLogs(res.data?.data?.logs || []);
      }
    } catch {
      // Non-fatal tab fetch error handled cleanly
    } finally {
      setTabLoading(false);
    }
  }, [activeTab, employeeIdParam, entryEndDate, entryRoleFilter, entryStartDate]);

  useEffect(() => {
    if (!employeeIdParam || activeTab === 'overview') return;
    let active = true;
    const run = async () => {
      try {
        if (activeTab === 'entries') {
          const res = await apiClient.get(`/employees/${employeeIdParam}/entries`, {
            params: {
              startDate: entryStartDate || undefined,
              endDate: entryEndDate || undefined,
              roleInEntry: entryRoleFilter,
            },
          });
          if (active) setEntries(res.data?.data?.entries || []);
        } else if (activeTab === 'shifts') {
          const res = await apiClient.get(`/employees/${employeeIdParam}/shift-history`);
          if (active) setShiftHistory(res.data?.data?.history || []);
        } else if (activeTab === 'approvals') {
          const res = await apiClient.get(`/employees/${employeeIdParam}/approval-requests`);
          if (active) setApprovalRequests(res.data?.data?.requests || []);
        } else if (activeTab === 'activity') {
          const res = await apiClient.get(`/employees/${employeeIdParam}/activity`);
          if (active) setActivityLogs(res.data?.data?.logs || []);
        } else if (activeTab === 'logins') {
          const res = await apiClient.get(`/employees/${employeeIdParam}/activity`, {
            params: { module: 'AUTH' },
          });
          if (active) setLoginLogs(res.data?.data?.logs || []);
        }
      } catch {
        // Non-fatal
      } finally {
        if (active) setTabLoading(false);
      }
    };
    run();
    return () => {
      active = false;
    };
  }, [activeTab, employeeIdParam, entryEndDate, entryRoleFilter, entryStartDate]);

  if (isLoading) return <DashboardSkeleton />;
  if (errorMsg || !detail) {
    return (
      <ErrorState
        message={errorMsg || 'Employee profile unavailable.'}
        onRetry={loadOverview}
      />
    );
  }

  const { employee, summary } = detail;
  const initials = employee.fullName
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const tabs: Array<{ key: ProfileTab; label: string }> = [
    { key: 'overview', label: 'Overview' },
    { key: 'entries', label: 'Entry History' },
    { key: 'shifts', label: 'Shift History' },
    { key: 'approvals', label: 'Approval Requests' },
    { key: 'activity', label: 'Activity Logs' },
    { key: 'logins', label: 'Login History' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Back Link */}
      <div className="flex items-center justify-between">
        <Link
          href="/master-admin/employees"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#15803D]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Employee Directory
        </Link>
      </div>

      {/* Profile Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#15803D] text-xl font-bold text-white">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-[#0F172A]">{employee.fullName}</h1>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-[#0F172A]">
                  {employee.employeeId}
                </span>
                <StatusBadge status={employee.status} />
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                {employee.designation} · Login ID:{' '}
                <span className="font-mono font-semibold text-[#0F172A]">@{employee.username}</span>{' '}
                · Assigned Shift:{' '}
                <span className="font-semibold text-[#15803D]">
                  {formatShiftLabel(employee.assignedShift)} (
                  {employee.assignedShiftDetails?.timingLabel || 'IST'})
                </span>
              </p>
              <p className="mt-1 text-[11px] text-[#64748B]">
                Joining Date: {formatISTDate(employee.joiningDate)} · Last Login:{' '}
                {formatISTDateTime(employee.lastLogin)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/master-admin/employees/${employee._id}/edit`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Employee
            </Link>
            <button
              type="button"
              onClick={() => setShiftModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#15803D] bg-white px-3.5 py-2 text-xs font-semibold text-[#15803D] hover:bg-[#DCFCE7]/40 cursor-pointer"
            >
              <CalendarClock className="h-3.5 w-3.5" />
              Change Shift
            </button>
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Reset Password
            </button>
            <button
              type="button"
              onClick={() => setStatusModalOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white cursor-pointer ${
                employee.status === 'ACTIVE'
                  ? 'bg-[#DC2626] hover:bg-red-700'
                  : 'bg-[#15803D] hover:bg-[#14532D]'
              }`}
            >
              <Power className="h-3.5 w-3.5" />
              {employee.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
            </button>
          </div>
        </div>
      </div>

      {/* 9 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard
          title="Total Trolley Entries"
          value={formatNumber(summary.totalTrolleyEntries)}
          subtitle={`${summary.entriesInitiated} initiated · ${summary.weighmentsCompleted} completed`}
          icon={ClipboardList}
        />
        <StatCard
          title="Today's Entries"
          value={formatNumber(summary.todayEntries)}
          subtitle="IST operational day"
          icon={Activity}
        />
        <StatCard
          title="Completed Weighments"
          value={formatNumber(summary.completedWeighments)}
          subtitle="Tare weight finalized"
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          title="Pending Weighments"
          value={formatNumber(summary.pendingWeighments)}
          subtitle="Initiated & open"
          icon={Hourglass}
          tone={summary.pendingWeighments > 0 ? 'warning' : 'default'}
        />
        <StatCard
          title="Total Cane Recorded"
          value={`${formatNumber(summary.totalSugarcaneRecordedQuintals, 2)} Qtl`}
          subtitle="Distinct completed trolleys"
          icon={Scale}
          tone="success"
        />
        <StatCard
          title="Edit Requests"
          value={formatNumber(summary.editRequests)}
          icon={FileEdit}
        />
        <StatCard
          title="Delete Requests"
          value={formatNumber(summary.deleteRequests)}
          icon={Trash2}
          tone={summary.deleteRequests > 0 ? 'warning' : 'default'}
        />
        <StatCard
          title="Approved Requests"
          value={formatNumber(summary.approvedRequests)}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          title="Rejected Requests"
          value={formatNumber(summary.rejectedRequests)}
          icon={XCircle}
          tone={summary.rejectedRequests > 0 ? 'error' : 'default'}
        />
      </div>

      {/* Tabs Container */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        <div className="flex overflow-x-auto border-b border-slate-200 bg-slate-50/60 px-4">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`whitespace-nowrap border-b-2 px-4 py-3 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === tab.key
                  ? 'border-[#15803D] text-[#15803D] bg-white'
                  : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-3 text-xs">
                <h3 className="text-sm font-bold text-[#0F172A]">Personal &amp; Contact Details</h3>
                <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                  <div>
                    <p className="text-[#64748B]">Father&apos;s Name</p>
                    <p className="font-semibold text-[#0F172A]">{employee.fathersName || '—'}</p>
                  </div>
                  <div>
                    <p className="text-[#64748B]">Mobile Number</p>
                    <p className="font-semibold text-[#0F172A]">{employee.mobile || '—'}</p>
                  </div>
                  <div>
                    <p className="text-[#64748B]">Alternate Mobile</p>
                    <p className="font-semibold text-[#0F172A]">{employee.alternateMobile || '—'}</p>
                  </div>
                  <div>
                    <p className="text-[#64748B]">Email Address</p>
                    <p className="font-semibold text-[#0F172A]">{employee.email || '—'}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-[#64748B]">Location / Address</p>
                    <p className="font-semibold text-[#0F172A]">
                      {[employee.address, employee.villageCity, employee.district, employee.state]
                        .filter(Boolean)
                        .join(', ') || '—'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <h3 className="text-sm font-bold text-[#0F172A]">Employment &amp; Security State</h3>
                <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                  <div>
                    <p className="text-[#64748B]">Role</p>
                    <p className="font-semibold text-[#0F172A]">{employee.role}</p>
                  </div>
                  <div>
                    <p className="text-[#64748B]">Must Change Password</p>
                    <p className="font-semibold text-[#0F172A]">
                      {employee.mustChangePassword ? 'Yes (Pending)' : 'No'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#64748B]">Last Password Reset</p>
                    <p className="font-semibold text-[#0F172A]">
                      {formatISTDateTime(employee.passwordResetAt)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#64748B]">Account Status Reason</p>
                    <p className="font-semibold text-[#0F172A]">
                      {employee.statusReason || 'Active Standing'}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-[#64748B]">Remarks</p>
                    <p className="font-semibold text-[#0F172A]">{employee.remarks || '—'}</p>
                  </div>
                </div>

                {employee.scheduledAssignment && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                    <strong>Upcoming Scheduled Shift:</strong>{' '}
                    {formatShiftLabel(employee.scheduledAssignment.newShiftCode)} effective{' '}
                    {formatISTDateTime(employee.scheduledAssignment.effectiveFrom)} (
                    {employee.scheduledAssignment.reason})
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'entries' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                    From Date
                  </label>
                  <input
                    type="date"
                    value={entryStartDate}
                    onChange={(e) => setEntryStartDate(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                    To Date
                  </label>
                  <input
                    type="date"
                    value={entryEndDate}
                    onChange={(e) => setEntryEndDate(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                    Operator Role in Entry
                  </label>
                  <select
                    value={entryRoleFilter}
                    onChange={(e) => setEntryRoleFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  >
                    <option value="ALL">All (Initiated or Completed)</option>
                    <option value="INITIATED">Initiated Loaded Weight Only</option>
                    <option value="COMPLETED">Completed Tare Weight Only</option>
                  </select>
                </div>
              </div>

              {tabLoading ? (
                <p className="text-xs text-[#64748B]">Loading trolley entries...</p>
              ) : entries.length === 0 ? (
                <EmptyState title="No trolley entries found for this employee" />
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
                        <th className="px-3 py-2.5">Entry Date (IST)</th>
                        <th className="px-3 py-2.5">Entry Shift</th>
                        <th className="px-3 py-2.5">Involvement</th>
                        <th className="px-3 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {entries.map((entry) => (
                        <tr key={entry._id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-2.5 font-semibold text-[#0F172A]">
                            {entry.receiptNumber}
                          </td>
                          <td className="px-3 py-2.5">
                            {entry.farmerName} ({entry.farmerIdCode})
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
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            {formatISTDateTime(entry.loadedAt)}
                          </td>
                          <td className="px-3 py-2.5">
                            <StatusBadge status={entry.shiftCode} />
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex flex-wrap gap-1">
                              {entry.initiatedByThisEmployee && (
                                <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-800">
                                  Initiated
                                </span>
                              )}
                              {entry.completedByThisEmployee && (
                                <span className="rounded bg-[#DCFCE7] px-1.5 py-0.5 text-[10px] font-semibold text-[#14532D]">
                                  Completed
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <StatusBadge status={entry.weighmentStatus} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'shifts' && (
            <div>
              {tabLoading ? (
                <p className="text-xs text-[#64748B]">Loading shift history...</p>
              ) : shiftHistory.length === 0 ? (
                <EmptyState title="No shift assignment history recorded" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-[#64748B]">
                        <th className="px-3 py-2.5">Previous Shift</th>
                        <th className="px-3 py-2.5">Assigned Shift</th>
                        <th className="px-3 py-2.5">Effective From (IST)</th>
                        <th className="px-3 py-2.5">Effective To (IST)</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5">Reason</th>
                        <th className="px-3 py-2.5">Assigned By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {shiftHistory.map((item) => (
                        <tr key={item._id}>
                          <td className="px-3 py-2.5">
                            {item.previousShiftCode ? (
                              <StatusBadge status={item.previousShiftCode} />
                            ) : (
                              'Initial'
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <StatusBadge status={item.newShiftCode} />
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            {formatISTDateTime(item.effectiveFrom)}
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            {item.effectiveTo ? formatISTDateTime(item.effectiveTo) : 'Ongoing'}
                          </td>
                          <td className="px-3 py-2.5">
                            <StatusBadge status={item.status} />
                          </td>
                          <td className="px-3 py-2.5 text-[#64748B]">{item.reason || '—'}</td>
                          <td className="px-3 py-2.5">{item.assignedBy?.fullName || 'System'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'approvals' && (
            <div>
              {tabLoading ? (
                <p className="text-xs text-[#64748B]">Loading approval requests...</p>
              ) : approvalRequests.length === 0 ? (
                <EmptyState title="No approval requests submitted by this employee" />
              ) : (
                <div className="space-y-3">
                  {approvalRequests.map((req) => (
                    <div
                      key={req._id}
                      className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#0F172A]">{req.requestNumber}</span>
                          <StatusBadge status={req.requestType} />
                          <span className="font-medium text-[#64748B]">
                            Receipt: {req.receiptNumber}
                          </span>
                        </div>
                        <StatusBadge status={req.status} />
                      </div>
                      <p className="mt-2 text-[#0F172A]">{req.reason}</p>
                      <p className="mt-1 text-[11px] text-[#64748B]">
                        Submitted: {formatISTDateTime(req.createdAt)}
                        {req.reviewedAt && ` · Reviewed: ${formatISTDateTime(req.reviewedAt)}`}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'activity' && (
            <div>
              {tabLoading ? (
                <p className="text-xs text-[#64748B]">Loading activity logs...</p>
              ) : activityLogs.length === 0 ? (
                <EmptyState title="No activity logs found" />
              ) : (
                <div className="space-y-2.5">
                  {activityLogs.map((log) => (
                    <div
                      key={log._id}
                      className="flex flex-col justify-between gap-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs sm:flex-row sm:items-center"
                    >
                      <div>
                        <span className="mr-2 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-[#0F172A]">
                          {log.module}
                        </span>
                        <span className="font-semibold text-[#0F172A]">{log.action}:</span>{' '}
                        <span className="text-[#64748B]">{log.description}</span>
                      </div>
                      <span className="shrink-0 text-[11px] text-[#64748B]">
                        {formatISTDateTime(log.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'logins' && (
            <div>
              {tabLoading ? (
                <p className="text-xs text-[#64748B]">Loading authentication history...</p>
              ) : loginLogs.length === 0 ? (
                <EmptyState title="No login history recorded yet" />
              ) : (
                <div className="space-y-2.5">
                  {loginLogs.map((log) => (
                    <div
                      key={log._id}
                      className="flex flex-col justify-between gap-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-2">
                        <LogIn className="h-3.5 w-3.5 text-[#15803D]" />
                        <span className="font-semibold text-[#0F172A]">{log.action}</span>
                        <span className="text-[#64748B]">{log.description}</span>
                      </div>
                      <span className="text-[11px] text-[#64748B]">
                        {formatISTDateTime(log.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <ChangeShiftModal
        employee={employee}
        isOpen={shiftModalOpen}
        onClose={() => setShiftModalOpen(false)}
        onSuccess={() => {
          loadOverview();
          if (activeTab === 'shifts') loadTabData();
        }}
      />
      <ResetPasswordModal
        employee={employee}
        isOpen={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        onSuccess={loadOverview}
      />
      <AccountStatusModal
        employee={employee}
        targetStatus={employee.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'}
        isOpen={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        onSuccess={loadOverview}
      />
    </div>
  );
}
