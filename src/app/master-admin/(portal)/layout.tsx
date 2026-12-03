'use client';

import React from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  CalendarRange,
  CheckSquare,
  Clock,
  CreditCard,
  FileSpreadsheet,
  Hourglass,
  IndianRupee,
  LayoutDashboard,
  Scale,
  Settings,
  UserCog,
  Users,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { ErpShell, NavItem } from '@/components/layout/ErpShell';

const adminNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/master-admin/dashboard', icon: LayoutDashboard },
  { label: 'Farmers', href: '/master-admin/farmers', icon: Users },
  { label: 'New Weight Entry', href: '/master-admin/weight-entry', icon: Scale },
  { label: 'Pending Weighment', href: '/master-admin/pending-weighment', icon: Hourglass },
  { label: 'All Receipts', href: '/master-admin/receipts', icon: FileSpreadsheet },
  { label: 'Payments', href: '/master-admin/payments', icon: CreditCard },
  { label: 'Farmer Ledger', href: '/master-admin/farmer-ledger', icon: BookOpen },
  { label: 'Approval Requests', href: '/master-admin/approvals', icon: CheckSquare },
  { label: 'Employees', href: '/master-admin/employees', icon: UserCog },
  { label: 'Shift Management', href: '/master-admin/shifts', icon: Clock },
  { label: 'Rate Settings', href: '/master-admin/rates', icon: IndianRupee },
  { label: 'Season Management', href: '/master-admin/seasons', icon: CalendarRange },
  { label: 'Reports', href: '/master-admin/reports', icon: BarChart3 },
  { label: 'Activity Logs', href: '/master-admin/activity-logs', icon: Activity },
  { label: 'Settings', href: '/master-admin/settings', icon: Settings },
];

export default function MasterAdminPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute allowedRole="MASTER_ADMIN" loginPath="/master-admin/login">
      <ErpShell
        portalLabel="Master Admin"
        portalBaseHref="/master-admin/dashboard"
        navItems={adminNavItems}
        notificationSummary="Monitor pending weighments and employee receipt edit/delete approval requests."
      >
        {children}
      </ErpShell>
    </ProtectedRoute>
  );
}
