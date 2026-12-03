'use client';

import React, { useState } from 'react';
import { KeyRound, Settings, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ChangePasswordModal } from '@/components/ui/ChangePasswordModal';
import { ModulePlaceholder } from '@/components/ui/ModulePlaceholder';
import { formatISTDateTime } from '@/lib/format';

export default function AdminSettingsPage() {
  const { user } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#0F172A]">Admin Account &amp; Security</h1>
              <p className="text-xs text-[#64748B]">
                {user?.fullName} (@{user?.username}) · Last login:{' '}
                {formatISTDateTime(user?.lastLogin)}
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
      </div>

      <ModulePlaceholder
        title="Factory & ERP Settings"
        subtitle="System-wide mill configuration, receipt prefix formatting, and security policy controls."
        icon={Settings}
        backHref="/master-admin/dashboard"
        plannedCapabilities={[
          'Configure factory name, mill code, weighbridge gate labels, and receipt footer text.',
          'Manage session timeout policies and password rotation rules.',
          'Customize timezone display and backup export schedules.',
        ]}
      />

      <ChangePasswordModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
