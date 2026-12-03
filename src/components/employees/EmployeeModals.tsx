'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Power,
  RefreshCw,
  Wand2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient, extractApiError } from '@/lib/api';
import { AuthUser, ShiftCode } from '@/types';

export const generateStrongPassword = (length = 12): string => {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '@#$%&*!';
  const all = upper + lower + digits + symbols;
  const pick = (pool: string) => pool[Math.floor(Math.random() * pool.length)];

  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  for (let i = chars.length; i < length; i += 1) {
    chars.push(pick(all));
  }
  return chars.sort(() => Math.random() - 0.5).join('');
};

function ChangeShiftModalInner({
  employee,
  onClose,
  onSuccess,
}: {
  employee: AuthUser;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [newShiftCode, setNewShiftCode] = useState<ShiftCode>(
    employee.assignedShift || 'SHIFT_A'
  );
  const [effectiveDate, setEffectiveDate] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 2) {
      toast.error('Please enter a reason for the shift assignment.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: {
        newShiftCode: ShiftCode;
        reason: string;
        effectiveFrom?: string;
      } = {
        newShiftCode,
        reason: reason.trim(),
      };
      if (effectiveDate) {
        payload.effectiveFrom = new Date(`${effectiveDate}T00:00:00+05:30`).toISOString();
      }
      const res = await apiClient.patch(`/employees/${employee._id}/shift`, payload);
      toast.success(res.data?.message || 'Shift assignment updated.');
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to update shift assignment.').message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#15803D]">
              <CalendarClock className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">Change Assigned Shift</h3>
              <p className="text-xs text-[#64748B]">
                {employee.fullName} ({employee.employeeId})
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
              Target Shift
            </label>
            <select
              value={newShiftCode}
              onChange={(e) => setNewShiftCode(e.target.value as ShiftCode)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
            >
              <option value="SHIFT_A">Shift A (06:00 AM - 02:00 PM IST)</option>
              <option value="SHIFT_B">Shift B (02:00 PM - 10:00 PM IST)</option>
              <option value="SHIFT_C">Shift C (10:00 PM - 06:00 AM IST - Overnight)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
              Effective Date (Optional — leave blank for immediate)
            </label>
            <input
              type="date"
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
            />
            <p className="mt-1 text-[11px] text-[#64748B]">
              Future dates schedule the change automatically without altering the active shift until that date arrives.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
              Assignment Reason <span className="text-[#DC2626]">*</span>
            </label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Monthly weighbridge rotation"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D] disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save Shift Assignment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ChangeShiftModal({
  employee,
  isOpen,
  onClose,
  onSuccess,
}: {
  employee: AuthUser | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  if (!isOpen || !employee) return null;
  return (
    <ChangeShiftModalInner
      key={employee._id}
      employee={employee}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

function ResetPasswordModalInner({
  employee,
  onClose,
  onSuccess,
}: {
  employee: AuthUser;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [newPassword, setNewPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [mustChangePassword, setMustChangePassword] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [revealedPassword, setRevealedPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('Temporary password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post(`/employees/${employee._id}/reset-password`, {
        newPassword,
        mustChangePassword,
      });
      toast.success('Temporary password reset. Previous sessions invalidated.');
      setRevealedPassword(newPassword);
      onSuccess();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to reset password.').message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!revealedPassword) return;
    await navigator.clipboard.writeText(
      `Login ID: ${employee.username} (${employee.employeeId})\nTemporary Password: ${revealedPassword}`
    );
    setCopied(true);
    toast.success('Credentials copied to clipboard.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#15803D]">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">Reset Employee Password</h3>
              <p className="text-xs text-[#64748B]">
                {employee.fullName} · @{employee.username}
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

        {revealedPassword ? (
          <div className="mt-4 space-y-4">
            <div className="rounded-lg border border-[#15803D]/30 bg-[#DCFCE7]/50 p-4 text-xs">
              <p className="font-bold text-[#14532D]">
                Temporary Password Set (Shown Once)
              </p>
              <p className="mt-1 text-[#0F172A]">
                All previous sessions for <span className="font-semibold">{employee.fullName}</span> have been invalidated. Share this temporary credential securely:
              </p>
              <div className="mt-3 rounded-md border border-slate-200 bg-white p-3 font-mono text-xs text-[#0F172A]">
                <div>Login ID: {employee.username}</div>
                <div>Employee ID: {employee.employeeId}</div>
                <div className="mt-1 font-bold text-[#15803D]">
                  Password: {revealedPassword}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#15803D] px-3.5 py-2 text-xs font-semibold text-[#15803D] hover:bg-[#DCFCE7]/40 cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy Credentials'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-[#0F172A]">
                  New Temporary Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setNewPassword(generateStrongPassword());
                    setShowPwd(true);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D] hover:underline cursor-pointer"
                >
                  <Wand2 className="h-3 w-3" />
                  Generate Strong Password
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-10 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-2.5 top-2.5 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#0F172A] cursor-pointer">
              <input
                type="checkbox"
                checked={mustChangePassword}
                onChange={(e) => setMustChangePassword(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#15803D] focus:ring-[#15803D]"
              />
              Require password change on next login
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D] disabled:opacity-60 cursor-pointer"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Reset Password
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function ResetPasswordModal({
  employee,
  isOpen,
  onClose,
  onSuccess,
}: {
  employee: AuthUser | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  if (!isOpen || !employee) return null;
  return (
    <ResetPasswordModalInner
      key={employee._id}
      employee={employee}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

function AccountStatusModalInner({
  employee,
  targetStatus,
  onClose,
  onSuccess,
}: {
  employee: AuthUser;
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
      await apiClient.patch(`/employees/${employee._id}/status`, {
        status: targetStatus,
        reason: reason.trim(),
      });
      toast.success(
        isDeactivating
          ? `${employee.fullName} has been deactivated.`
          : `${employee.fullName} has been reactivated.`
      );
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to update account status.').message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                isDeactivating ? 'bg-red-50 text-[#DC2626]' : 'bg-[#DCFCE7] text-[#15803D]'
              }`}
            >
              {isDeactivating ? <AlertTriangle className="h-4 w-4" /> : <Power className="h-4 w-4" />}
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">
                {isDeactivating ? 'Deactivate Employee Account' : 'Activate Employee Account'}
              </h3>
              <p className="text-xs text-[#64748B]">
                {employee.fullName} ({employee.employeeId})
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <p className="text-xs leading-relaxed text-[#64748B]">
            {isDeactivating
              ? 'Deactivating this account immediately rejects active sessions and blocks future logins while preserving all historical weighment receipts, shift assignments, and audit logs.'
              : 'Reactivating this account restores login access using existing credentials.'}
          </p>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
              {isDeactivating ? (
                <>
                  Deactivation Reason <span className="text-[#DC2626]">*</span>
                </>
              ) : (
                'Reactivation Remarks (Optional)'
              )}
            </label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                isDeactivating
                  ? 'e.g. Seasonal duty ended / Resigned'
                  : 'e.g. Returned for crushing season duty'
              }
              required={isDeactivating}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer ${
                isDeactivating
                  ? 'bg-[#DC2626] hover:bg-red-700'
                  : 'bg-[#15803D] hover:bg-[#14532D]'
              }`}
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              {isDeactivating ? 'Confirm Deactivation' : 'Confirm Activation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AccountStatusModal({
  employee,
  targetStatus,
  isOpen,
  onClose,
  onSuccess,
}: {
  employee: AuthUser | null;
  targetStatus: 'ACTIVE' | 'INACTIVE';
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  if (!isOpen || !employee) return null;
  return (
    <AccountStatusModalInner
      key={`${employee._id}-${targetStatus}`}
      employee={employee}
      targetStatus={targetStatus}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
