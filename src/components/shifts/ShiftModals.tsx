'use client';

import React, { useEffect, useState } from 'react';
import { BarChart3, CalendarClock, Clock, Loader2, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient, extractApiError } from '@/lib/api';
import { EmployeeListItem, ShiftCode, ShiftOverviewCard, TrolleyEntryItem } from '@/types';
import { formatISTDateTime, formatNumber } from '@/lib/format';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/States';

const addHoursToTime = (hhmm: string, hoursToAdd: number): string => {
  const [h, m] = hhmm.split(':').map(Number);
  const total = (h * 60 + m + hoursToAdd * 60) % 1440;
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
};

function CoordinatedScheduleModalInner({
  shifts,
  onClose,
  onSuccess,
}: {
  shifts: ShiftOverviewCard[];
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [drafts, setDrafts] = useState<
    Array<{
      shiftCode: ShiftCode;
      shiftName: string;
      startTime: string;
      endTime: string;
      description: string;
    }>
  >(() =>
    shifts.map((s) => ({
      shiftCode: s.shiftCode,
      shiftName: s.shiftName,
      startTime: s.startTime,
      endTime: s.endTime,
      description: s.description || '',
    }))
  );
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleAutoChainFromShiftA = (newStartA: string) => {
    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(newStartA)) return;
    const endA = addHoursToTime(newStartA, 8);
    const endB = addHoursToTime(endA, 8);
    const endC = addHoursToTime(endB, 8);
    setDrafts((prev) =>
      prev.map((item) => {
        if (item.shiftCode === 'SHIFT_A') return { ...item, startTime: newStartA, endTime: endA };
        if (item.shiftCode === 'SHIFT_B') return { ...item, startTime: endA, endTime: endB };
        return { ...item, startTime: endB, endTime: endC };
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiClient.put('/shifts/schedule', {
        schedules: drafts,
        reason: reason.trim() || 'Coordinated 24-hour shift timing update',
      });
      toast.success('24-hour shift schedule updated and versioned.');
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(extractApiError(error, 'Invalid shift schedule configuration.').message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#15803D]">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">
                Configure 24-Hour Shift Schedule (Asia/Kolkata)
              </h3>
              <p className="text-xs text-[#64748B]">
                All 3 shifts update together to prevent gaps or overlaps across the 24-hour day (8h each).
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
          <div className="rounded-lg border border-[#15803D]/20 bg-[#DCFCE7]/35 p-3 text-xs text-[#14532D] flex flex-wrap items-center justify-between gap-2">
            <span>Quick Align: Change Shift A start time to auto-chain all three 8-hour shifts.</span>
            <input
              type="time"
              value={drafts[0]?.startTime || '06:00'}
              onChange={(e) => handleAutoChainFromShiftA(e.target.value)}
              className="rounded-md border border-[#15803D]/30 bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A]"
            />
          </div>

          <div className="space-y-3">
            {drafts.map((item, idx) => (
              <div
                key={item.shiftCode}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 grid grid-cols-1 gap-3 sm:grid-cols-12"
              >
                <div className="sm:col-span-3">
                  <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                    Shift Name ({item.shiftCode})
                  </label>
                  <input
                    type="text"
                    value={item.shiftName}
                    onChange={(e) =>
                      setDrafts((prev) =>
                        prev.map((d, i) => (i === idx ? { ...d, shiftName: e.target.value } : d))
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                    Start (IST)
                  </label>
                  <input
                    type="time"
                    value={item.startTime}
                    onChange={(e) =>
                      setDrafts((prev) =>
                        prev.map((d, i) => (i === idx ? { ...d, startTime: e.target.value } : d))
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                    End (IST)
                  </label>
                  <input
                    type="time"
                    value={item.endTime}
                    onChange={(e) =>
                      setDrafts((prev) =>
                        prev.map((d, i) => (i === idx ? { ...d, endTime: e.target.value } : d))
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                    required
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                    Description
                  </label>
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) =>
                      setDrafts((prev) =>
                        prev.map((d, i) => (i === idx ? { ...d, description: e.target.value } : d))
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
              Change Reason
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Seasonal shift rotation adjustment"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-[#15803D] focus:outline-none"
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
              Save 24-Hour Schedule
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CoordinatedScheduleModal({
  shifts,
  isOpen,
  onClose,
  onSuccess,
}: {
  shifts: ShiftOverviewCard[];
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  if (!isOpen || shifts.length !== 3) return null;
  return (
    <CoordinatedScheduleModalInner
      shifts={shifts}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

function BulkAssignShiftModalInner({
  defaultShiftCode,
  onClose,
  onSuccess,
}: {
  defaultShiftCode: ShiftCode;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [allEmployees, setAllEmployees] = useState<EmployeeListItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [newShiftCode, setNewShiftCode] = useState<ShiftCode>(defaultShiftCode);
  const [effectiveDate, setEffectiveDate] = useState('');
  const [reason, setReason] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient
      .get('/employees', { params: { limit: 100, status: 'ACTIVE', sortBy: 'employeeId', sortOrder: 'asc' } })
      .then((res) => {
        if (active) setAllEmployees(res.data?.data?.employees || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0) {
      toast.error('Please select at least one employee.');
      return;
    }
    if (reason.trim().length < 2) {
      toast.error('Assignment reason is required.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: {
        employeeIds: string[];
        newShiftCode: ShiftCode;
        reason: string;
        effectiveFrom?: string;
      } = {
        employeeIds: selectedIds,
        newShiftCode,
        reason: reason.trim(),
      };
      if (effectiveDate) {
        payload.effectiveFrom = new Date(`${effectiveDate}T00:00:00+05:30`).toISOString();
      }
      const res = await apiClient.post('/shifts/bulk-assign', payload);
      const results: Array<{ success: boolean }> = res.data?.data?.results || [];
      const okCount = results.filter((r) => r.success).length;
      toast.success(`Assigned ${okCount} of ${results.length} selected employees.`);
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to bulk assign employees.').message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#15803D]">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">Assign Employees to Shift</h3>
              <p className="text-xs text-[#64748B]">
                Select one or multiple active employees for immediate or scheduled rotation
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Target Shift
              </label>
              <select
                value={newShiftCode}
                onChange={(e) => setNewShiftCode(e.target.value as ShiftCode)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="SHIFT_A">Shift A</option>
                <option value="SHIFT_B">Shift B</option>
                <option value="SHIFT_C">Shift C (Overnight)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Effective Date (Optional)
              </label>
              <input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
              Select Employees ({selectedIds.length} selected)
            </label>
            <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100">
              {loadingList ? (
                <p className="p-3 text-xs text-[#64748B]">Loading active employees...</p>
              ) : (
                allEmployees.map((emp) => (
                  <label
                    key={emp._id}
                    className="flex items-center justify-between px-3 py-2 text-xs hover:bg-slate-50 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(emp._id)}
                        onChange={() => toggleId(emp._id)}
                        className="h-4 w-4 rounded border-slate-300 text-[#15803D]"
                      />
                      <span className="font-semibold text-[#0F172A]">{emp.fullName}</span>
                      <span className="text-[#64748B]">({emp.employeeId})</span>
                    </div>
                    {emp.assignedShift && <StatusBadge status={emp.assignedShift} />}
                  </label>
                ))
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
              Assignment Reason <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Weekly shift rotation"
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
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
              Assign Selected
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function BulkAssignShiftModal({
  defaultShiftCode,
  isOpen,
  onClose,
  onSuccess,
}: {
  defaultShiftCode: ShiftCode;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  if (!isOpen) return null;
  return (
    <BulkAssignShiftModalInner
      key={defaultShiftCode}
      defaultShiftCode={defaultShiftCode}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

function ShiftReportModalInner({
  shiftCode,
  onClose,
}: {
  shiftCode: ShiftCode;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<{
    shift: { shiftName: string; timingLabel: string };
    operationalDateIST: string;
    metrics: {
      activeAssignedEmployees: number;
      entriesInitiated: number;
      weighmentsCompleted: number;
      pendingHandoverQueue: number;
      totalNetQuintals: number;
    };
    entries: TrolleyEntryItem[];
  } | null>(null);

  useEffect(() => {
    let active = true;
    apiClient
      .get(`/shifts/${shiftCode}/summary`)
      .then((res) => {
        if (active) setReport(res.data?.data || null);
      })
      .catch(() => {
        if (active) setReport(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [shiftCode]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-3xl rounded-xl border border-slate-200 bg-white p-6 shadow-xl max-h-[88vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#15803D]">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">
                Shift Operational Report · {report?.shift?.shiftName || shiftCode}
              </h3>
              <p className="text-xs text-[#64748B]">
                {report?.shift?.timingLabel} · Operational Date: {report?.operationalDateIST || 'IST'}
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

        {loading ? (
          <p className="py-8 text-center text-xs text-[#64748B]">Loading shift report...</p>
        ) : !report ? (
          <div className="py-6">
            <EmptyState title="Unable to load shift report" />
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 text-center">
              <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
                <p className="text-[11px] text-[#64748B]">Active Assigned</p>
                <p className="mt-1 text-base font-bold text-[#0F172A]">
                  {report.metrics.activeAssignedEmployees}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
                <p className="text-[11px] text-[#64748B]">Initiated</p>
                <p className="mt-1 text-base font-bold text-[#0F172A]">
                  {report.metrics.entriesInitiated}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
                <p className="text-[11px] text-[#64748B]">Completed</p>
                <p className="mt-1 text-base font-bold text-[#15803D]">
                  {report.metrics.weighmentsCompleted}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
                <p className="text-[11px] text-[#64748B]">Mill Pending</p>
                <p className="mt-1 text-base font-bold text-[#F59E0B]">
                  {report.metrics.pendingHandoverQueue}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
                <p className="text-[11px] text-[#64748B]">Net Cane (Qtl)</p>
                <p className="mt-1 text-base font-bold text-[#15803D]">
                  {formatNumber(report.metrics.totalNetQuintals, 2)}
                </p>
              </div>
            </div>

            {report.entries.length === 0 ? (
              <EmptyState title="No weighment entries in this operational window" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-[#64748B]">
                      <th className="px-3 py-2">Receipt</th>
                      <th className="px-3 py-2">Farmer</th>
                      <th className="px-3 py-2">Vehicle</th>
                      <th className="px-3 py-2 text-right">Net (Qtl)</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Loaded At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.entries.map((entry) => (
                      <tr key={entry._id}>
                        <td className="px-3 py-2 font-semibold">{entry.receiptNumber}</td>
                        <td className="px-3 py-2">{entry.farmerName}</td>
                        <td className="px-3 py-2">{entry.vehicleNumber}</td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {entry.weighmentStatus === 'COMPLETED'
                            ? formatNumber(entry.netWeightQuintals, 2)
                            : '—'}
                        </td>
                        <td className="px-3 py-2">
                          <StatusBadge status={entry.weighmentStatus} />
                        </td>
                        <td className="px-3 py-2 text-[#64748B]">
                          {formatISTDateTime(entry.loadedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D] cursor-pointer"
          >
            <CalendarClock className="h-3.5 w-3.5" />
            Close Report
          </button>
        </div>
      </div>
    </div>
  );
}

export function ShiftReportModal({
  shiftCode,
  isOpen,
  onClose,
}: {
  shiftCode: ShiftCode | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen || !shiftCode) return null;
  return <ShiftReportModalInner key={shiftCode} shiftCode={shiftCode} onClose={onClose} />;
}
