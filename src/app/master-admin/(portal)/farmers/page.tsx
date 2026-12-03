'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  Power,
  RefreshCw,
  Scale,
  Search,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient, extractApiError } from '@/lib/api';
import {
  FarmerRecord,
  FarmerStatsData,
  FarmerUpdateRequestItem,
} from '@/types';
import { formatINR, formatISTDate, formatNumber } from '@/lib/format';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState, ErrorState } from '@/components/ui/States';
import {
  EditFarmerAdminModal,
  FarmerStatementModal,
  FarmerStatusModal,
} from '@/components/farmers/FarmerModals';

export default function AdminFarmersPage() {
  const [stats, setStats] = useState<FarmerStatsData | null>(null);
  const [farmers, setFarmers] = useState<FarmerRecord[]>([]);
  const [pendingUpdates, setPendingUpdates] = useState<FarmerUpdateRequestItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [village, setVillage] = useState('');
  const [district, setDistrict] = useState('');
  const [season, setSeason] = useState('ALL');
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState('registrationDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Action modals
  const [editFarmer, setEditFarmer] = useState<FarmerRecord | null>(null);
  const [statusModal, setStatusModal] = useState<{
    farmer: FarmerRecord | null;
    targetStatus: 'ACTIVE' | 'INACTIVE';
  }>({ farmer: null, targetStatus: 'INACTIVE' });
  const [statementFarmerId, setStatementFarmerId] = useState<string | null>(null);
  const [showApprovalPanel, setShowApprovalPanel] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchAll = useCallback(async () => {
    setErrorMsg(null);
    try {
      const [statsRes, listRes, reqRes] = await Promise.all([
        apiClient.get('/farmers/stats', { params: { season } }),
        apiClient.get('/farmers', {
          params: {
            page,
            limit: 15,
            search: debouncedSearch,
            village,
            district,
            season,
            status,
            paymentStatus,
            startDate,
            endDate,
            sortBy,
            sortOrder,
          },
        }),
        apiClient.get('/farmers/update-requests', { params: { status: 'PENDING' } }),
      ]);
      setStats(statsRes.data?.data || null);
      setFarmers(listRes.data?.data?.farmers || []);
      setTotalPages(listRes.data?.data?.pagination?.totalPages || 1);
      setTotalCount(listRes.data?.data?.pagination?.total || 0);
      setPendingUpdates(reqRes.data?.data?.requests || []);
    } catch (error) {
      setErrorMsg(extractApiError(error, 'Failed to load farmers directory.').message);
    } finally {
      setIsLoading(false);
    }
  }, [
    debouncedSearch,
    district,
    endDate,
    page,
    paymentStatus,
    season,
    sortBy,
    sortOrder,
    startDate,
    status,
    village,
  ]);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiClient.get('/farmers/stats', { params: { season } }),
      apiClient.get('/farmers', {
        params: {
          page,
          limit: 15,
          search: debouncedSearch,
          village,
          district,
          season,
          status,
          paymentStatus,
          startDate,
          endDate,
          sortBy,
          sortOrder,
        },
      }),
      apiClient.get('/farmers/update-requests', { params: { status: 'PENDING' } }),
    ])
      .then(([statsRes, listRes, reqRes]) => {
        if (!active) return;
        setStats(statsRes.data?.data || null);
        setFarmers(listRes.data?.data?.farmers || []);
        setTotalPages(listRes.data?.data?.pagination?.totalPages || 1);
        setTotalCount(listRes.data?.data?.pagination?.total || 0);
        setPendingUpdates(reqRes.data?.data?.requests || []);
      })
      .catch((error) => {
        if (active) setErrorMsg(extractApiError(error, 'Failed to load farmers directory.').message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    debouncedSearch,
    district,
    endDate,
    page,
    paymentStatus,
    season,
    sortBy,
    sortOrder,
    startDate,
    status,
    village,
  ]);

  const handleExport = async () => {
    try {
      const response = await apiClient.get('/farmers/export', {
        params: { search: debouncedSearch, village, district, season, status, paymentStatus },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'sugarflow-farmers.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Farmer directory exported (CSV formula-safe).');
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to export farmers.').message);
    }
  };

  const handleReviewRequest = async (requestId: string, decision: 'APPROVED' | 'REJECTED') => {
    try {
      await apiClient.patch(`/farmers/update-requests/${requestId}/review`, {
        decision,
        reviewNotes: `${decision} by Master Admin`,
      });
      toast.success(`Farmer update request ${decision.toLowerCase()}.`);
      fetchAll();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to review request.').message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">All Registered Farmers</h1>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Permanent farmer accounts, encrypted bank records, seasonal procurement totals, and ledgers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {pendingUpdates.length > 0 && (
            <button
              type="button"
              onClick={() => setShowApprovalPanel((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
            >
              <CheckSquare className="h-3.5 w-3.5" />
              Update Approvals ({pendingUpdates.length})
            </button>
          )}
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#15803D]" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setIsLoading(true);
              fetchAll();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          <Link
            href="/master-admin/farmers/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Add New Farmer
          </Link>
        </div>
      </div>

      {/* Pending Farmer Profile Update Approvals Drawer */}
      {showApprovalPanel && pendingUpdates.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0F172A]">
              Pending Farmer Profile Update Requests ({pendingUpdates.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowApprovalPanel(false)}
              className="text-xs font-semibold text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {pendingUpdates.map((req) => (
              <div
                key={req._id}
                className="rounded-xl border border-slate-200 bg-white p-4 text-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#15803D]">
                    {req.requestNumber} · {req.farmerIdCode}
                  </span>
                  <span className="text-[11px] text-[#64748B]">
                    v{req.farmerRecordVersion} · By {req.requestedBy?.fullName}
                  </span>
                </div>
                <p className="text-[#0F172A]">{req.reason}</p>
                <div className="rounded bg-slate-50 p-2 font-mono text-[11px] text-[#0F172A]">
                  Proposed: {JSON.stringify(req.proposedChanges)}
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleReviewRequest(req._id, 'REJECTED')}
                    className="rounded-md border border-red-200 bg-red-50 px-3 py-1 font-semibold text-[#DC2626] hover:bg-red-100 cursor-pointer"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReviewRequest(req._id, 'APPROVED')}
                    className="rounded-md bg-[#15803D] px-3 py-1 font-semibold text-white hover:bg-[#14532D] cursor-pointer"
                  >
                    Approve &amp; Apply
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 9 Real DB Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard
          title="Total Registered Farmers"
          value={formatNumber(stats?.totalFarmers ?? 0)}
          icon={Users}
          isLoading={isLoading && !stats}
        />
        <StatCard
          title="Active Farmers"
          value={formatNumber(stats?.activeFarmers ?? 0)}
          icon={UserCheck}
          tone="success"
          isLoading={isLoading && !stats}
        />
        <StatCard
          title="Inactive Farmers"
          value={formatNumber(stats?.inactiveFarmers ?? 0)}
          icon={UserX}
          tone={(stats?.inactiveFarmers ?? 0) > 0 ? 'error' : 'default'}
          isLoading={isLoading && !stats}
        />
        <StatCard
          title="Registered Today"
          value={formatNumber(stats?.registeredToday ?? 0)}
          subtitle="IST day"
          icon={UserPlus}
          isLoading={isLoading && !stats}
        />
        <StatCard
          title="Farmers Pending Payment"
          value={formatNumber(stats?.farmersWithPendingPayments ?? 0)}
          icon={Wallet}
          tone={(stats?.farmersWithPendingPayments ?? 0) > 0 ? 'warning' : 'success'}
          isLoading={isLoading && !stats}
        />
        <StatCard
          title="Total Cane Purchased"
          value={`${formatNumber(stats?.totalSugarcaneQuintals ?? 0, 2)} Qtl`}
          icon={Scale}
          tone="success"
          isLoading={isLoading && !stats}
        />
        <StatCard
          title="Total Purchase Amount"
          value={formatINR(stats?.totalPurchaseAmount ?? 0)}
          icon={IndianRupee}
          isLoading={isLoading && !stats}
        />
        <StatCard
          title="Total Paid Amount"
          value={formatINR(stats?.totalPaidAmount ?? 0)}
          icon={CreditCard}
          tone="success"
          isLoading={isLoading && !stats}
        />
        <StatCard
          title="Total Outstanding"
          value={formatINR(stats?.totalOutstandingAmount ?? 0)}
          icon={Wallet}
          tone={(stats?.totalOutstandingAmount ?? 0) > 0 ? 'warning' : 'success'}
          isLoading={isLoading && !stats}
        />
      </div>

      {/* Filters & Search Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Name, Mobile, Farmer ID, Receipt No, or Tractor No..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
            />
          </div>

          <select
            value={season}
            onChange={(e) => {
              setSeason(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            aria-label="Season filter"
          >
            <option value="ALL">All Seasons</option>
            <option value="CURRENT">Current Season</option>
            <option value="PREVIOUS">Previous Seasons</option>
            {stats?.seasons?.map((s) => (
              <option key={s._id} value={s._id}>
                {s.seasonCode} ({s.status})
              </option>
            ))}
          </select>

          <select
            value={village}
            onChange={(e) => {
              setVillage(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            aria-label="Village filter"
          >
            <option value="">All Villages</option>
            {stats?.filtersMeta?.villages?.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>

          <select
            value={district}
            onChange={(e) => {
              setDistrict(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            aria-label="District filter"
          >
            <option value="">All Districts</option>
            {stats?.filtersMeta?.districts?.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            aria-label="Status filter"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={paymentStatus}
            onChange={(e) => {
              setPaymentStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            aria-label="Payment status filter"
          >
            <option value="">All Payment Statuses</option>
            <option value="PENDING">Has Pending Payment</option>
            <option value="PAID">Paid in Full</option>
            <option value="PARTIAL">Partial Paid</option>
            <option value="UNPAID">Unpaid</option>
            <option value="ADVANCE">Advance Credit</option>
          </select>

          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            title="Registration From Date"
          />

          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            title="Registration To Date"
          />

          <select
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [field, ord] = e.target.value.split(':');
              setSortBy(field);
              setSortOrder(ord as 'asc' | 'desc');
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            aria-label="Sort farmers"
          >
            <option value="registrationDate:desc">Sort: Newest Registered</option>
            <option value="farmerId:asc">Sort: Farmer ID (Asc)</option>
            <option value="fullName:asc">Sort: Name (A-Z)</option>
            <option value="totalSugarcaneQuintals:desc">Sort: Highest Cane Supply</option>
            <option value="outstandingAmount:desc">Sort: Highest Pending Balance</option>
          </select>
        </div>
      </div>

      {/* Farmers Table */}
      {errorMsg ? (
        <ErrorState message={errorMsg} onRetry={fetchAll} />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-center text-xs text-[#64748B]">
              Loading farmers directory...
            </div>
          ) : farmers.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No farmers match your criteria"
                description="Try adjusting search or filters, or register a new farmer."
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      <th className="px-3 py-3">Farmer ID</th>
                      <th className="px-3 py-3">Farmer Name</th>
                      <th className="px-3 py-3">Father&apos;s Name</th>
                      <th className="px-3 py-3">Mobile</th>
                      <th className="px-3 py-3">Village</th>
                      <th className="px-3 py-3 text-center">Trolleys</th>
                      <th className="px-3 py-3 text-right">Cane (Qtl)</th>
                      <th className="px-3 py-3 text-right">Purchase</th>
                      <th className="px-3 py-3 text-right">Paid</th>
                      <th className="px-3 py-3 text-right">Pending / Adv</th>
                      <th className="px-3 py-3">Last Visit</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {farmers.map((f) => {
                      const fin = f.financials;
                      return (
                        <tr key={f._id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-3 font-bold whitespace-nowrap">
                            <Link
                              href={`/master-admin/farmers/${f._id}`}
                              className="text-[#15803D] hover:underline"
                            >
                              {f.farmerId}
                            </Link>
                          </td>
                          <td className="px-3 py-3 font-semibold text-[#0F172A] whitespace-nowrap">
                            {f.fullName}
                          </td>
                          <td className="px-3 py-3 text-[#64748B] whitespace-nowrap">
                            {f.fathersName || '—'}
                          </td>
                          <td className="px-3 py-3 text-[#0F172A] whitespace-nowrap">
                            {f.mobile}
                          </td>
                          <td className="px-3 py-3 text-[#0F172A] whitespace-nowrap">
                            {f.village}
                          </td>
                          <td className="px-3 py-3 text-center font-bold tabular-nums">
                            {fin?.totalTrolleys ?? 0}
                          </td>
                          <td className="px-3 py-3 text-right font-semibold text-[#15803D] tabular-nums">
                            {formatNumber(fin?.totalSugarcaneQuintals ?? 0, 2)}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap">
                            {formatINR(fin?.totalPurchaseAmount ?? 0)}
                          </td>
                          <td className="px-3 py-3 text-right font-semibold text-[#15803D] tabular-nums whitespace-nowrap">
                            {formatINR(fin?.totalPaidAmount ?? 0)}
                          </td>
                          <td className="px-3 py-3 text-right font-bold tabular-nums whitespace-nowrap">
                            {(fin?.advanceBalance ?? 0) > 0 ? (
                              <span className="text-blue-700">
                                +{formatINR(fin?.advanceBalance ?? 0)} Adv
                              </span>
                            ) : (fin?.outstandingAmount ?? 0) > 0 ? (
                              <span className="text-[#F59E0B]">
                                {formatINR(fin?.outstandingAmount ?? 0)}
                              </span>
                            ) : (
                              <span className="text-[#16A34A]">₹0</span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-[#64748B] whitespace-nowrap">
                            {fin?.lastVisit ? formatISTDate(fin.lastVisit) : 'No Visits'}
                          </td>
                          <td className="px-3 py-3">
                            <StatusBadge status={f.status} />
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <Link
                                href={`/master-admin/farmers/${f._id}`}
                                title="View Farmer Profile"
                                className="rounded p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#15803D]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </Link>
                              <button
                                type="button"
                                onClick={() => setEditFarmer(f)}
                                title="Edit Farmer"
                                className="rounded p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <Link
                                href={`/master-admin/farmers/${f._id}?tab=receipts`}
                                title="View Receipts"
                                className="rounded p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#15803D]"
                              >
                                <FileSpreadsheet className="h-3.5 w-3.5" />
                              </Link>
                              <Link
                                href={`/master-admin/farmers/${f._id}?tab=payments`}
                                title="View Payment History"
                                className="rounded p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#15803D]"
                              >
                                <CreditCard className="h-3.5 w-3.5" />
                              </Link>
                              <button
                                type="button"
                                onClick={() => setStatementFarmerId(f._id)}
                                title="Print Farmer Statement"
                                className="rounded p-1.5 text-[#64748B] hover:bg-[#DCFCE7] hover:text-[#15803D] cursor-pointer"
                              >
                                <FileText className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setStatusModal({
                                    farmer: f,
                                    targetStatus: f.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                                  })
                                }
                                title={f.status === 'ACTIVE' ? 'Deactivate Farmer' : 'Activate Farmer'}
                                className={`rounded p-1.5 cursor-pointer ${
                                  f.status === 'ACTIVE'
                                    ? 'text-[#64748B] hover:bg-red-50 hover:text-[#DC2626]'
                                    : 'text-[#15803D] hover:bg-[#DCFCE7]'
                                }`}
                              >
                                <Power className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-xs text-[#64748B] sm:flex-row">
                <span>
                  Page <strong className="text-[#0F172A]">{page}</strong> of{' '}
                  <strong className="text-[#0F172A]">{totalPages}</strong> ({totalCount} farmers)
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

      {/* Modals */}
      <EditFarmerAdminModal
        farmer={editFarmer}
        isOpen={Boolean(editFarmer)}
        onClose={() => setEditFarmer(null)}
        onSuccess={fetchAll}
      />
      <FarmerStatusModal
        farmer={statusModal.farmer}
        targetStatus={statusModal.targetStatus}
        isOpen={Boolean(statusModal.farmer)}
        onClose={() => setStatusModal({ farmer: null, targetStatus: 'INACTIVE' })}
        onSuccess={fetchAll}
      />
      <FarmerStatementModal
        farmerIdParam={statementFarmerId}
        initialSeason={season}
        isOpen={Boolean(statementFarmerId)}
        onClose={() => setStatementFarmerId(null)}
      />
    </div>
  );
}
