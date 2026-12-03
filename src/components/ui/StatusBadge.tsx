import React from 'react';

interface StatusBadgeProps {
  status: string;
}

const badgeMap: Record<string, { label: string; className: string }> = {
  COMPLETED: {
    label: 'Completed',
    className: 'bg-[#DCFCE7] text-[#14532D] border-[#15803D]/20',
  },
  ACTIVE: {
    label: 'Active',
    className: 'bg-[#DCFCE7] text-[#14532D] border-[#15803D]/20',
  },
  APPROVED: {
    label: 'Approved',
    className: 'bg-[#DCFCE7] text-[#14532D] border-[#15803D]/20',
  },
  PAID: {
    label: 'Paid',
    className: 'bg-[#DCFCE7] text-[#14532D] border-[#15803D]/20',
  },
  PROVIDED: {
    label: 'Bank Provided',
    className: 'bg-[#DCFCE7] text-[#14532D] border-[#15803D]/20',
  },
  ADVANCE: {
    label: 'Advance Credit',
    className: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  NO_PURCHASE: {
    label: 'No Supply Yet',
    className: 'bg-slate-100 text-slate-600 border-slate-200',
  },
  FARMER_PROFILE_UPDATE: {
    label: 'Farmer Update',
    className: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  PENDING_WEIGHMENT: {
    label: 'Pending Weighment',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  PENDING: {
    label: 'Pending',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  PARTIAL: {
    label: 'Partial',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  UNPAID: {
    label: 'Unpaid',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  INACTIVE: {
    label: 'Inactive',
    className: 'bg-red-50 text-[#DC2626] border-red-200',
  },
  REJECTED: {
    label: 'Rejected',
    className: 'bg-red-50 text-[#DC2626] border-red-200',
  },
  CANCELLED: {
    label: 'Cancelled',
    className: 'bg-red-50 text-[#DC2626] border-red-200',
  },
  EDIT_RECEIPT: {
    label: 'Edit Request',
    className: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  DELETE_RECEIPT: {
    label: 'Delete Request',
    className: 'bg-red-50 text-[#DC2626] border-red-200',
  },
  SHIFT_A: {
    label: 'Shift A',
    className: 'bg-emerald-50 text-[#14532D] border-emerald-200',
  },
  SHIFT_B: {
    label: 'Shift B',
    className: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  SHIFT_C: {
    label: 'Shift C (Night)',
    className: 'bg-slate-100 text-slate-800 border-slate-300',
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = badgeMap[status] || {
    label: status,
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${config.className}`}
    >
      {config.label}
    </span>
  );
}
