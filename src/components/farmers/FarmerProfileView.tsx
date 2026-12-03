'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Activity,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  CreditCard,
  Edit3,
  FileEdit,
  FileSpreadsheet,
  FileText,
  Hourglass,
  IndianRupee,
  Power,
  Printer,
  QrCode,
  Scale,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient, extractApiError } from '@/lib/api';
import {
  ActivityLogItem,
  FarmerLedgerResponse,
  FarmerPaymentItem,
  FarmerProfileResponse,
  FarmerUpdateRequestItem,
  TrolleyEntryItem,
} from '@/types';
import {
  formatINR,
  formatISTDate,
  formatISTDateDDMMYYYY,
  formatISTDateTime,
  formatNumber,
  formatShiftLabel,
} from '@/lib/format';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DashboardSkeleton, EmptyState, ErrorState } from '@/components/ui/States';
import {
  EditFarmerAdminModal,
  FarmerCardModal,
  FarmerStatementModal,
  FarmerStatusModal,
  FarmerUpdateRequestModal,
} from '@/components/farmers/FarmerModals';

type FarmerTab =
  | 'overview'
  | 'trolleys'
  | 'receipts'
  | 'payments'
  | 'ledger'
  | 'bank'
  | 'activity';

export function FarmerProfileView({
  farmerIdParam,
  portalMode,
}: {
  farmerIdParam: string;
  portalMode: 'ADMIN' | 'EMPLOYEE';
}) {
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get('tab') as FarmerTab | null;

  const [season, setSeason] = useState('ALL');
  const [activeTab, setActiveTab] = useState<FarmerTab>(
    initialTabParam && ['overview', 'trolleys', 'receipts', 'payments', 'ledger', 'bank', 'activity'].includes(initialTabParam)
      ? initialTabParam
      : 'overview'
  );
  const [profileData, setProfileData] = useState<FarmerProfileResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Tab states
  const [trolleys, setTrolleys] = useState<TrolleyEntryItem[]>([]);
  const [trolleyStart, setTrolleyStart] = useState('');
  const [trolleyEnd, setTrolleyEnd] = useState('');
  const [trolleyVehicle, setTrolleyVehicle] = useState('');
  const [trolleyStatus, setTrolleyStatus] = useState('');

  const [receipts, setReceipts] = useState<TrolleyEntryItem[]>([]);
  const [previewReceipt, setPreviewReceipt] = useState<TrolleyEntryItem | null>(null);

  const [payments, setPayments] = useState<FarmerPaymentItem[]>([]);
  const [ledger, setLedger] = useState<FarmerLedgerResponse | null>(null);
  const [ledgerStart, setLedgerStart] = useState('');
  const [ledgerEnd, setLedgerEnd] = useState('');

  const [activityLogs, setActivityLogs] = useState<ActivityLogItem[]>([]);
  const [updateRequests, setUpdateRequests] = useState<FarmerUpdateRequestItem[]>([]);
  const [tabLoading, setTabLoading] = useState(false);

  // Modals
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [updateReqModalOpen, setUpdateReqModalOpen] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [statementModalOpen, setStatementModalOpen] = useState(false);

  const backHref = portalMode === 'ADMIN' ? '/master-admin/farmers' : '/employee/search-farmer';

  const loadProfile = useCallback(async () => {
    if (!farmerIdParam) return;
    setErrorMsg(null);
    try {
      const res = await apiClient.get(`/farmers/${farmerIdParam}`, { params: { season } });
      setProfileData(res.data?.data || null);
    } catch (error) {
      setErrorMsg(extractApiError(error, 'Failed to load farmer profile.').message);
    } finally {
      setIsLoading(false);
    }
  }, [farmerIdParam, season]);

  useEffect(() => {
    let active = true;
    apiClient
      .get(`/farmers/${farmerIdParam}`, { params: { season } })
      .then((res) => {
        if (active) setProfileData(res.data?.data || null);
      })
      .catch((error) => {
        if (active) setErrorMsg(extractApiError(error, 'Failed to load farmer profile.').message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [farmerIdParam, season]);

  useEffect(() => {
    if (!farmerIdParam || activeTab === 'overview' || activeTab === 'bank') return;
    if (activeTab === 'activity' && portalMode !== 'ADMIN') return;

    let active = true;
    const fetchTab = async () => {
      try {
        if (activeTab === 'trolleys') {
          const res = await apiClient.get(`/farmers/${farmerIdParam}/trolleys`, {
            params: {
              season,
              startDate: trolleyStart || undefined,
              endDate: trolleyEnd || undefined,
              vehicleNumber: trolleyVehicle || undefined,
              status: trolleyStatus || undefined,
              limit: 50,
            },
          });
          if (active) setTrolleys(res.data?.data?.entries || []);
        } else if (activeTab === 'receipts') {
          const res = await apiClient.get(`/farmers/${farmerIdParam}/receipts`, {
            params: { season },
          });
          if (active) setReceipts(res.data?.data?.receipts || []);
        } else if (activeTab === 'payments') {
          const res = await apiClient.get(`/farmers/${farmerIdParam}/payments`, {
            params: { season },
          });
          if (active) setPayments(res.data?.data?.payments || []);
        } else if (activeTab === 'ledger') {
          const res = await apiClient.get(`/farmers/${farmerIdParam}/ledger`, {
            params: {
              season,
              startDate: ledgerStart || undefined,
              endDate: ledgerEnd || undefined,
            },
          });
          if (active) setLedger(res.data?.data || null);
        } else if (activeTab === 'activity' && portalMode === 'ADMIN') {
          const res = await apiClient.get(`/farmers/${farmerIdParam}/activity`);
          if (active) {
            setActivityLogs(res.data?.data?.logs || []);
            setUpdateRequests(res.data?.data?.updateRequests || []);
          }
        }
      } catch {
        // Handled cleanly
      } finally {
        if (active) setTabLoading(false);
      }
    };
    fetchTab();
    return () => {
      active = false;
    };
  }, [
    activeTab,
    farmerIdParam,
    ledgerEnd,
    ledgerStart,
    portalMode,
    season,
    trolleyEnd,
    trolleyStart,
    trolleyStatus,
    trolleyVehicle,
  ]);

  const handleReviewFarmerRequest = async (reqId: string, decision: 'APPROVED' | 'REJECTED') => {
    try {
      await apiClient.patch(`/farmers/update-requests/${reqId}/review`, {
        decision,
        reviewNotes: `${decision} from Farmer Profile`,
      });
      toast.success(`Farmer update request ${decision.toLowerCase()}.`);
      loadProfile();
      const actRes = await apiClient.get(`/farmers/${farmerIdParam}/activity`);
      setActivityLogs(actRes.data?.data?.logs || []);
      setUpdateRequests(actRes.data?.data?.updateRequests || []);
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to process approval request.').message);
    }
  };

  if (isLoading) return <DashboardSkeleton />;
  if (errorMsg || !profileData) {
    return (
      <ErrorState
        message={errorMsg || 'Farmer account unavailable.'}
        onRetry={loadProfile}
      />
    );
  }

  const { farmer, summary, seasons, recentTrolleys, recentPayments } = profileData;
  const initials = farmer.fullName
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const tabs: Array<{ key: FarmerTab; label: string }> = [
    { key: 'overview', label: 'Overview' },
    { key: 'trolleys', label: 'Trolley History' },
    { key: 'receipts', label: 'Receipt History' },
    { key: 'payments', label: 'Payment History' },
    { key: 'ledger', label: 'Farmer Ledger' },
    { key: 'bank', label: 'Bank Details' },
  ];
  if (portalMode === 'ADMIN') {
    tabs.push({ key: 'activity', label: 'Activity History' });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#15803D]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {portalMode === 'ADMIN' ? 'All Farmers' : 'Farmer Search'}
        </Link>

        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-[#64748B]">Season Filter:</span>
          <select
            value={season}
            onChange={(e) => setSeason(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A]"
          >
            <option value="ALL">All Seasons</option>
            <option value="CURRENT">Current Season</option>
            <option value="PREVIOUS">Previous Seasons</option>
            {seasons.map((s) => (
              <option key={s._id} value={s._id}>
                {s.seasonCode} ({s.status})
              </option>
            ))}
          </select>
        </div>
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
                <h1 className="text-xl font-bold text-[#0F172A]">{farmer.fullName}</h1>
                <span className="rounded-md bg-[#DCFCE7] px-2.5 py-0.5 font-mono text-xs font-bold text-[#14532D]">
                  {farmer.farmerId}
                </span>
                <StatusBadge status={farmer.status} />
                <StatusBadge status={farmer.bankDetailsStatus} />
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                S/o {farmer.fathersName || '—'} · Mobile:{' '}
                <strong className="text-[#0F172A]">{farmer.mobile}</strong> · Village:{' '}
                <strong className="text-[#0F172A]">
                  {farmer.village}, {farmer.district}
                </strong>
              </p>
              <p className="mt-1 text-[11px] text-[#64748B]">
                Registered: {formatISTDateDDMMYYYY(farmer.registrationDate)} · Last Visit:{' '}
                {summary.lastVisit ? formatISTDateTime(summary.lastVisit) : 'No visits yet'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {farmer.status === 'ACTIVE' && (
              <Link
                href={`${portalMode === 'ADMIN' ? '/master-admin' : '/employee'}/weight-entry?farmerId=${farmer._id}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
              >
                <Scale className="h-3.5 w-3.5" />
                New Weight Entry
              </Link>
            )}
            <button
              type="button"
              onClick={() => setCardModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
            >
              <QrCode className="h-3.5 w-3.5 text-[#15803D]" />
              Farmer Card &amp; QR
            </button>
            <button
              type="button"
              onClick={() => setStatementModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#15803D] bg-white px-3 py-2 text-xs font-semibold text-[#15803D] hover:bg-[#DCFCE7]/40 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" />
              Account Statement
            </button>
            {portalMode === 'ADMIN' ? (
              <>
                <button
                  type="button"
                  onClick={() => setEditModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#14532D] cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Farmer
                </button>
                <button
                  type="button"
                  onClick={() => setStatusModalOpen(true)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white cursor-pointer ${
                    farmer.status === 'ACTIVE'
                      ? 'bg-[#DC2626] hover:bg-red-700'
                      : 'bg-[#15803D] hover:bg-[#14532D]'
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                  {farmer.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setUpdateReqModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#14532D] cursor-pointer"
              >
                <FileEdit className="h-3.5 w-3.5" />
                Request Profile Update
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Advance Credit Banner if negative net balance */}
      {summary.advanceBalance > 0 && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs text-blue-900 flex items-center justify-between">
          <span>
            <strong>Advance / Credit Balance Detected:</strong> This farmer has received{' '}
            <strong>{formatINR(summary.advanceBalance)}</strong> in excess of completed cane purchases.
          </span>
          <StatusBadge status="ADVANCE" />
        </div>
      )}

      {/* 8 Financial & Procurement Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Trolleys"
          value={formatNumber(summary.totalTrolleys)}
          subtitle="Valid non-cancelled entries"
          icon={Truck}
        />
        <StatCard
          title="Completed Trolleys"
          value={formatNumber(summary.completedTrolleys)}
          subtitle="Payable weighments"
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          title="Pending Weighments"
          value={formatNumber(summary.pendingWeighments)}
          subtitle="Excluded from payable amount"
          icon={Hourglass}
          tone={summary.pendingWeighments > 0 ? 'warning' : 'default'}
        />
        <StatCard
          title="Total Sugarcane (KG)"
          value={`${formatNumber(summary.totalSugarcaneKg)} Kg`}
          subtitle="Net completed weight"
          icon={Scale}
        />
        <StatCard
          title="Total Sugarcane (Quintals)"
          value={`${formatNumber(summary.totalSugarcaneQuintals, 2)} Qtl`}
          subtitle="1 Quintal = 100 Kg"
          icon={Scale}
          tone="success"
        />
        <StatCard
          title="Total Purchase Amount"
          value={formatINR(summary.totalPurchaseAmount)}
          subtitle="Completed cane value"
          icon={IndianRupee}
        />
        <StatCard
          title="Total Paid Amount"
          value={formatINR(summary.totalPaidAmount)}
          subtitle={`${summary.paymentCount || 0} confirmed payouts`}
          icon={CreditCard}
          tone="success"
        />
        <StatCard
          title={summary.advanceBalance > 0 ? 'Advance Credit Balance' : 'Outstanding Payment'}
          value={
            summary.advanceBalance > 0
              ? formatINR(summary.advanceBalance)
              : formatINR(summary.outstandingAmount)
          }
          subtitle={
            summary.advanceBalance > 0
              ? 'Farmer credit over purchases'
              : 'Net payable remaining'
          }
          icon={Wallet}
          tone={
            summary.advanceBalance > 0
              ? 'default'
              : summary.outstandingAmount > 0
                ? 'warning'
                : 'success'
          }
        />
      </div>

      {/* Tabs Container */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        <div className="flex overflow-x-auto border-b border-slate-200 bg-slate-50/70 px-4">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`whitespace-nowrap border-b-2 px-4 py-3 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === tab.key
                  ? 'border-[#15803D] bg-white text-[#15803D]'
                  : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {/* Tab 1: Overview */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-xs space-y-2.5">
                  <h3 className="text-sm font-bold text-[#0F172A]">Personal &amp; Address Details</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-[#64748B]">Full Name</p>
                      <p className="font-semibold text-[#0F172A]">{farmer.fullName}</p>
                    </div>
                    <div>
                      <p className="text-[#64748B]">Father&apos;s Name</p>
                      <p className="font-semibold text-[#0F172A]">{farmer.fathersName || '—'}</p>
                    </div>
                    <div>
                      <p className="text-[#64748B]">Mobile / Alt Mobile</p>
                      <p className="font-semibold text-[#0F172A]">
                        {farmer.mobile}
                        {farmer.alternateMobile ? ` / ${farmer.alternateMobile}` : ''}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#64748B]">Village / Tehsil</p>
                      <p className="font-semibold text-[#0F172A]">
                        {farmer.village}
                        {farmer.tehsil ? `, ${farmer.tehsil}` : ''}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-[#64748B]">Complete Address</p>
                      <p className="font-semibold text-[#0F172A]">
                        {[
                          farmer.address,
                          farmer.gramPanchayat,
                          farmer.postOffice,
                          farmer.district,
                          farmer.state,
                          farmer.pinCode,
                        ]
                          .filter(Boolean)
                          .join(', ') || '—'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-xs space-y-2.5">
                  <h3 className="text-sm font-bold text-[#0F172A]">
                    Agriculture, Bank &amp; Registration Info
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-[#64748B]">Bank Account (Masked)</p>
                      <p className="font-semibold text-[#0F172A]">
                        {farmer.bankName ? `${farmer.bankName} · ` : ''}
                        {farmer.bankAccountMasked}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#64748B]">Preferred Tractor</p>
                      <p className="font-semibold text-[#0F172A]">
                        {farmer.preferredTractorNumber || '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#64748B]">Land / Cane Area</p>
                      <p className="font-semibold text-[#0F172A]">
                        {farmer.totalLandArea ?? '—'} / {farmer.sugarcaneCultivationArea ?? '—'}{' '}
                        {farmer.landUnit || 'ACRE'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#64748B]">Cane Variety / Est. Supply</p>
                      <p className="font-semibold text-[#0F172A]">
                        {farmer.sugarcaneVariety || '—'} / {farmer.estimatedSupplyQuintals ?? '—'} Qtl
                      </p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-[#64748B]">Registered By</p>
                      <p className="font-semibold text-[#0F172A]">
                        {farmer.registeredByName || 'Seeded System'} (
                        {farmer.registeredByRole || 'SYSTEM'}) ·{' '}
                        {formatShiftLabel(farmer.registrationShiftCode)} ·{' '}
                        {formatISTDateTime(farmer.registrationDate)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Trolleys & Recent Payments */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div>
                  <h4 className="mb-2 text-xs font-bold uppercase text-[#64748B]">
                    Recent Trolley Entries
                  </h4>
                  {recentTrolleys.length === 0 ? (
                    <EmptyState title="No trolley entries yet" />
                  ) : (
                    <div className="overflow-x-auto rounded-lg border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-[11px] text-[#64748B]">
                          <tr>
                            <th className="px-3 py-2">Receipt</th>
                            <th className="px-3 py-2">Date</th>
                            <th className="px-3 py-2 text-right">Qtl</th>
                            <th className="px-3 py-2">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {recentTrolleys.map((t) => (
                            <tr key={t._id}>
                              <td className="px-3 py-2 font-semibold">{t.receiptNumber}</td>
                              <td className="px-3 py-2">{formatISTDate(t.loadedAt)}</td>
                              <td className="px-3 py-2 text-right tabular-nums">
                                {t.weighmentStatus === 'COMPLETED'
                                  ? formatNumber(t.netWeightQuintals, 2)
                                  : '—'}
                              </td>
                              <td className="px-3 py-2">
                                <StatusBadge status={t.weighmentStatus} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="mb-2 text-xs font-bold uppercase text-[#64748B]">
                    Recent Payments
                  </h4>
                  {recentPayments.length === 0 ? (
                    <EmptyState title="No payments recorded yet" />
                  ) : (
                    <div className="overflow-x-auto rounded-lg border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-[11px] text-[#64748B]">
                          <tr>
                            <th className="px-3 py-2">Payment ID</th>
                            <th className="px-3 py-2">Date</th>
                            <th className="px-3 py-2">Mode</th>
                            <th className="px-3 py-2 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {recentPayments.map((p) => (
                            <tr key={p._id}>
                              <td className="px-3 py-2 font-semibold">{p.paymentNumber}</td>
                              <td className="px-3 py-2">{formatISTDate(p.paymentDate)}</td>
                              <td className="px-3 py-2">{p.paymentMode}</td>
                              <td className="px-3 py-2 text-right font-bold text-[#15803D] tabular-nums">
                                {formatINR(p.amount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Trolley History */}
          {activeTab === 'trolleys' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                    From Date
                  </label>
                  <input
                    type="date"
                    value={trolleyStart}
                    onChange={(e) => setTrolleyStart(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                    To Date
                  </label>
                  <input
                    type="date"
                    value={trolleyEnd}
                    onChange={(e) => setTrolleyEnd(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                    Tractor No
                  </label>
                  <input
                    type="text"
                    value={trolleyVehicle}
                    onChange={(e) => setTrolleyVehicle(e.target.value)}
                    placeholder="e.g. MP-49"
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                    Status
                  </label>
                  <select
                    value={trolleyStatus}
                    onChange={(e) => setTrolleyStatus(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  >
                    <option value="">All Statuses</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="PENDING_WEIGHMENT">Pending Weighment</option>
                  </select>
                </div>
              </div>

              {tabLoading ? (
                <p className="text-xs text-[#64748B]">Loading trolley history...</p>
              ) : trolleys.length === 0 ? (
                <EmptyState title="No trolley entries found" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-[#64748B]">
                        <th className="px-3 py-2.5">Receipt No</th>
                        <th className="px-3 py-2.5">Entry Date (IST)</th>
                        <th className="px-3 py-2.5">Tractor No</th>
                        <th className="px-3 py-2.5 text-right">Loaded (Kg)</th>
                        <th className="px-3 py-2.5 text-right">Empty (Kg)</th>
                        <th className="px-3 py-2.5 text-right">Net (Kg)</th>
                        <th className="px-3 py-2.5 text-right">Quintals</th>
                        <th className="px-3 py-2.5 text-right">Rate</th>
                        <th className="px-3 py-2.5 text-right">Amount</th>
                        <th className="px-3 py-2.5">Entered By</th>
                        <th className="px-3 py-2.5">Shift</th>
                        <th className="px-3 py-2.5">Completed By</th>
                        <th className="px-3 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {trolleys.map((t) => (
                        <tr key={t._id}>
                          <td className="px-3 py-2.5 font-semibold">
                            <Link
                              href={`${portalMode === 'ADMIN' ? '/master-admin' : '/employee'}/receipts/${t._id}`}
                              className="font-mono text-[#15803D] hover:underline"
                            >
                              {t.receiptNumber}
                            </Link>
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            {formatISTDateTime(t.loadedAt)}
                          </td>
                          <td className="px-3 py-2.5">{t.vehicleNumber}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums">
                            {formatNumber(t.loadedWeightKg)}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums">
                            {t.emptyWeightKg !== null ? formatNumber(t.emptyWeightKg) : '—'}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums">
                            {t.weighmentStatus === 'COMPLETED' ? formatNumber(t.netWeightKg) : '—'}
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold text-[#15803D] tabular-nums">
                            {t.weighmentStatus === 'COMPLETED'
                              ? formatNumber(t.netWeightQuintals, 2)
                              : '—'}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums">
                            {formatINR(t.appliedRatePerQuintal || 0)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                            {t.weighmentStatus === 'COMPLETED'
                              ? formatINR(t.purchaseAmount || 0)
                              : '—'}
                          </td>
                          <td className="px-3 py-2.5">{t.recordedBy?.fullName || '—'}</td>
                          <td className="px-3 py-2.5">
                            <StatusBadge status={t.shiftCode} />
                          </td>
                          <td className="px-3 py-2.5">{t.completedBy?.fullName || '—'}</td>
                          <td className="px-3 py-2.5">
                            <StatusBadge status={t.weighmentStatus} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Receipt History */}
          {activeTab === 'receipts' && (
            <div>
              {tabLoading ? (
                <p className="text-xs text-[#64748B]">Loading procurement receipts...</p>
              ) : receipts.length === 0 ? (
                <EmptyState title="No procurement receipts available" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-[#64748B]">
                        <th className="px-3 py-2.5">Receipt Number</th>
                        <th className="px-3 py-2.5">Date (IST)</th>
                        <th className="px-3 py-2.5">Vehicle Number</th>
                        <th className="px-3 py-2.5 text-right">Net Weight (Qtl)</th>
                        <th className="px-3 py-2.5 text-right">Rate</th>
                        <th className="px-3 py-2.5 text-right">Total Amount</th>
                        <th className="px-3 py-2.5">Receipt Status</th>
                        <th className="px-3 py-2.5 text-right">Preview</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {receipts.map((r) => (
                        <tr key={r._id}>
                          <td className="px-3 py-2.5 font-bold">
                            <Link
                              href={`${portalMode === 'ADMIN' ? '/master-admin' : '/employee'}/receipts/${r._id}`}
                              className="font-mono text-[#15803D] hover:underline"
                            >
                              {r.receiptNumber}
                            </Link>
                          </td>
                          <td className="px-3 py-2.5">{formatISTDateDDMMYYYY(r.loadedAt)}</td>
                          <td className="px-3 py-2.5">{r.vehicleNumber}</td>
                          <td className="px-3 py-2.5 text-right font-semibold text-[#15803D] tabular-nums">
                            {r.weighmentStatus === 'COMPLETED'
                              ? formatNumber(r.netWeightQuintals, 2)
                              : '—'}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums">
                            {formatINR(r.appliedRatePerQuintal || 0)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-bold tabular-nums">
                            {r.weighmentStatus === 'COMPLETED'
                              ? formatINR(r.purchaseAmount || 0)
                              : '—'}
                          </td>
                          <td className="px-3 py-2.5">
                            <StatusBadge status={r.weighmentStatus} />
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            {r.weighmentStatus === 'COMPLETED' && (
                              <button
                                type="button"
                                onClick={() => setPreviewReceipt(r)}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-50 cursor-pointer"
                              >
                                <Printer className="h-3 w-3 text-[#15803D]" />
                                Receipt Slip
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Tab 4: Payment History */}
          {activeTab === 'payments' && (
            <div>
              {tabLoading ? (
                <p className="text-xs text-[#64748B]">Loading payment history...</p>
              ) : payments.length === 0 ? (
                <EmptyState title="No payments recorded for this farmer" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-[#64748B]">
                        <th className="px-3 py-2.5">Payment ID</th>
                        <th className="px-3 py-2.5">Payment Date</th>
                        <th className="px-3 py-2.5">Mode</th>
                        <th className="px-3 py-2.5">Transaction Reference</th>
                        <th className="px-3 py-2.5 text-right">Amount</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {payments.map((p) => (
                        <tr key={p._id}>
                          <td className="px-3 py-2.5 font-bold">{p.paymentNumber}</td>
                          <td className="px-3 py-2.5">{formatISTDateDDMMYYYY(p.paymentDate)}</td>
                          <td className="px-3 py-2.5">{p.paymentMode}</td>
                          <td className="px-3 py-2.5 font-mono text-[11px]">
                            {p.transactionReference}
                          </td>
                          <td className="px-3 py-2.5 text-right font-bold text-[#15803D] tabular-nums">
                            {formatINR(p.amount)}
                          </td>
                          <td className="px-3 py-2.5">
                            <StatusBadge status={p.status} />
                          </td>
                          <td className="px-3 py-2.5 text-[#64748B]">
                            {(p as unknown as { remarks?: string }).remarks || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Tab 5: Farmer Ledger */}
          {activeTab === 'ledger' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                      From Date
                    </label>
                    <input
                      type="date"
                      value={ledgerStart}
                      onChange={(e) => setLedgerStart(e.target.value)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                      To Date
                    </label>
                    <input
                      type="date"
                      value={ledgerEnd}
                      onChange={(e) => setLedgerEnd(e.target.value)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>

                {ledger && (
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className="rounded-md bg-slate-100 px-3 py-1.5 font-semibold">
                      Opening Balance: {formatINR(ledger.openingBalance)}
                    </span>
                    <span className="rounded-md bg-[#DCFCE7] px-3 py-1.5 font-bold text-[#14532D]">
                      Closing Balance:{' '}
                      {ledger.closingBalance < 0
                        ? `${formatINR(Math.abs(ledger.closingBalance))} (Advance Credit)`
                        : formatINR(ledger.closingBalance)}
                    </span>
                  </div>
                )}
              </div>

              {tabLoading || !ledger ? (
                <p className="text-xs text-[#64748B]">Calculating chronological ledger...</p>
              ) : ledger.entries.length === 0 ? (
                <EmptyState title="No ledger transactions in selected filter" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-[#64748B]">
                        <th className="px-3 py-2.5">Date (IST)</th>
                        <th className="px-3 py-2.5">Type</th>
                        <th className="px-3 py-2.5">Reference No</th>
                        <th className="px-3 py-2.5">Description</th>
                        <th className="px-3 py-2.5 text-right">Purchase Amount</th>
                        <th className="px-3 py-2.5 text-right">Payment Amount</th>
                        <th className="px-3 py-2.5 text-right">Running Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ledger.entries.map((row) => (
                        <tr key={`${row.transactionType}-${row.id}`}>
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            {formatISTDateDDMMYYYY(row.date)}
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                                row.transactionType === 'PURCHASE'
                                  ? 'bg-emerald-50 text-[#15803D]'
                                  : 'bg-blue-50 text-blue-800'
                              }`}
                            >
                              {row.transactionType}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 font-semibold">{row.referenceNumber}</td>
                          <td className="px-3 py-2.5 text-[#64748B]">{row.description}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums">
                            {row.purchaseAmount > 0 ? formatINR(row.purchaseAmount) : '—'}
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold text-[#15803D] tabular-nums">
                            {row.paymentAmount > 0 ? formatINR(row.paymentAmount) : '—'}
                          </td>
                          <td
                            className={`px-3 py-2.5 text-right font-bold tabular-nums ${
                              row.runningBalance < 0 ? 'text-blue-700' : 'text-[#0F172A]'
                            }`}
                          >
                            {row.runningBalance < 0
                              ? `${formatINR(Math.abs(row.runningBalance))} (Cr)`
                              : formatINR(row.runningBalance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Tab 6: Bank Details */}
          {activeTab === 'bank' && (
            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[#15803D]" />
                  <h3 className="text-sm font-bold text-[#0F172A]">
                    Farmer Bank Account (Encrypted &amp; Masked)
                  </h3>
                </div>
                {portalMode === 'ADMIN' && (
                  <button
                    type="button"
                    onClick={() => setEditModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#15803D] px-3 py-1.5 font-semibold text-[#15803D] hover:bg-[#DCFCE7]/40 cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Update Bank Details
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <p className="text-[#64748B]">Account Holder Name</p>
                  <p className="mt-1 font-bold text-[#0F172A]">
                    {farmer.bankAccountHolderName || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">Bank Name</p>
                  <p className="mt-1 font-bold text-[#0F172A]">{farmer.bankName || '—'}</p>
                </div>
                <div>
                  <p className="text-[#64748B]">Branch Name</p>
                  <p className="mt-1 font-semibold text-[#0F172A]">
                    {farmer.bankBranchName || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">Masked Account Number</p>
                  <p className="mt-1 font-mono text-sm font-bold text-[#15803D]">
                    {farmer.bankAccountMasked}
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">IFSC Code</p>
                  <p className="mt-1 font-mono font-bold text-[#0F172A]">
                    {farmer.ifscCode || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">Bank Status &amp; Last Updated</p>
                  <div className="mt-1 flex items-center gap-2">
                    <StatusBadge status={farmer.bankDetailsStatus} />
                    <span className="text-[#64748B]">
                      {farmer.bankUpdatedAt ? formatISTDateDDMMYYYY(farmer.bankUpdatedAt) : ''}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 7: Activity History (Master Admin Only) */}
          {activeTab === 'activity' && portalMode === 'ADMIN' && (
            <div className="space-y-6">
              {updateRequests.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase text-[#64748B]">
                    Profile Update Approval Requests
                  </h3>
                  {updateRequests.map((req) => (
                    <div
                      key={req._id}
                      className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-xs space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#0F172A]">
                          {req.requestNumber} · Requested by {req.requestedBy?.fullName} (v
                          {req.farmerRecordVersion})
                        </span>
                        <StatusBadge status={req.status} />
                      </div>
                      <p className="text-[#64748B]">{req.reason}</p>
                      <p className="font-mono text-[11px] text-[#0F172A]">
                        Proposed: {JSON.stringify(req.proposedChanges)}
                      </p>
                      {req.status === 'PENDING' && (
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleReviewFarmerRequest(req._id, 'REJECTED')}
                            className="rounded-md border border-red-200 bg-red-50 px-3 py-1 font-semibold text-[#DC2626] cursor-pointer"
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReviewFarmerRequest(req._id, 'APPROVED')}
                            className="rounded-md bg-[#15803D] px-3 py-1 font-semibold text-white cursor-pointer"
                          >
                            Approve &amp; Apply
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div>
                <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase text-[#64748B]">
                  <Activity className="h-3.5 w-3.5 text-[#15803D]" />
                  Audit Trail (Sensitive Bank Numbers Excluded)
                </h3>
                {tabLoading ? (
                  <p className="text-xs text-[#64748B]">Loading activity logs...</p>
                ) : activityLogs.length === 0 ? (
                  <EmptyState title="No farmer activity logs recorded" />
                ) : (
                  <div className="space-y-2">
                    {activityLogs.map((log) => (
                      <div
                        key={log._id}
                        className="flex flex-col justify-between gap-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs sm:flex-row sm:items-center"
                      >
                        <div>
                          <span className="font-bold text-[#0F172A]">{log.action}</span> ·{' '}
                          <span className="text-[#64748B]">{log.description}</span>{' '}
                          <span className="text-[11px] text-[#64748B]">
                            (By @{log.actorUsername})
                          </span>
                        </div>
                        <span className="shrink-0 text-[11px] text-[#64748B]">
                          {formatISTDateTime(log.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Printable Completed Receipt Preview Modal */}
      {previewReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 print:hidden">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-[#15803D]" />
                <h3 className="text-sm font-bold text-[#0F172A]">Procurement Receipt Preview</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewReceipt(null)}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-2 text-xs">
              <div className="rounded-lg bg-[#15803D] p-3 text-white">
                <p className="font-bold">SugarFlow ERP · Weighment Slip</p>
                <p className="text-[11px] text-[#DCFCE7]">
                  Receipt: {previewReceipt.receiptNumber}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 p-3">
                <div>
                  <p className="text-[#64748B]">Farmer</p>
                  <p className="font-bold">{farmer.fullName}</p>
                </div>
                <div>
                  <p className="text-[#64748B]">Farmer ID</p>
                  <p className="font-mono font-bold text-[#15803D]">{farmer.farmerId}</p>
                </div>
                <div>
                  <p className="text-[#64748B]">Tractor No</p>
                  <p className="font-semibold">{previewReceipt.vehicleNumber}</p>
                </div>
                <div>
                  <p className="text-[#64748B]">Date (IST)</p>
                  <p className="font-semibold">{formatISTDateDDMMYYYY(previewReceipt.loadedAt)}</p>
                </div>
                <div>
                  <p className="text-[#64748B]">Loaded / Empty</p>
                  <p className="font-semibold">
                    {formatNumber(previewReceipt.loadedWeightKg)} /{' '}
                    {formatNumber(previewReceipt.emptyWeightKg || 0)} Kg
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">Net Weight</p>
                  <p className="font-bold text-[#15803D]">
                    {formatNumber(previewReceipt.netWeightQuintals, 2)} Qtl
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">Applied Rate</p>
                  <p className="font-semibold">
                    {formatINR(previewReceipt.appliedRatePerQuintal || 0)} / Qtl
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">Total Amount</p>
                  <p className="font-bold text-[#0F172A]">
                    {formatINR(previewReceipt.purchaseAmount || 0)}
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D] cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Slip
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <EditFarmerAdminModal
        farmer={farmer}
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        onSuccess={loadProfile}
      />
      <FarmerUpdateRequestModal
        farmer={farmer}
        isOpen={updateReqModalOpen}
        onClose={() => setUpdateReqModalOpen(false)}
        onSuccess={loadProfile}
      />
      <FarmerStatusModal
        farmer={farmer}
        targetStatus={farmer.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'}
        isOpen={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        onSuccess={loadProfile}
      />
      <FarmerCardModal
        farmerIdParam={farmer._id}
        isOpen={cardModalOpen}
        onClose={() => setCardModalOpen(false)}
      />
      <FarmerStatementModal
        farmerIdParam={farmer._id}
        initialSeason={season}
        isOpen={statementModalOpen}
        onClose={() => setStatementModalOpen(false)}
      />
    </div>
  );
}
