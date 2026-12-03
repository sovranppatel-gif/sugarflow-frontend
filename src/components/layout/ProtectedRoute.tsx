'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { UserRole } from '@/types';
import { DashboardSkeleton } from '@/components/ui/States';
import { SugarFlowLogo } from '@/components/SugarFlowLogo';

interface ProtectedRouteProps {
  allowedRole: UserRole;
  loginPath: string;
  children: React.ReactNode;
}

export function ProtectedRoute({
  allowedRole,
  loginPath,
  children,
}: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace(loginPath);
      return;
    }
    if (user.role !== allowedRole) {
      router.replace('/unauthorized');
    }
  }, [allowedRole, isLoading, loginPath, router, user]);

  if (isLoading || !user || user.role !== allowedRole) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] p-6">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <SugarFlowLogo showVersion />
            <span className="text-xs font-medium text-[#64748B]">
              Verifying secure session...
            </span>
          </div>
          <DashboardSkeleton />
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
