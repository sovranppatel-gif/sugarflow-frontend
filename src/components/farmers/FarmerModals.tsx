'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import {
  AlertTriangle,
  Download,
  Edit3,
  FileText,
  Loader2,
  Power,
  Printer,
  QrCode,
  Save,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient, extractApiError } from '@/lib/api';
import {
  FarmerCardData,
  FarmerRecord,
  FarmerStatementData,
} from '@/types';
import { formatINR, formatISTDateDDMMYYYY, formatNumber } from '@/lib/format';
import { StatusBadge } from '@/components/ui/StatusBadge';

// 1. Master Admin Direct Edit Farmer Modal
function EditFarmerModalInner({
  farmer,
  onClose,
  onSuccess,
}: {
  farmer: FarmerRecord;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [form, setForm] = useState({
    fullName: farmer.fullName,
    fathersName: farmer.fathersName || '',
    mobile: farmer.mobile,
    alternateMobile: farmer.alternateMobile || '',
    village: farmer.village,
    district: farmer.district || '',
    state: farmer.state || 'Madhya Pradesh',
    address: farmer.address || '',
    pinCode: farmer.pinCode || '',
    bankAccountHolderName: farmer.bankAccountHolderName || '',
    bankName: farmer.bankName || '',
    bankBranchName: farmer.bankBranchName || '',
    bankAccountNumber: '',
    confirmBankAccountNumber: '',
    ifscCode: farmer.ifscCode || '',
    bankAccountType: farmer.bankAccountType || '',
    sugarcaneVariety: farmer.sugarcaneVariety || '',
    preferredTractorNumber: farmer.preferredTractorNumber || '',
    remarks: farmer.remarks || '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.bankAccountNumber && form.bankAccountNumber !== form.confirmBankAccountNumber) {
      toast.error('New bank account numbers do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = { ...form };
      if (!form.bankAccountNumber.trim()) {
        delete payload.bankAccountNumber;
        delete payload.confirmBankAccountNumber;
      }
      await apiClient.patch(`/farmers/${farmer._id}`, payload);
      toast.success('Farmer record updated.');
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to update farmer record.').message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-3xl rounded-xl border border-slate-200 bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#15803D]">
              <Edit3 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">
                Edit Farmer · {farmer.fullName} ({farmer.farmerId})
              </h3>
              <p className="text-xs text-[#64748B]">
                Farmer ID is immutable. Leave Bank Account Number blank to keep existing encrypted account.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-semibold text-[#0F172A]">Farmer Name *</label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0F172A]">Father&apos;s Name</label>
              <input
                type="text"
                value={form.fathersName}
                onChange={(e) => setForm({ ...form, fathersName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0F172A]">Mobile *</label>
              <input
                type="text"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0F172A]">Village *</label>
              <input
                type="text"
                value={form.village}
                onChange={(e) => setForm({ ...form, village: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0F172A]">District</label>
              <input
                type="text"
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0F172A]">State</label>
              <input
                type="text"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold text-[#0F172A]">Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0F172A]">Preferred Tractor</label>
              <input
                type="text"
                value={form.preferredTractorNumber}
                onChange={(e) => setForm({ ...form, preferredTractorNumber: e.target.value.toUpperCase() })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 uppercase"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <p className="mb-2 font-bold text-[#0F172A]">
              Bank Details (Current: {farmer.bankAccountMasked})
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block font-semibold text-[#0F172A]">Account Holder</label>
                <input
                  type="text"
                  value={form.bankAccountHolderName}
                  onChange={(e) => setForm({ ...form, bankAccountHolderName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#0F172A]">Bank Name</label>
                <input
                  type="text"
                  value={form.bankName}
                  onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#0F172A]">IFSC Code</label>
                <input
                  type="text"
                  value={form.ifscCode}
                  onChange={(e) => setForm({ ...form, ifscCode: e.target.value.toUpperCase() })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono uppercase"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#0F172A]">
                  New Account Number (Optional)
                </label>
                <input
                  type="text"
                  value={form.bankAccountNumber}
                  onChange={(e) => setForm({ ...form, bankAccountNumber: e.target.value })}
                  placeholder="Leave blank to retain"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#0F172A]">
                  Confirm New Account
                </label>
                <input
                  type="text"
                  value={form.confirmBankAccountNumber}
                  onChange={(e) => setForm({ ...form, confirmBankAccountNumber: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#0F172A]">Remarks</label>
                <input
                  type="text"
                  value={form.remarks}
                  onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 font-semibold text-white hover:bg-[#14532D] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function EditFarmerAdminModal({
  farmer,
  isOpen,
  onClose,
  onSuccess,
}: {
  farmer: FarmerRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  if (!isOpen || !farmer) return null;
  return <EditFarmerModalInner key={farmer._id} farmer={farmer} onClose={onClose} onSuccess={onSuccess} />;
}

// 2. Employee Farmer Profile Update Request Modal
function FarmerUpdateRequestModalInner({
  farmer,
  onClose,
  onSuccess,
}: {
  farmer: FarmerRecord;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [fullName, setFullName] = useState(farmer.fullName);
  const [mobile, setMobile] = useState(farmer.mobile);
  const [village, setVillage] = useState(farmer.village);
  const [address, setAddress] = useState(farmer.address || '');
  const [preferredTractorNumber, setPreferredTractorNumber] = useState(
    farmer.preferredTractorNumber || ''
  );
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const proposedChanges: Record<string, string> = {};
    if (fullName.trim() !== farmer.fullName) proposedChanges.fullName = fullName.trim();
    if (mobile.trim() !== farmer.mobile) proposedChanges.mobile = mobile.trim();
    if (village.trim() !== farmer.village) proposedChanges.village = village.trim();
    if (address.trim() !== (farmer.address || '')) proposedChanges.address = address.trim();
    if (preferredTractorNumber.trim() !== (farmer.preferredTractorNumber || '')) {
      proposedChanges.preferredTractorNumber = preferredTractorNumber.trim().toUpperCase();
    }

    if (Object.keys(proposedChanges).length === 0) {
      toast.error('Please modify at least one field before submitting a request.');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post(`/farmers/${farmer._id}/update-request`, {
        proposedChanges,
        reason: reason.trim(),
      });
      toast.success('Profile update request submitted for Master Admin approval.');
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to submit update request.').message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-[#0F172A]">
              Request Farmer Profile Update
            </h3>
            <p className="text-xs text-[#64748B]">
              {farmer.fullName} ({farmer.farmerId}) · Changes apply only after Master Admin approval.
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">Farmer Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Mobile Number</label>
              <input
                type="text"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Village</label>
              <input
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Preferred Tractor</label>
              <input
                type="text"
                value={preferredTractorNumber}
                onChange={(e) => setPreferredTractorNumber(e.target.value.toUpperCase())}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 uppercase"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold">Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold">Reason for Change *</label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why this farmer record needs updating..."
              required
              minLength={5}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <p className="text-[11px] text-[#64748B]">
            Note: Bank account updates require direct Master Admin verification and cannot be requested here.
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 font-semibold text-white hover:bg-[#14532D] disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Submit Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function FarmerUpdateRequestModal({
  farmer,
  isOpen,
  onClose,
  onSuccess,
}: {
  farmer: FarmerRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  if (!isOpen || !farmer) return null;
  return (
    <FarmerUpdateRequestModalInner
      key={farmer._id}
      farmer={farmer}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

// 3. Farmer Activate / Deactivate Modal
function FarmerStatusModalInner({
  farmer,
  targetStatus,
  onClose,
  onSuccess,
}: {
  farmer: FarmerRecord;
  targetStatus: 'ACTIVE' | 'INACTIVE';
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const isDeactivating = targetStatus === 'INACTIVE';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDeactivating && reason.trim().length < 3) {
      toast.error('Please enter a reason for deactivation.');
      return;
    }
    setSubmitting(true);
    try {
      await apiClient.patch(`/farmers/${farmer._id}/status`, {
        status: targetStatus,
        reason: reason.trim(),
      });
      toast.success(
        isDeactivating
          ? `Farmer ${farmer.farmerId} deactivated.`
          : `Farmer ${farmer.farmerId} reactivated.`
      );
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to update farmer status.').message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                isDeactivating ? 'bg-red-50 text-[#DC2626]' : 'bg-[#DCFCE7] text-[#15803D]'
              }`}
            >
              {isDeactivating ? <AlertTriangle className="h-4 w-4" /> : <Power className="h-4 w-4" />}
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">
                {isDeactivating ? 'Deactivate Farmer Account' : 'Activate Farmer Account'}
              </h3>
              <p className="text-xs text-[#64748B]">
                {farmer.fullName} ({farmer.farmerId})
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <p className="text-[#64748B]">
            {isDeactivating
              ? 'Inactive farmers remain searchable and retain all procurement, payment, and ledger records.'
              : 'Reactivating allows this farmer account to be used for upcoming procurement.'}
          </p>
          <div>
            <label className="mb-1 block font-semibold text-[#0F172A]">
              {isDeactivating ? 'Deactivation Reason *' : 'Activation Remarks (Optional)'}
            </label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required={isDeactivating}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 font-semibold cursor-pointer">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 font-semibold text-white cursor-pointer ${
                isDeactivating ? 'bg-[#DC2626] hover:bg-red-700' : 'bg-[#15803D] hover:bg-[#14532D]'
              }`}
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {isDeactivating ? 'Confirm Deactivation' : 'Confirm Activation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function FarmerStatusModal({
  farmer,
  targetStatus,
  isOpen,
  onClose,
  onSuccess,
}: {
  farmer: FarmerRecord | null;
  targetStatus: 'ACTIVE' | 'INACTIVE';
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  if (!isOpen || !farmer) return null;
  return (
    <FarmerStatusModalInner
      key={`${farmer._id}-${targetStatus}`}
      farmer={farmer}
      targetStatus={targetStatus}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

// 4. Printable Farmer Registration Card + QR Modal (Compact & A4 + PDF)
function FarmerCardModalInner({
  farmerIdParam,
  onClose,
}: {
  farmerIdParam: string;
  onClose: () => void;
}) {
  const [card, setCard] = useState<FarmerCardData | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [printLayout, setPrintLayout] = useState<'CARD' | 'A4'>('CARD');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiClient
      .get(`/farmers/${farmerIdParam}/card`)
      .then(async (res) => {
        const cardData: FarmerCardData = res.data?.data?.card;
        if (!active || !cardData) return;
        setCard(cardData);
        const qrUrl = await QRCode.toDataURL(cardData.qrPayload, {
          width: 180,
          margin: 1,
          color: { dark: '#14532D', light: '#FFFFFF' },
        });
        if (active) setQrDataUrl(qrUrl);
      })
      .catch(() => toast.error('Failed to load farmer card.'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [farmerIdParam]);

  const handleDownloadPdf = () => {
    if (!card) return;
    const isCompact = printLayout === 'CARD';
    const doc = new jsPDF({
      orientation: isCompact ? 'landscape' : 'portrait',
      unit: 'mm',
      format: isCompact ? [85.6, 54] : 'a4',
    });

    if (isCompact) {
      doc.setFillColor(21, 128, 61);
      doc.rect(0, 0, 85.6, 12, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9);
      doc.text('SugarFlow ERP', 4, 6);
      doc.setFontSize(6.5);
      doc.text(card.factoryName, 4, 10);

      doc.setTextColor(15, 23, 42);
      doc.setFontSize(8.5);
      doc.text(card.fullName, 4, 19);
      doc.setFontSize(7.5);
      doc.setTextColor(21, 128, 61);
      doc.text(`Farmer ID: ${card.farmerId}`, 4, 24);
      doc.setTextColor(71, 85, 105);
      doc.setFontSize(6.8);
      doc.text(`Village: ${card.village}`, 4, 30);
      doc.text(`Mobile: ${card.mobileMasked}`, 4, 35);
      doc.text(`Reg. Date: ${formatISTDateDDMMYYYY(card.registrationDate)}`, 4, 40);

      if (qrDataUrl) {
        doc.addImage(qrDataUrl, 'PNG', 58, 16, 23, 23);
      }
      doc.setFontSize(5.5);
      doc.text('Permanent Grower Card', 4, 49);
    } else {
      doc.setFillColor(21, 128, 61);
      doc.rect(14, 14, 182, 18, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.text('SugarFlow ERP — Farmer Registration Card', 20, 24);
      doc.setFontSize(9);
      doc.text(card.factoryName, 20, 29.5);

      doc.setDrawColor(203, 213, 225);
      doc.rect(14, 36, 182, 72);
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(12);
      doc.text(card.fullName, 20, 48);
      doc.setTextColor(21, 128, 61);
      doc.setFontSize(11);
      doc.text(`Permanent Farmer ID: ${card.farmerId}`, 20, 56);
      doc.setTextColor(71, 85, 105);
      doc.setFontSize(10);
      doc.text(`Village: ${card.village}`, 20, 66);
      doc.text(`District / State: ${card.district || ''}, ${card.state || ''}`, 20, 74);
      doc.text(`Masked Mobile: ${card.mobileMasked}`, 20, 82);
      doc.text(`Registered On: ${formatISTDateDDMMYYYY(card.registrationDate)}`, 20, 90);
      if (qrDataUrl) {
        doc.addImage(qrDataUrl, 'PNG', 145, 44, 42, 42);
      }
    }

    doc.save(`${card.farmerId}-Card-${printLayout}.pdf`);
    toast.success('Farmer Card PDF downloaded.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 print:hidden">
          <div className="flex items-center gap-2">
            <QrCode className="h-4 w-4 text-[#15803D]" />
            <h3 className="text-sm font-bold text-[#0F172A]">Farmer Registration Card</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        {loading || !card ? (
          <p className="py-10 text-center text-xs text-[#64748B]">Generating farmer card &amp; QR code...</p>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between text-xs print:hidden">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPrintLayout('CARD')}
                  className={`rounded-md px-3 py-1 font-semibold cursor-pointer ${
                    printLayout === 'CARD'
                      ? 'bg-[#15803D] text-white'
                      : 'border border-slate-300 text-[#0F172A]'
                  }`}
                >
                  Compact Card
                </button>
                <button
                  type="button"
                  onClick={() => setPrintLayout('A4')}
                  className={`rounded-md px-3 py-1 font-semibold cursor-pointer ${
                    printLayout === 'A4'
                      ? 'bg-[#15803D] text-white'
                      : 'border border-slate-300 text-[#0F172A]'
                  }`}
                >
                  A4 Sheet
                </button>
              </div>
              <span className="text-[11px] text-[#64748B]">QR encodes Farmer ID only</span>
            </div>

            {/* Printable Card Preview */}
            <div
              className={`mx-auto overflow-hidden rounded-xl border-2 border-[#15803D] bg-white shadow-xs ${
                printLayout === 'CARD' ? 'max-w-md' : 'w-full'
              }`}
            >
              <div className="flex items-center justify-between bg-[#15803D] px-4 py-3 text-white">
                <div>
                  <p className="text-sm font-bold tracking-tight">SugarFlow ERP</p>
                  <p className="text-[11px] text-[#DCFCE7]">{card.factoryName}</p>
                </div>
                <span className="rounded bg-white/20 px-2 py-0.5 text-[10px] font-bold">
                  GROWER ID CARD
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 p-4">
                <div className="space-y-1.5 text-xs">
                  <p className="text-base font-bold text-[#0F172A]">{card.fullName}</p>
                  <p className="font-mono text-sm font-bold text-[#15803D]">{card.farmerId}</p>
                  <p className="text-[#64748B]">
                    Village: <strong className="text-[#0F172A]">{card.village}</strong>
                  </p>
                  <p className="text-[#64748B]">
                    Mobile: <strong className="text-[#0F172A]">{card.mobileMasked}</strong>
                  </p>
                  <p className="text-[#64748B]">
                    Reg. Date:{' '}
                    <strong className="text-[#0F172A]">
                      {formatISTDateDDMMYYYY(card.registrationDate)}
                    </strong>
                  </p>
                </div>

                {qrDataUrl && (
                  <div className="shrink-0 rounded-lg border border-slate-200 p-1.5 bg-white text-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={qrDataUrl} alt={`QR for ${card.farmerId}`} className="h-24 w-24" />
                    <p className="mt-0.5 font-mono text-[9px] font-bold text-[#14532D]">
                      {card.farmerId}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Farmer Card
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Download Farmer Card PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function FarmerCardModal({
  farmerIdParam,
  isOpen,
  onClose,
}: {
  farmerIdParam: string | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen || !farmerIdParam) return null;
  return <FarmerCardModalInner key={farmerIdParam} farmerIdParam={farmerIdParam} onClose={onClose} />;
}

// 5. Printable Farmer Account Statement Modal (Print + PDF)
function FarmerStatementModalInner({
  farmerIdParam,
  initialSeason,
  onClose,
}: {
  farmerIdParam: string;
  initialSeason: string;
  onClose: () => void;
}) {
  const [season, setSeason] = useState(initialSeason);
  const [statement, setStatement] = useState<FarmerStatementData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiClient
      .get(`/farmers/${farmerIdParam}/statement`, { params: { season } })
      .then((res) => {
        if (active) setStatement(res.data?.data?.statement || null);
      })
      .catch(() => toast.error('Failed to load farmer statement.'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [farmerIdParam, season]);

  const handleDownloadStatementPdf = () => {
    if (!statement) return;
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    doc.setFillColor(21, 128, 61);
    doc.rect(14, 12, 182, 16, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.text('SugarFlow ERP — Farmer Account Statement', 18, 20);
    doc.setFontSize(8.5);
    doc.text(statement.factoryName, 18, 25);

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(10);
    doc.text(`Farmer: ${statement.farmer.fullName} (${statement.farmer.farmerId})`, 14, 36);
    doc.text(`Season: ${statement.seasonLabel}`, 14, 42);
    doc.text(
      `Statement Date (IST): ${formatISTDateDDMMYYYY(statement.statementDate)}`,
      130,
      36
    );

    const s = statement.summary;
    doc.setFontSize(9);
    doc.text(
      `Trolleys: ${s.totalTrolleys} | Cane: ${formatNumber(s.totalSugarcaneQuintals, 2)} Qtl | Purchase: Rs. ${formatNumber(s.totalPurchaseAmount, 2)}`,
      14,
      50
    );
    doc.text(
      `Paid: Rs. ${formatNumber(s.totalPaidAmount, 2)} | Outstanding: Rs. ${formatNumber(s.outstandingAmount, 2)}${s.advanceBalance > 0 ? ` | Advance Credit: Rs. ${formatNumber(s.advanceBalance, 2)}` : ''}`,
      14,
      56
    );

    let y = 66;
    doc.setFontSize(9.5);
    doc.setTextColor(21, 128, 61);
    doc.text('Chronological Ledger Summary', 14, y);
    y += 5;
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    for (const row of statement.ledger.entries.slice(0, 35)) {
      if (y > 275) {
        doc.addPage();
        y = 18;
      }
      const line = `${formatISTDateDDMMYYYY(row.date)} | ${row.transactionType} | ${row.referenceNumber} | Purchase: ${formatNumber(row.purchaseAmount, 2)} | Paid: ${formatNumber(row.paymentAmount, 2)} | Bal: ${formatNumber(row.runningBalance, 2)}`;
      doc.text(line, 14, y);
      y += 5;
    }

    doc.save(`${statement.farmer.farmerId}-Statement.pdf`);
    toast.success('Farmer Statement PDF downloaded.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="w-full max-w-4xl rounded-xl border border-slate-200 bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#15803D]" />
            <h3 className="text-sm font-bold text-[#0F172A]">Printable Farmer Account Statement</h3>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={season}
              onChange={(e) => {
                setLoading(true);
                setSeason(e.target.value);
              }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Seasons</option>
              <option value="CURRENT">Current Season</option>
              <option value="PREVIOUS">Previous Seasons</option>
            </select>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Statement
            </button>
            <button
              type="button"
              onClick={handleDownloadStatementPdf}
              disabled={!statement}
              className="inline-flex items-center gap-1 rounded-lg bg-[#15803D] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#14532D] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </button>
            <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {loading || !statement ? (
          <p className="py-10 text-center text-xs text-[#64748B]">Loading farmer statement...</p>
        ) : (
          <div className="mt-4 space-y-5 text-xs">
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 flex flex-wrap justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-[#15803D]">{statement.factoryName}</p>
                <p className="mt-1 text-base font-bold text-[#0F172A]">
                  {statement.farmer.fullName} ({statement.farmer.farmerId})
                </p>
                <p className="text-[#64748B]">
                  Village: {statement.farmer.village} · Season: {statement.seasonLabel}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[#64748B]">Statement Date (IST)</p>
                <p className="font-bold text-[#0F172A]">
                  {formatISTDateDDMMYYYY(statement.statementDate)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[11px] text-[#64748B]">Total Trolleys</p>
                <p className="mt-0.5 text-sm font-bold">{statement.summary.totalTrolleys}</p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[11px] text-[#64748B]">Total Sugarcane</p>
                <p className="mt-0.5 text-sm font-bold text-[#15803D]">
                  {formatNumber(statement.summary.totalSugarcaneQuintals, 2)} Qtl
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[11px] text-[#64748B]">Total Purchase</p>
                <p className="mt-0.5 text-sm font-bold">
                  {formatINR(statement.summary.totalPurchaseAmount)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[11px] text-[#64748B]">Total Payment Done</p>
                <p className="mt-0.5 text-sm font-bold text-[#15803D]">
                  {formatINR(statement.summary.totalPaidAmount)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[11px] text-[#64748B]">
                  {statement.summary.advanceBalance > 0 ? 'Advance Credit' : 'Outstanding'}
                </p>
                <p
                  className={`mt-0.5 text-sm font-bold ${
                    statement.summary.advanceBalance > 0
                      ? 'text-blue-700'
                      : statement.summary.outstandingAmount > 0
                        ? 'text-[#F59E0B]'
                        : 'text-[#15803D]'
                  }`}
                >
                  {statement.summary.advanceBalance > 0
                    ? formatINR(statement.summary.advanceBalance)
                    : formatINR(statement.summary.outstandingAmount)}
                </p>
              </div>
            </div>

            <div>
              <h4 className="mb-2 font-bold text-[#0F172A]">Procurement History</h4>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-[11px] uppercase text-[#64748B]">
                    <tr>
                      <th className="px-3 py-2">Receipt</th>
                      <th className="px-3 py-2">Date (IST)</th>
                      <th className="px-3 py-2">Vehicle</th>
                      <th className="px-3 py-2 text-right">Net (Qtl)</th>
                      <th className="px-3 py-2 text-right">Amount</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {statement.procurements.map((t) => (
                      <tr key={t._id}>
                        <td className="px-3 py-2 font-semibold">{t.receiptNumber}</td>
                        <td className="px-3 py-2">{formatISTDateDDMMYYYY(t.loadedAt)}</td>
                        <td className="px-3 py-2">{t.vehicleNumber}</td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {t.weighmentStatus === 'COMPLETED' ? formatNumber(t.netWeightQuintals, 2) : '—'}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {t.weighmentStatus === 'COMPLETED' ? formatINR(t.purchaseAmount || 0) : '—'}
                        </td>
                        <td className="px-3 py-2">
                          <StatusBadge status={t.weighmentStatus} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h4 className="mb-2 font-bold text-[#0F172A]">Payment History</h4>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-[11px] uppercase text-[#64748B]">
                    <tr>
                      <th className="px-3 py-2">Payment ID</th>
                      <th className="px-3 py-2">Date (IST)</th>
                      <th className="px-3 py-2">Mode</th>
                      <th className="px-3 py-2">Reference</th>
                      <th className="px-3 py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {statement.payments.map((p) => (
                      <tr key={p._id}>
                        <td className="px-3 py-2 font-semibold">{p.paymentNumber}</td>
                        <td className="px-3 py-2">{formatISTDateDDMMYYYY(p.paymentDate)}</td>
                        <td className="px-3 py-2">{p.paymentMode}</td>
                        <td className="px-3 py-2 font-mono text-[11px]">{p.transactionReference}</td>
                        <td className="px-3 py-2 text-right font-bold text-[#15803D] tabular-nums">
                          {formatINR(p.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function FarmerStatementModal({
  farmerIdParam,
  initialSeason = 'ALL',
  isOpen,
  onClose,
}: {
  farmerIdParam: string | null;
  initialSeason?: string;
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen || !farmerIdParam) return null;
  return (
    <FarmerStatementModalInner
      key={`${farmerIdParam}-${initialSeason}`}
      farmerIdParam={farmerIdParam}
      initialSeason={initialSeason}
      onClose={onClose}
    />
  );
}
