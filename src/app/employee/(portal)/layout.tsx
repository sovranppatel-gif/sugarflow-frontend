'use client';

import React from 'react';
import {
  ClipboardList,
  Clock,
  FileCheck2,
  FileSpreadsheet,
  Hourglass,
  LayoutDashboard,
  Scale,
  Search,
  User,
  UserPlus,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { ErpShell, NavItem } from '@/components/layout/ErpShell';
import { ForceChangePasswordOverlay } from '@/components/ui/ForceChangePasswordOverlay';

const employeeNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/employee/dashboard', icon: LayoutDashboard },
  { label: 'Register Farmer', href: '/employee/register-farmer', icon: UserPlus },
  { label: 'Search Farmer', href: '/employee/search-farmer', icon: Search },
  { label: 'New Weight Entry', href: '/employee/weight-entry', icon: Scale },
  { label: 'Pending Weighment', href: '/employee/pending-weighment', icon: Hourglass },
  { label: 'All Receipts', href: '/employee/receipts', icon: FileSpreadsheet },
  { label: 'My Entries', href: '/employee/my-entries', icon: ClipboardList },
  { label: 'My Requests', href: '/employee/my-requests', icon: FileCheck2 },
  { label: 'Shift Summary', href: '/employee/shift-summary', icon: Clock },
  { label: 'My Profile', href: '/employee/profile', icon: User },
];

export default function EmployeePortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute allowedRole="EMPLOYEE" loginPath="/employee/login">
      <ErpShell
        portalLabel="Employee Operations"
        portalBaseHref="/employee/dashboard"
        navItems={employeeNavItems}
        notificationSummary="Check pending weighment queue carried over from previous shifts."
      >
        {children}
      </ErpShell>
      <ForceChangePasswordOverlay />
    </ProtectedRoute>
  );
}
