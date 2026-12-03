'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { jsPDF } from 'jspdf';
import {
  ArrowLeftRight,
  Download,
  ExternalLink,
  Hourglass,
  Loader2,
  Printer,
  Scale,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient, extractApiError } from '@/lib/api';
import { CompletedReceiptData, LoadedSlipData } from '@/types';
import {
  formatINR,
  formatISTDate,
  formatISTDateTime,
  formatNumber,
  formatShiftLabel,
} from '@/lib/format';
import { StatusBadge } from '@/components/ui/StatusBadge';

function LoadedSlipInner({
  entryId,
  onClose,
}: {
  entryId: string;
  onClose: () => void;
}) {
  const [slip, setSlip] = useState<LoadedSlipData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiClient.get<{ data: LoadedSlipData }>(
          `/weighments/${entryId}/loaded-slip`
        );
        if (!cancelled) {
          setSlip(res.data.data);
          setIsLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(extractApiError(err, 'Failed to load temporary weight slip.').message);
          setIsLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [entryId]);

  const handleDownloadPdf = () => {
    if (!slip) return;
    const e = slip.entry;
    const doc = new jsPDF({ unit: 'mm', format: 'a5', orientation: 'portrait' });
    doc.setFillColor(21, 128, 61);
    doc.rect(10, 10, 128, 18, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.text(slip.factoryName, 14, 18);
    doc.setFontSize(8);
    doc.text('TEMPORARY LOADED WEIGHT SLIP (WEIGHMENT IN PROGRESS)', 14, 24);

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(9.5);
    let y = 37;
    const rows = [
      ['Receipt Number', e.receiptNumber],
      ['Status', 'PENDING EMPTY WEIGHMENT'],
      ['Farmer ID / Name', `${e.farmerIdCode} — ${e.farmerName}`],
      ['Village / Mobile', `${e.village || '—'} · ${e.mobileMasked || '—'}`],
      ['Season', e.seasonCode || 'Active Season'],
      ['Vehicle / Trolley', `${e.vehicleNumber}${e.trolleyNumber ? ` (${e.trolleyNumber})` : ''}`],
      ['Cane Variety / Driver', `${e.caneVariety} · ${e.driverName || 'Self / N/A'}`],
      ['Loaded Weight', `${formatNumber(e.loadedWeightKg)} kg (${formatNumber(e.loadedWeightKg / 100, 2)} Qtl)`],
      ['Loaded Shift / Time', `${e.loadedShiftLabel} · ${formatISTDateTime(e.loadedAt)}`],
      ['Recorded By', `${e.loadedOperatorName}${e.loadedOperatorCode ? ` (${e.loadedOperatorCode})` : ''}`],
      ['Rate Snapshot Locked', `Rs ${formatNumber(e.appliedRatePerQuintal, 2)} / Quintal`],
    ];

    for (const [label, val] of rows) {
      doc.setFont('helvetica', 'bold');
      doc.text(`${label}:`, 12, y);
      doc.setFont('helvetica', 'normal');
      doc.text(String(val).slice(0, 48), 58, y);
      y += 7;
    }

    doc.setFillColor(254, 243, 199);
    doc.rect(10, y + 4, 128, 16, 'F');
    doc.setTextColor(146, 64, 14);
    doc.setFontSize(8);
    const wrapped = doc.splitTextToSize(slip.disclaimer, 122);
    doc.text(wrapped, 13, y + 10);

    doc.save(`${e.receiptNumber}-Loaded-Slip.pdf`);
    toast.success('Loaded weight slip PDF downloaded.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 print:static print:bg-white print:p-0">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl print:max-h-none print:border-none print:shadow-none">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 print:hidden">
          <div className="flex items-center gap-2">
            <Hourglass className="h-5 w-5 text-amber-600" />
            <h3 className="text-base font-bold text-slate-900">Temporary Loaded Weight Slip</h3>
          </div>
          <div className="flex items-center gap-2">
            {slip && (
              <>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  PDF
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#14532D]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Slip
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500">
              <Loader2 className="mb-2 h-6 w-6 animate-spin text-[#15803D]" />
              <p className="text-sm">Loading temporary weighment slip...</p>
            </div>
          ) : error || !slip ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error || 'Unable to load temporary slip.'}
            </div>
          ) : (
            <div className="space-y-4 rounded-xl border border-slate-200 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-dashed border-slate-300 pb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
                    {slip.factoryName}
                  </p>
                  <h4 className="mt-0.5 text-lg font-extrabold text-slate-900">
                    TEMPORARY LOADED WEIGHT SLIP
                  </h4>
                  <p className="text-xs text-slate-500">{slip.factoryTagline}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-base font-bold text-slate-900">
                    {slip.entry.receiptNumber}
                  </p>
                  <div className="mt-1">
                    <StatusBadge status={slip.entry.weighmentStatus} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Farmer Details
                  </p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {slip.entry.farmerName}
                  </p>
                  <p className="font-mono text-xs text-slate-600">{slip.entry.farmerIdCode}</p>
                  <p className="mt-1 text-xs text-slate-600">
                    {slip.entry.village || '—'} · Mob: {slip.entry.mobileMasked || '—'}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Vehicle & Cane
                  </p>
                  <p className="mt-1 font-mono font-semibold text-slate-900">
                    {slip.entry.vehicleNumber}
                  </p>
                  <p className="text-xs text-slate-600">
                    Trolley: {slip.entry.trolleyNumber || '—'} · Variety: {slip.entry.caneVariety}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Driver: {slip.entry.driverName || '—'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-medium text-amber-800">Gross Loaded Weight</p>
                  <p className="mt-0.5 text-xl font-extrabold text-slate-900">
                    {formatNumber(slip.entry.loadedWeightKg)} kg
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-amber-800">Recorded In Shift</p>
                  <p className="mt-0.5 text-sm font-bold text-slate-900">
                    {slip.entry.loadedShiftLabel}
                  </p>
                  <p className="text-xs text-slate-600">
                    {formatISTDateTime(slip.entry.loadedAt)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-amber-800">Operator & Rate Snapshot</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">
                    {slip.entry.loadedOperatorName}
                  </p>
                  <p className="text-xs text-slate-600">
                    Locked Rate: {formatINR(slip.entry.appliedRatePerQuintal)}/Qtl
                  </p>
                </div>
              </div>

              {slip.entry.remarks && (
                <p className="text-xs text-slate-600">
                  <span className="font-semibold text-slate-700">Remarks:</span> {slip.entry.remarks}
                </p>
              )}

              <div className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                {slip.disclaimer}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function LoadedSlipModal({
  entryId,
  onClose,
}: {
  entryId: string | null;
  onClose: () => void;
}) {
  if (!entryId) return null;
  return <LoadedSlipInner entryId={entryId} onClose={onClose} />;
}

function CompletedReceiptInner({
  entryId,
  portalMode,
  onClose,
}: {
  entryId: string;
  portalMode: 'ADMIN' | 'EMPLOYEE';
  onClose: () => void;
}) {
  const [receipt, setReceipt] = useState<CompletedReceiptData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiClient.get<{ data: CompletedReceiptData }>(
          `/weighments/${entryId}/receipt`
        );
        if (!cancelled) {
          setReceipt(res.data.data);
          setIsLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(extractApiError(err, 'Failed to load temporary weight slip.').message);
          setIsLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [entryId]);

  const handleDownloadPdf = () => {
    if (!receipt) return;
    const e = receipt.entry;
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });

    doc.setFillColor(20, 83, 45);
    doc.rect(12, 12, 186, 22, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.text(receipt.factoryName, 17, 21);
    doc.setFontSize(9);
    doc.text('SUGARCANE PROCUREMENT RECEIPT (COMPLETED WEIGHMENT SLIP)', 17, 28);

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(10);
    let y = 44;

    const pairs: Array<[string, string]> = [
      ['Receipt Number', e.receiptNumber],
      ['Season', `${e.seasonCode || 'Active'} ${e.seasonName ? `(${e.seasonName})` : ''}`],
      ['Farmer ID & Name', `${e.farmerIdCode} — ${e.farmerName}`],
      ['Village & District', `${e.village || '—'}, ${e.district || '—'} · Mob: ${e.mobileMasked || '—'}`],
      ['Vehicle & Trolley', `${e.vehicleNumber}${e.trolleyNumber ? ` · ${e.trolleyNumber}` : ''}`],
      ['Sugarcane Variety', e.caneVariety],
      ['Loaded Weight', `${formatNumber(e.loadedWeightKg)} kg · ${formatShiftLabel(e.loadedShiftCode)} · ${formatISTDateTime(e.loadedAt)}`],
      ['Loaded Operator', `${e.loadedOperatorName}${e.loadedOperatorCode ? ` (${e.loadedOperatorCode})` : ''}`],
      ['Empty Weight (Tare)', `${formatNumber(e.emptyWeightKg)} kg · ${formatShiftLabel(e.emptyShiftCode)} · ${formatISTDateTime(e.emptyAt || e.completedAt)}`],
      ['Empty Operator', `${e.emptyOperatorName}${e.emptyOperatorCode ? ` (${e.emptyOperatorCode})` : ''}`],
      ['Net Sugarcane Weight', `${formatNumber(e.netWeightKg)} kg (${formatNumber(e.netWeightQuintals, 2)} Quintals)`],
      ['Applied Cane Rate', `Rs ${formatNumber(e.appliedRatePerQuintal, 2)} / Quintal (${e.rateCode || 'Snapshot'})`],
      ['Total Purchase Amount', `Rs ${formatNumber(e.purchaseAmount, 2)} INR`],
      ['Payment Status', `${e.paymentStatus}${e.isCrossShiftCompleted ? ' · Cross-Shift Completion' : ''}`],
    ];

    for (const [k, v] of pairs) {
      doc.setFont('helvetica', 'bold');
      doc.text(`${k}:`, 14, y);
      doc.setFont('helvetica', 'normal');
      doc.text(String(v), 68, y);
      y += 8;
    }

    doc.setDrawColor(203, 213, 225);
    doc.line(14, y + 2, 196, y + 2);
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    const wrapped = doc.splitTextToSize(receipt.disclaimer, 180);
    doc.text(wrapped, 14, y + 10);

    doc.text('Weighbridge Operator Sign', 14, y + 32);
    doc.text('Farmer / Representative Sign', 140, y + 32);

    doc.save(`${e.receiptNumber}-Procurement-Receipt.pdf`);
    toast.success('Completed procurement receipt PDF downloaded.');
  };

  const detailHref =
    portalMode === 'ADMIN'
      ? `/master-admin/receipts/${entryId}`
      : `/employee/receipts/${entryId}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 print:static print:bg-white print:p-0">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl print:max-h-none print:border-none print:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-6 py-4 print:hidden">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-[#15803D]" />
            <h3 className="text-base font-bold text-slate-900">
              Completed Sugarcane Procurement Receipt
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {receipt && (
              <>
                <Link
                  href={detailHref}
                  onClick={onClose}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Full View
                </Link>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#14532D]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Receipt
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500">
              <Loader2 className="mb-2 h-6 w-6 animate-spin text-[#15803D]" />
              <p className="text-sm">Loading procurement receipt...</p>
            </div>
          ) : error || !receipt ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error || 'Unable to load procurement receipt.'}
            </div>
          ) : (
            <div className="space-y-4 rounded-xl border border-slate-200 p-5">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
                    {receipt.factoryName}
                  </p>
                  <h4 className="mt-0.5 text-lg font-extrabold text-slate-900">
                    SUGARCANE PROCUREMENT RECEIPT
                  </h4>
                  <p className="text-xs text-slate-500">{receipt.factoryAddress}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-lg font-bold text-slate-900">
                    {receipt.entry.receiptNumber}
                  </p>
                  <p className="text-xs text-slate-500">
                    Season: {receipt.entry.seasonCode || 'Active'} ·{' '}
                    {formatISTDate(receipt.entry.completedAt || receipt.entry.emptyAt)}
                  </p>
                  <div className="mt-1.5 flex flex-wrap justify-end gap-1.5">
                    <StatusBadge status={receipt.entry.weighmentStatus} />
                    <StatusBadge status={receipt.entry.paymentStatus} />
                    {receipt.entry.isCrossShiftCompleted && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
                        <ArrowLeftRight className="h-3 w-3" />
                        Cross-Shift
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Farmer & Vehicle */}
              <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-lg bg-slate-50 p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Farmer Information
                  </p>
                  <p className="mt-1 font-bold text-slate-900">{receipt.entry.farmerName}</p>
                  <p className="font-mono text-xs text-slate-600">{receipt.entry.farmerIdCode}</p>
                  <p className="mt-1 text-xs text-slate-600">
                    {receipt.entry.village || '—'}
                    {receipt.entry.district ? `, ${receipt.entry.district}` : ''} · Mob:{' '}
                    {receipt.entry.mobileMasked || '—'}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Transport & Cane Variety
                  </p>
                  <p className="mt-1 font-mono font-bold text-slate-900">
                    {receipt.entry.vehicleNumber}
                  </p>
                  <p className="text-xs text-slate-600">
                    Trolley: {receipt.entry.trolleyNumber || '—'} · Variety:{' '}
                    <span className="font-semibold text-slate-800">{receipt.entry.caneVariety}</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Driver: {receipt.entry.driverName || '—'}
                  </p>
                </div>
              </div>

              {/* Two-stage weighment details */}
              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase tracking-wide text-slate-500">
                      Stage 1 · Loaded Weighment
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                      {receipt.entry.loadedShiftLabel}
                    </span>
                  </div>
                  <p className="mt-1.5 text-lg font-extrabold text-slate-900">
                    {formatNumber(receipt.entry.loadedWeightKg)} kg
                  </p>
                  <p className="mt-1 text-slate-600">
                    Operator: <span className="font-semibold">{receipt.entry.loadedOperatorName}</span>{' '}
                    {receipt.entry.loadedOperatorCode ? `(${receipt.entry.loadedOperatorCode})` : ''}
                  </p>
                  <p className="text-slate-500">{formatISTDateTime(receipt.entry.loadedAt)}</p>
                </div>

                <div className="rounded-lg border border-[#15803D]/25 bg-[#DCFCE7]/30 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase tracking-wide text-[#14532D]">
                      Stage 2 · Empty Tare Completion
                    </span>
                    <span className="rounded bg-[#DCFCE7] px-2 py-0.5 font-semibold text-[#14532D]">
                      {receipt.entry.emptyShiftLabel}
                    </span>
                  </div>
                  <p className="mt-1.5 text-lg font-extrabold text-slate-900">
                    {formatNumber(receipt.entry.emptyWeightKg)} kg
                  </p>
                  <p className="mt-1 text-slate-700">
                    Operator: <span className="font-semibold">{receipt.entry.emptyOperatorName}</span>{' '}
                    {receipt.entry.emptyOperatorCode ? `(${receipt.entry.emptyOperatorCode})` : ''}
                  </p>
                  <p className="text-slate-600">
                    {formatISTDateTime(receipt.entry.emptyAt || receipt.entry.completedAt)}
                  </p>
                </div>
              </div>

              {/* Financial Summary */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#15803D]/20 bg-[#DCFCE7]/40 p-4 sm:grid-cols-4">
                <div>
                  <p className="text-xs font-medium text-slate-600">Net Cane (kg)</p>
                  <p className="mt-0.5 text-lg font-extrabold text-slate-900">
                    {formatNumber(receipt.entry.netWeightKg)} kg
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-600">Net Cane (Quintals)</p>
                  <p className="mt-0.5 text-lg font-extrabold text-slate-900">
                    {formatNumber(receipt.entry.netWeightQuintals, 2)} Qtl
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-600">Applied Rate</p>
                  <p className="mt-0.5 text-base font-bold text-slate-900">
                    {formatINR(receipt.entry.appliedRatePerQuintal)}/Qtl
                  </p>
                  {receipt.entry.rateEffectiveDate && (
                    <p className="text-[11px] text-slate-500">
                      w.e.f {formatISTDate(receipt.entry.rateEffectiveDate)}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-medium text-[#14532D]">Total Purchase Amount</p>
                  <p className="mt-0.5 text-xl font-black text-[#15803D]">
                    {formatINR(receipt.entry.purchaseAmount)}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                {receipt.disclaimer}
              </div>

              <div className="hidden justify-between pt-8 text-xs text-slate-600 print:flex">
                <div className="border-t border-slate-400 pt-1">Weighbridge Operator Signature</div>
                <div className="border-t border-slate-400 pt-1">Farmer / Representative Signature</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function CompletedReceiptModal({
  entryId,
  portalMode,
  onClose,
}: {
  entryId: string | null;
  portalMode: 'ADMIN' | 'EMPLOYEE';
  onClose: () => void;
}) {
  if (!entryId) return null;
  return <CompletedReceiptInner entryId={entryId} portalMode={portalMode} onClose={onClose} />;
}
