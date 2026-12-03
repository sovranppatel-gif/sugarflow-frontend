'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Clock,
  KeyRound,
  LogOut,
  LucideIcon,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { SugarFlowLogo } from '@/components/SugarFlowLogo';
import { useAuth } from '@/context/AuthContext';
import { ChangePasswordModal } from '@/components/ui/ChangePasswordModal';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

interface ErpShellProps {
  portalLabel: string;
  portalBaseHref: string;
  navItems: NavItem[];
  notificationCount?: number;
  notificationSummary?: string;
  children: React.ReactNode;
}

interface SidebarContentProps {
  isMobile?: boolean;
  collapsed: boolean;
  portalBaseHref: string;
  navItems: NavItem[];
  pathname: string;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onLogout: () => void;
}

function SidebarContent({
  isMobile = false,
  collapsed,
  portalBaseHref,
  navItems,
  pathname,
  onToggleCollapse,
  onCloseMobile,
  onLogout,
}: SidebarContentProps) {
  return (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
        <Link
          href={portalBaseHref}
          onClick={() => isMobile && onCloseMobile()}
          className="overflow-hidden"
        >
          <SugarFlowLogo compact={collapsed && !isMobile} />
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden lg:inline-flex rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => isMobile && onCloseMobile()}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                isActive
                  ? 'bg-[#DCFCE7] text-[#14532D] font-semibold'
                  : 'text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-[#15803D]' : 'text-[#64748B]'
                }`}
              />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-2.5">
        <button
          type="button"
          onClick={onLogout}
          title={collapsed && !isMobile ? 'Logout' : undefined}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-semibold text-[#DC2626] hover:bg-red-50 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Logout</span>}
        </button>
      </div>
    </div>
  );
}

const getInitials = (fullName?: string): string => {
  if (!fullName) return 'SF';
  return fullName
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
};

export function ErpShell({
  portalLabel,
  portalBaseHref,
  navItems,
  notificationCount = 0,
  notificationSummary = 'All shift & procurement queues are synced.',
  children,
}: ErpShellProps) {
  const pathname = usePathname();
  const { user, currentShift, logout } = useAuth();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [istClock, setIstClock] = useState('');

  useEffect(() => {
    const updateClock = () => {
      const formatted = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }).format(new Date());
      setIstClock(`${formatted} IST`);
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  const currentNavLabel = useMemo(() => {
    const match = navItems.find((item) => item.href === pathname);
    return match?.label || 'Overview';
  }, [navItems, pathname]);

  const initials = getInitials(user?.fullName);

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[70px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent
            collapsed={collapsed}
            portalBaseHref={portalBaseHref}
            navItems={navItems}
            pathname={pathname}
            onToggleCollapse={() => setCollapsed((c) => !c)}
            onCloseMobile={() => setMobileOpen(false)}
            onLogout={logout}
          />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-68 max-w-[82vw] h-full">
            <SidebarContent
              isMobile
              collapsed={collapsed}
              portalBaseHref={portalBaseHref}
              navItems={navItems}
              pathname={pathname}
              onToggleCollapse={() => setCollapsed((c) => !c)}
              onCloseMobile={() => setMobileOpen(false)}
              onLogout={logout}
            />
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex rounded-lg border border-slate-200 p-2 text-[#0F172A] hover:bg-slate-50 lg:hidden cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="lg:hidden">
              <SugarFlowLogo compact />
            </div>

            <div className="hidden md:flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs">
              <Clock className="h-3.5 w-3.5 text-[#15803D]" />
              <span className="font-medium text-[#0F172A] tabular-nums">
                {istClock || 'Loading IST...'}
              </span>
            </div>

            {currentShift && (
              <div className="hidden xl:flex items-center gap-2 rounded-lg border border-[#15803D]/25 bg-[#DCFCE7]/60 px-3 py-1.5 text-xs">
                <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
                <span className="font-semibold text-[#14532D]">{currentShift.shiftName}</span>
                <span className="text-[#14532D]/80">{currentShift.timingLabel}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#64748B] hover:bg-slate-50 hover:text-[#0F172A] cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {notificationCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F59E0B] px-1 text-[10px] font-bold text-white">
                    {notificationCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3.5 shadow-md z-40">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-[#0F172A]">Shift Notifications</span>
                    <span className="rounded bg-[#DCFCE7] px-1.5 py-0.5 text-[10px] font-semibold text-[#14532D]">
                      {notificationCount} Pending
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs text-[#64748B]">{notificationSummary}</p>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 hover:bg-slate-50 cursor-pointer"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#15803D] text-xs font-bold text-white">
                  {initials}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-xs font-semibold text-[#0F172A]">{user?.fullName}</p>
                  <p className="text-[11px] text-[#64748B]">
                    {user?.employeeId || user?.role}
                  </p>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-2 shadow-md z-40">
                  <div className="border-b border-slate-100 px-3 py-2">
                    <p className="text-xs font-bold text-[#0F172A]">{user?.fullName}</p>
                    <p className="text-[11px] text-[#64748B]">
                      {user?.designation} · @{user?.username}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setPasswordModalOpen(true);
                    }}
                    className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-slate-50 cursor-pointer"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-[#15803D]" />
                    Change Password
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Breadcrumb Bar */}
        <div className="border-b border-slate-200 bg-white/70 px-4 py-2.5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#64748B]">
              <Link href={portalBaseHref} className="font-medium hover:text-[#15803D]">
                SugarFlow ERP
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-medium">{portalLabel}</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-semibold text-[#0F172A]">{currentNavLabel}</span>
            </nav>

            {currentShift && (
              <div className="flex xl:hidden items-center gap-1.5 text-[11px] font-medium text-[#14532D]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                {currentShift.shiftName} ({currentShift.timingLabel})
              </div>
            )}
          </div>
        </div>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>

      <ChangePasswordModal
        isOpen={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
      />
    </div>
  );
}
