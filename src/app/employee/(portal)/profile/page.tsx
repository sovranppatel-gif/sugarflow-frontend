'use client';

import React, { useEffect, useState } from 'react';
import { KeyRound, Lock, User } from 'lucide-react';
import { apiClient, extractApiError } from '@/lib/api';
import { AuthUser, ShiftInfo } from '@/types';
import { ChangePasswordModal } from '@/components/ui/ChangePasswordModal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DashboardSkeleton, ErrorState } from '@/components/ui/States';
import { formatISTDate, formatISTDateTime, formatShiftLabel } from '@/lib/format';

export default function EmployeeProfilePage() {
  const [profile, setProfile] = useState<AuthUser | null>(null);
  const [currentShift, setCurrentShift] = useState<ShiftInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient
      .get('/employee/profile')
      .then((res) => {
        if (!active) return;
        setProfile(res.data?.data?.profile || null);
        setCurrentShift(res.data?.data?.currentShift || null);
      })
      .catch((error) => {
        if (active) setErrorMsg(extractApiError(error, 'Failed to load profile.').message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (isLoading) return <DashboardSkeleton />;
  if (errorMsg || !profile) {
    return <ErrorState message={errorMsg || 'Profile unavailable.'} />;
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
              <User className="h-7 w-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-[#0F172A]">{profile.fullName}</h1>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-[#0F172A]">
                  {profile.employeeId}
                </span>
                <StatusBadge status={profile.status} />
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                {profile.designation} · Role: {profile.role}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D] transition-colors cursor-pointer"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Change Password
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
            <p className="text-[11px] font-semibold uppercase text-[#64748B]">Employee Name</p>
            <p className="mt-1 text-sm font-bold text-[#0F172A]">{profile.fullName}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
            <p className="text-[11px] font-semibold uppercase text-[#64748B]">Employee ID</p>
            <p className="mt-1 text-sm font-bold text-[#15803D]">{profile.employeeId || '—'}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
            <p className="text-[11px] font-semibold uppercase text-[#64748B]">Login ID</p>
            <p className="mt-1 font-mono text-sm font-bold text-[#0F172A]">@{profile.username}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
            <p className="text-[11px] font-semibold uppercase text-[#64748B]">Mobile Number</p>
            <p className="mt-1 text-sm font-semibold text-[#0F172A]">{profile.mobile || '—'}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
            <p className="text-[11px] font-semibold uppercase text-[#64748B]">Email Address</p>
            <p className="mt-1 text-sm font-semibold text-[#0F172A]">{profile.email || '—'}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
            <p className="text-[11px] font-semibold uppercase text-[#64748B]">Designation</p>
            <p className="mt-1 text-sm font-semibold text-[#0F172A]">{profile.designation}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
            <p className="text-[11px] font-semibold uppercase text-[#64748B]">Joining Date</p>
            <p className="mt-1 text-sm font-semibold text-[#0F172A]">
              {formatISTDate(profile.joiningDate)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
            <p className="text-[11px] font-semibold uppercase text-[#64748B]">
              Assigned Shift &amp; Timing
            </p>
            <p className="mt-1 text-sm font-bold text-[#0F172A]">
              {formatShiftLabel(profile.assignedShift)} (
              {profile.assignedShiftDetails?.timingLabel || 'IST'})
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
            <p className="text-[11px] font-semibold uppercase text-[#64748B]">
              Current Operational Shift
            </p>
            <p className="mt-1 text-sm font-bold text-[#15803D]">
              {currentShift?.shiftName} ({currentShift?.timingLabel})
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
            <p className="text-[11px] font-semibold uppercase text-[#64748B]">Account Status</p>
            <div className="mt-1">
              <StatusBadge status={profile.status} />
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
            <p className="text-[11px] font-semibold uppercase text-[#64748B]">Last Login (IST)</p>
            <p className="mt-1 text-sm font-semibold text-[#0F172A]">
              {formatISTDateTime(profile.lastLogin)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 sm:col-span-2 lg:col-span-1">
            <p className="text-[11px] font-semibold uppercase text-[#64748B]">Address</p>
            <p className="mt-1 text-sm font-semibold text-[#0F172A]">
              {[profile.address, profile.villageCity, profile.district, profile.state]
                .filter(Boolean)
                .join(', ') || '—'}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-[#64748B]">
          <Lock className="h-4 w-4 shrink-0 text-[#15803D]" />
          <span>
            Personal profile, Employee ID, Designation, Assigned Shift, and Account Status are read-only and managed exclusively by Master Admin.
          </span>
        </div>
      </div>

      <ChangePasswordModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
