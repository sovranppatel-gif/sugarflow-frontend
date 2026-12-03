'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Edit3,
  Eye,
  KeyRound,
  Power,
  RefreshCw,
  Search,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient, extractApiError } from '@/lib/api';
import { EmployeeListItem, EmployeeStatsData } from '@/types';
import { formatISTDate, formatISTDateTime, formatShiftLabel } from '@/lib/format';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState, ErrorState } from '@/components/ui/States';
import {
  AccountStatusModal,
  ChangeShiftModal,
  ResetPasswordModal,
} from '@/components/employees/EmployeeModals';

const DESIGNATIONS = [
  'ALL',
  'Entry Operator',
  'Weighment Operator',
  'Data Entry Operator',
  'Supervisor',
  'Accountant',
  'Other',
];

export default function AdminEmployeesPage() {
  const [stats, setStats] = useState<EmployeeStatsData | null>(null);
  const [employees, setEmployees] = useState<EmployeeListItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [shiftFilter, setShiftFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [designationFilter, setDesignationFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('employeeId');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Action modal state
  const [shiftModalEmp, setShiftModalEmp] = useState<EmployeeListItem | null>(null);
  const [resetPwdEmp, setResetPwdEmp] = useState<EmployeeListItem | null>(null);
  const [statusModalState, setStatusModalState] = useState<{
    employee: EmployeeListItem | null;
    targetStatus: 'ACTIVE' | 'INACTIVE';
  }>({ employee: null, targetStatus: 'INACTIVE' });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchData = useCallback(async () => {
    setErrorMsg(null);
    try {
      const [statsRes, listRes] = await Promise.all([
        apiClient.get('/employees/stats'),
        apiClient.get('/employees', {
          params: {
            page,
            limit: 10,
            search: debouncedSearch,
            shift: shiftFilter,
            status: statusFilter,
            designation: designationFilter,
            sortBy,
            sortOrder,
          },
        }),
      ]);
      setStats(statsRes.data?.data || null);
      setEmployees(listRes.data?.data?.employees || []);
      setTotalPages(listRes.data?.data?.pagination?.totalPages || 1);
      setTotalCount(listRes.data?.data?.pagination?.total || 0);
    } catch (error) {
      setErrorMsg(extractApiError(error, 'Failed to load employees.').message);
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, designationFilter, page, shiftFilter, sortBy, sortOrder, statusFilter]);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiClient.get('/employees/stats'),
      apiClient.get('/employees', {
        params: {
          page,
          limit: 10,
          search: debouncedSearch,
          shift: shiftFilter,
          status: statusFilter,
          designation: designationFilter,
          sortBy,
          sortOrder,
        },
      }),
    ])
      .then(([statsRes, listRes]) => {
        if (!active) return;
        setStats(statsRes.data?.data || null);
        setEmployees(listRes.data?.data?.employees || []);
        setTotalPages(listRes.data?.data?.pagination?.totalPages || 1);
        setTotalCount(listRes.data?.data?.pagination?.total || 0);
      })
      .catch((error) => {
        if (active) setErrorMsg(extractApiError(error, 'Failed to load employees.').message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch, designationFilter, page, shiftFilter, sortBy, sortOrder, statusFilter]);

  const handleExport = async () => {
    try {
      const response = await apiClient.get('/employees/export', {
        params: {
          search: debouncedSearch,
          shift: shiftFilter,
          status: statusFilter,
          designation: designationFilter,
        },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'sugarflow-employees.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Employee list exported to CSV.');
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to export CSV.').message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Employee Management</h1>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Register weighbridge operators, assign shifts, manage credentials, and audit entry history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#15803D]" />
            Export Employee List
          </button>
          <button
            type="button"
            onClick={() => {
              setIsLoading(true);
              fetchData();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <Link
            href="/master-admin/employees/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D] transition-colors"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Add Employee
          </Link>
        </div>
      </div>

      {/* 7 Real DB Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <StatCard
          title="Total Employees"
          value={stats?.totalEmployees ?? 0}
          icon={Users}
          isLoading={isLoading && !stats}
        />
        <StatCard
          title="Active Employees"
          value={stats?.activeEmployees ?? 0}
          icon={UserCheck}
          tone="success"
          isLoading={isLoading && !stats}
        />
        <StatCard
          title="Inactive Employees"
          value={stats?.inactiveEmployees ?? 0}
          icon={UserX}
          tone={(stats?.inactiveEmployees ?? 0) > 0 ? 'error' : 'default'}
          isLoading={isLoading && !stats}
        />
        <StatCard
          title="Shift A Employees"
          value={stats?.shiftACount ?? 0}
          subtitle="06:00 AM - 02:00 PM"
          icon={Clock}
          isLoading={isLoading && !stats}
        />
        <StatCard
          title="Shift B Employees"
          value={stats?.shiftBCount ?? 0}
          subtitle="02:00 PM - 10:00 PM"
          icon={Clock}
          isLoading={isLoading && !stats}
        />
        <StatCard
          title="Shift C Employees"
          value={stats?.shiftCCount ?? 0}
          subtitle="10:00 PM - 06:00 AM"
          icon={Clock}
          isLoading={isLoading && !stats}
        />
        <StatCard
          title="Current Shift Assigned"
          value={stats?.currentShiftCount ?? 0}
          subtitle={stats?.currentShift?.shiftName || 'Active Shift'}
          icon={CalendarClock}
          tone="success"
          isLoading={isLoading && !stats}
        />
      </div>

      {/* Filters Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Name, Employee ID, Login ID or Mobile..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
            />
          </div>

          <select
            value={shiftFilter}
            onChange={(e) => {
              setShiftFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#15803D] focus:outline-none"
            aria-label="Filter by Shift"
          >
            <option value="">All Shifts</option>
            <option value="SHIFT_A">Shift A</option>
            <option value="SHIFT_B">Shift B</option>
            <option value="SHIFT_C">Shift C (Overnight)</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#15803D] focus:outline-none"
            aria-label="Filter by Status"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>

          <select
            value={designationFilter}
            onChange={(e) => {
              setDesignationFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#15803D] focus:outline-none"
            aria-label="Filter by Designation"
          >
            {DESIGNATIONS.map((d) => (
              <option key={d} value={d}>
                {d === 'ALL' ? 'All Designations' : d}
              </option>
            ))}
          </select>

          <select
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [field, order] = e.target.value.split(':');
              setSortBy(field);
              setSortOrder(order as 'asc' | 'desc');
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#15803D] focus:outline-none"
            aria-label="Sort employees"
          >
            <option value="employeeId:asc">Sort: Employee ID (Asc)</option>
            <option value="employeeId:desc">Sort: Employee ID (Desc)</option>
            <option value="fullName:asc">Sort: Name (A-Z)</option>
            <option value="joiningDate:desc">Sort: Joining Date (Newest)</option>
            <option value="lastLogin:desc">Sort: Last Login (Recent)</option>
          </select>
        </div>
      </div>

      {/* Employee Table */}
      {errorMsg ? (
        <ErrorState message={errorMsg} onRetry={fetchData} />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-center text-xs text-[#64748B]">
              Loading employee directory...
            </div>
          ) : employees.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No employees match your filters"
                description="Try clearing search or filter criteria, or register a new employee."
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      <th className="px-3.5 py-3">Employee ID</th>
                      <th className="px-3.5 py-3">Employee Name</th>
                      <th className="px-3.5 py-3">Mobile</th>
                      <th className="px-3.5 py-3">Login ID</th>
                      <th className="px-3.5 py-3">Designation</th>
                      <th className="px-3.5 py-3">Assigned Shift</th>
                      <th className="px-3.5 py-3">Shift Timing</th>
                      <th className="px-3.5 py-3">Joining Date</th>
                      <th className="px-3.5 py-3 text-center">Today&apos;s Entries</th>
                      <th className="px-3.5 py-3">Last Login</th>
                      <th className="px-3.5 py-3">Status</th>
                      <th className="px-3.5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {employees.map((emp) => (
                      <tr key={emp._id} className="hover:bg-slate-50/80">
                        <td className="px-3.5 py-3 font-bold text-[#0F172A] whitespace-nowrap">
                          <Link
                            href={`/master-admin/employees/${emp._id}`}
                            className="text-[#15803D] hover:underline"
                          >
                            {emp.employeeId}
                          </Link>
                        </td>
                        <td className="px-3.5 py-3 font-semibold text-[#0F172A] whitespace-nowrap">
                          {emp.fullName}
                        </td>
                        <td className="px-3.5 py-3 text-[#64748B] whitespace-nowrap">
                          {emp.mobile || '—'}
                        </td>
                        <td className="px-3.5 py-3 font-mono text-[11px] text-[#0F172A]">
                          {emp.username}
                        </td>
                        <td className="px-3.5 py-3 text-[#0F172A] whitespace-nowrap">
                          {emp.designation}
                        </td>
                        <td className="px-3.5 py-3">
                          {emp.assignedShift ? (
                            <StatusBadge status={emp.assignedShift} />
                          ) : (
                            <span className="text-[#64748B]">Unassigned</span>
                          )}
                        </td>
                        <td className="px-3.5 py-3 text-[#64748B] whitespace-nowrap">
                          {emp.shiftTiming}
                        </td>
                        <td className="px-3.5 py-3 text-[#64748B] whitespace-nowrap">
                          {formatISTDate(emp.joiningDate)}
                        </td>
                        <td className="px-3.5 py-3 text-center font-bold text-[#0F172A] tabular-nums">
                          {emp.todayEntryCount}
                        </td>
                        <td className="px-3.5 py-3 text-[#64748B] whitespace-nowrap">
                          {formatISTDateTime(emp.lastLogin)}
                        </td>
                        <td className="px-3.5 py-3">
                          <StatusBadge status={emp.status} />
                        </td>
                        <td className="px-3.5 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Link
                              href={`/master-admin/employees/${emp._id}`}
                              title="View Details"
                              className="rounded-md p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#15803D]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Link>
                            <Link
                              href={`/master-admin/employees/${emp._id}/edit`}
                              title="Edit Employee"
                              className="rounded-md p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => setShiftModalEmp(emp)}
                              title={`Change Shift (${formatShiftLabel(emp.assignedShift)})`}
                              className="rounded-md p-1.5 text-[#64748B] hover:bg-[#DCFCE7] hover:text-[#15803D] cursor-pointer"
                            >
                              <CalendarClock className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setResetPwdEmp(emp)}
                              title="Reset Password"
                              className="rounded-md p-1.5 text-[#64748B] hover:bg-amber-50 hover:text-[#F59E0B] cursor-pointer"
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                            </button>
                            {emp.status === 'ACTIVE' ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setStatusModalState({
                                    employee: emp,
                                    targetStatus: 'INACTIVE',
                                  })
                                }
                                title="Deactivate Account"
                                className="rounded-md p-1.5 text-[#64748B] hover:bg-red-50 hover:text-[#DC2626] cursor-pointer"
                              >
                                <Power className="h-3.5 w-3.5" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setStatusModalState({
                                    employee: emp,
                                    targetStatus: 'ACTIVE',
                                  })
                                }
                                title="Activate Account"
                                className="rounded-md p-1.5 text-[#15803D] hover:bg-[#DCFCE7] cursor-pointer"
                              >
                                <Power className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-xs text-[#64748B] sm:flex-row">
                <span>
                  Showing page <strong className="text-[#0F172A]">{page}</strong> of{' '}
                  <strong className="text-[#0F172A]">{totalPages}</strong> ({totalCount} total employees)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Action Modals */}
      <ChangeShiftModal
        employee={shiftModalEmp}
        isOpen={Boolean(shiftModalEmp)}
        onClose={() => setShiftModalEmp(null)}
        onSuccess={fetchData}
      />
      <ResetPasswordModal
        employee={resetPwdEmp}
        isOpen={Boolean(resetPwdEmp)}
        onClose={() => setResetPwdEmp(null)}
        onSuccess={fetchData}
      />
      <AccountStatusModal
        employee={statusModalState.employee}
        targetStatus={statusModalState.targetStatus}
        isOpen={Boolean(statusModalState.employee)}
        onClose={() => setStatusModalState({ employee: null, targetStatus: 'INACTIVE' })}
        onSuccess={fetchData}
      />
    </div>
  );
}
