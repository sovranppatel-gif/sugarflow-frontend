'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowLeft,
  ArrowLeftRight,
  CheckCircle2,
  ExternalLink,
  Hourglass,
  Printer,
  Scale,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { apiClient, extractApiError } from '@/lib/api';
import { FarmerRecord, WeighmentDetailResponse } from '@/types';
import {
  formatINR,
  formatISTDate,
  formatISTDateTime,
  formatNumber,
  formatShiftLabel,
} from '@/lib/format';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DashboardSkeleton, ErrorState } from '@/components/ui/States';
import {
  CompletedReceiptModal,
  LoadedSlipModal,
} from '@/components/weighments/ReceiptAndSlipModals';

export function ReceiptDetailsView({
  entryId,
  portalMode,
}: {
  entryId: string;
  portalMode: 'ADMIN' | 'EMPLOYEE';
}) {
  const basePath = portalMode === 'ADMIN' ? '/master-admin' : '/employee';

  const [detail, setDetail] = useState<WeighmentDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [slipModalOpen, setSlipModalOpen] = useState(false);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);

  const fetchDetail = useCallback(async () => {
    try {
      const res = await apiClient.get<{ data: WeighmentDetailResponse }>(
        `/weighments/${entryId}`
      );
      setDetail(res.data.data);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Failed to load receipt details.').message);
    } finally {
      setIsLoading(false);
    }
  }, [entryId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchDetail();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchDetail]);

  if (isLoading) return <DashboardSkeleton />;
  if (errorMsg || !detail) {
    return (
      <ErrorState
        message={errorMsg || 'Receipt record not found.'}
        onRetry={() => void fetchDetail()}
      />
    );
  }

  const { entry, farmerSummary, activityLogs } = detail;
  const farmerObj =
    entry.farmer && typeof entry.farmer === 'object' ? (entry.farmer as FarmerRecord) : null;

  const loadedShift = entry.loadedWeightShiftSnapshot?.shiftCode || entry.shiftCode;
  const emptyShift = entry.emptyWeightShiftSnapshot?.shiftCode;
  const isCrossShift = Boolean(emptyShift && emptyShift !== loadedShift);

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Link
            href={`${basePath}/receipts`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to All Receipts
          </Link>

          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="font-mono text-2xl font-black text-slate-900">
              {entry.receiptNumber}
            </h1>
            <StatusBadge status={entry.weighmentStatus} />
            {entry.weighmentStatus === 'COMPLETED' && entry.paymentStatus && (
              <StatusBadge status={entry.paymentStatus} />
            )}
            {isCrossShift && (
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-0.5 text-xs font-bold text-indigo-800">
                <ArrowLeftRight className="h-3.5 w-3.5" />
                Cross-Shift Completed ({formatShiftLabel(loadedShift)} → {formatShiftLabel(emptyShift)})
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Season: {entry.season?.seasonCode || 'Active'} · Entry Mode: {entry.weightEntryMode || 'MANUAL'} · Version v{entry.recordVersion || 1}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {entry.weighmentStatus === 'COMPLETED' ? (
            <button
              type="button"
              onClick={() => setReceiptModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2 text-xs font-bold text-white hover:bg-[#14532D] cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Print / Download Receipt
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setSlipModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                Print Loaded Slip
              </button>
              <Link
                href={`${basePath}/weight-entry?tab=complete&entryId=${entry._id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700"
              >
                <CheckCircle2 className="h-4 w-4" />
                Complete Empty Weight
              </Link>
            </>
          )}

          {farmerObj?._id && (
            <Link
              href={`${basePath}/farmers/${farmerObj._id}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Farmer Profile
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Main Summary Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Weight & Financial Breakdown */}
        <div className="space-y-6 lg:col-span-8">
          <div className="grid grid-cols-2 gap-4 rounded-2xl border border-[#15803D]/25 bg-[#DCFCE7]/35 p-5 sm:grid-cols-4">
            <div>
              <p className="text-xs font-medium text-slate-600">Loaded Gross Weight</p>
              <p className="mt-1 text-xl font-black text-slate-900">
                {formatNumber(entry.loadedWeightKg)} kg
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-600">Empty Tare Weight</p>
              <p className="mt-1 text-xl font-black text-slate-900">
                {entry.emptyWeightKg !== null
                  ? `${formatNumber(entry.emptyWeightKg)} kg`
                  : 'Pending'}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-600">Net Cane Weight</p>
              <p className="mt-1 text-xl font-black text-slate-900">
                {entry.weighmentStatus === 'COMPLETED'
                  ? `${formatNumber(entry.netWeightKg)} kg`
                  : '—'}
              </p>
              {entry.weighmentStatus === 'COMPLETED' && (
                <p className="text-xs font-bold text-[#14532D]">
                  {formatNumber(entry.netWeightQuintals, 2)} Quintals
                </p>
              )}
            </div>
            <div>
              <p className="text-xs font-medium text-[#14532D]">Total Purchase Amount</p>
              <p className="mt-1 text-2xl font-black text-[#15803D]">
                {entry.weighmentStatus === 'COMPLETED'
                  ? formatINR(entry.purchaseAmount || 0)
                  : 'Pending'}
              </p>
              <p className="text-[11px] font-semibold text-slate-600">
                Rate Locked: {formatINR(entry.appliedRatePerQuintal || 0)}/Qtl
              </p>
            </div>
          </div>

          {/* Two-Stage Operational Trail */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-600">
                  <Truck className="h-4 w-4 text-[#15803D]" />
                  Stage 1 · Loaded Weighment
                </span>
                <span className="rounded bg-slate-100 px-2 py-0.5 font-bold text-slate-700">
                  {entry.loadedWeightShiftSnapshot?.shiftName || formatShiftLabel(loadedShift)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Loaded Timestamp</span>
                <span className="font-semibold text-slate-900">
                  {formatISTDateTime(entry.loadedAt)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Entered By Operator</span>
                <span className="font-semibold text-slate-900">
                  {entry.loadedWeightEnteredBySnapshot?.fullName ||
                    entry.recordedBy?.fullName ||
                    '—'}{' '}
                  {entry.loadedWeightEnteredBySnapshot?.employeeId
                    ? `(${entry.loadedWeightEnteredBySnapshot.employeeId})`
                    : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Vehicle / Trolley</span>
                <span className="font-mono font-bold text-slate-900">
                  {entry.vehicleNumber}
                  {entry.trolleyNumber ? ` · ${entry.trolleyNumber}` : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Cane Variety / Driver</span>
                <span className="font-semibold text-slate-800">
                  {entry.caneVariety} · {entry.driverName || '—'}
                </span>
              </div>
              {entry.remarks && (
                <div className="rounded-lg bg-slate-50 p-2.5 text-slate-600">
                  <span className="font-semibold">Gate Notes:</span> {entry.remarks}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-600">
                  {entry.weighmentStatus === 'COMPLETED' ? (
                    <Scale className="h-4 w-4 text-[#15803D]" />
                  ) : (
                    <Hourglass className="h-4 w-4 text-amber-600" />
                  )}
                  Stage 2 · Empty Tare Completion
                </span>
                {emptyShift && (
                  <span className="rounded bg-[#DCFCE7] px-2 py-0.5 font-bold text-[#14532D]">
                    {entry.emptyWeightShiftSnapshot?.shiftName || formatShiftLabel(emptyShift)}
                  </span>
                )}
              </div>

              {entry.weighmentStatus === 'COMPLETED' ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Completed Timestamp</span>
                    <span className="font-semibold text-slate-900">
                      {formatISTDateTime(entry.completedAt || entry.emptyAt)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Completed By Operator</span>
                    <span className="font-semibold text-slate-900">
                      {entry.emptyWeightEnteredBySnapshot?.fullName ||
                        entry.completedBy?.fullName ||
                        '—'}{' '}
                      {entry.emptyWeightEnteredBySnapshot?.employeeId
                        ? `(${entry.emptyWeightEnteredBySnapshot.employeeId})`
                        : ''}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Rate Snapshot Source</span>
                    <span className="font-semibold text-slate-900">
                      {entry.rateConfig?.rateCode || 'Locked Snapshot'}{' '}
                      {entry.rateEffectiveDate
                        ? `(${formatISTDate(entry.rateEffectiveDate)})`
                        : ''}
                    </span>
                  </div>
                  {entry.inactiveFarmerOverride && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-amber-900 font-semibold">
                      Completed with Master Admin Inactive-Farmer Override.
                    </div>
                  )}
                  {entry.completionRemarks && (
                    <div className="rounded-lg bg-slate-50 p-2.5 text-slate-600">
                      <span className="font-semibold">Completion Remarks:</span>{' '}
                      {entry.completionRemarks}
                    </div>
                  )}
                </>
              ) : (
                <div className="py-6 text-center text-slate-500">
                  <p className="font-semibold text-amber-700">
                    Waiting for Empty Trolley Tare Weighment
                  </p>
                  <p className="mt-1">
                    Can be completed in the current or any subsequent shift without losing loaded history.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Audit & Activity Timeline */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="flex items-center gap-2 border-b border-slate-100 pb-3 text-sm font-bold text-slate-900">
              <Activity className="h-4 w-4 text-[#15803D]" />
              Receipt Audit &amp; Activity History
            </h2>

            {activityLogs.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No detailed activity events logged yet for this receipt.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {activityLogs.map((log) => (
                  <div
                    key={log._id}
                    className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-800">{log.description}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Action: <span className="font-mono">{log.action}</span> · Actor:{' '}
                        {log.actorUsername} ({log.actorRole})
                      </p>
                    </div>
                    <span className="text-[11px] text-slate-500">
                      {formatISTDateTime(log.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Farmer Context & Governance Notice */}
        <div className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3 text-xs">
            <h3 className="border-b border-slate-100 pb-2.5 text-sm font-bold text-slate-900">
              Farmer Procurement Account
            </h3>
            <div>
              <p className="font-mono font-bold text-[#15803D]">{entry.farmerIdCode}</p>
              <p className="text-base font-extrabold text-slate-900">{entry.farmerName}</p>
              {farmerObj && (
                <p className="mt-0.5 text-slate-600">
                  {farmerObj.village}
                  {farmerObj.district ? `, ${farmerObj.district}` : ''}
                </p>
              )}
            </div>

            {farmerSummary && (
              <div className="space-y-2 rounded-xl bg-slate-50 p-3.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Completed Trolleys</span>
                  <span className="font-bold text-slate-900">
                    {formatNumber(farmerSummary.completedTrolleys)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Cane Supplied</span>
                  <span className="font-bold text-slate-900">
                    {formatNumber(farmerSummary.totalSugarcaneQuintals, 2)} Qtl
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Purchases</span>
                  <span className="font-bold text-slate-900">
                    {formatINR(farmerSummary.totalPurchaseAmount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Outstanding Payable</span>
                  <span className="font-extrabold text-[#15803D]">
                    {formatINR(farmerSummary.outstandingAmount)}
                  </span>
                </div>
              </div>
            )}

            {farmerObj?._id && (
              <Link
                href={`${basePath}/farmers/${farmerObj._id}`}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                View Complete Farmer Ledger &amp; History
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-xs text-slate-600 space-y-2">
            <div className="flex items-center gap-2 font-bold text-slate-800">
              <ShieldCheck className="h-4 w-4 text-[#15803D]" />
              Record Integrity &amp; Upcoming Approvals
            </div>
            <p className="leading-relaxed">
              Saved weighment records are protected against unauthorized edits or deletions. Formal Receipt Correction &amp; Cancellation Request approvals will be activated in the dedicated Approval Phase.
            </p>
            <button
              type="button"
              disabled
              className="w-full rounded-xl border border-slate-300 bg-white/70 py-2 text-xs font-semibold text-slate-400 cursor-not-allowed"
            >
              Request Receipt Correction (Upcoming Phase)
            </button>
          </div>
        </div>
      </div>

      <LoadedSlipModal
        entryId={slipModalOpen ? entry._id : null}
        onClose={() => setSlipModalOpen(false)}
      />
      <CompletedReceiptModal
        entryId={receiptModalOpen ? entry._id : null}
        portalMode={portalMode}
        onClose={() => setReceiptModalOpen(false)}
      />
    </div>
  );
}
