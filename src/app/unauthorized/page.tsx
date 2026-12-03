'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Home, ShieldAlert } from 'lucide-react';
import { SugarFlowLogo } from '@/components/SugarFlowLogo';
import { useAuth } from '@/context/AuthContext';

export default function UnauthorizedPage() {
  const { user } = useAuth();

  const homeDashboard =
    user?.role === 'MASTER_ADMIN'
      ? '/master-admin/dashboard'
      : user?.role === 'EMPLOYEE'
        ? '/employee/dashboard'
        : '/';

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] px-4 py-10">
      <div className="mb-6">
        <SugarFlowLogo showVersion />
      </div>
      <div className="w-full max-w-md rounded-xl border border-red-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-[#DC2626]">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#0F172A]">Unauthorized Access</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          Your current role ({user?.role || 'Unauthenticated'}) does not have permission to view this
          SugarFlow ERP module.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href={homeDashboard}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#14532D] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {user ? 'Return to My Dashboard' : 'Go to Login Selection'}
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 transition-colors"
          >
            <Home className="h-3.5 w-3.5" />
            Landing Page
          </Link>
        </div>
      </div>
    </div>
  );
}
