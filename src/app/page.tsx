import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Clock,
  IndianRupee,
  Scale,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { SugarFlowLogo } from '@/components/SugarFlowLogo';
import { SugarcaneHeroVisual } from '@/components/SugarcaneHeroVisual';

const features = [
  {
    title: 'Farmer Management',
    description: 'Permanent Farmer IDs, village records, and masked bank accounts.',
    icon: Users,
  },
  {
    title: 'Manual Weighment',
    description: 'Loaded & empty trolley entries with automated net quintal calculation.',
    icon: Scale,
  },
  {
    title: 'Payment Tracking',
    description: 'Farmer ledger balances, partial payouts, and transaction references.',
    icon: IndianRupee,
  },
  {
    title: 'Shift Management',
    description: 'Shift A, B & overnight Shift C tracking in Asia/Kolkata (IST).',
    icon: Clock,
  },
];

export default function LandingPage() {
  const currentYear = new Date().getFullYear();

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <SugarFlowLogo showVersion />
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-[#64748B]">
              Sugar Mill Operations Portal
            </span>
            <span className="inline-flex items-center rounded-md bg-[#DCFCE7] px-2.5 py-1 text-xs font-semibold text-[#14532D]">
              Basic ERP V1.0
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6 space-y-5">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#15803D]/25 bg-[#DCFCE7]/70 px-3 py-1 text-xs font-semibold text-[#14532D]">
                  <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
                  Sugar Factory Procurement &amp; Weighbridge ERP
                </div>

                <h1 className="text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
                  Smart Sugarcane Procurement &amp; Payment Management
                </h1>

                <p className="max-w-xl text-base leading-relaxed text-[#64748B]">
                  Manage farmer records, sugarcane weighment, procurement receipts, employee shifts
                  and payments through one centralized ERP platform.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/master-admin/login"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white shadow-2xs hover:bg-[#14532D] transition-colors"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Master Admin Portal
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/employee/login"
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-slate-50 transition-colors"
                  >
                    <UserCheck className="h-4 w-4 text-[#15803D]" />
                    Employee Operator Login
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <SugarcaneHeroVisual />
              </div>
            </div>
          </div>
        </section>

        {/* Login Selection Section */}
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#0F172A]">Select Portal to Sign In</h2>
              <p className="text-sm text-[#64748B]">
                Role-separated access for mill management and weighbridge shift operators.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Card 1 - Master Admin */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-7 shadow-2xs transition-colors hover:border-[#15803D]/50">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-[#0F172A]">
                    MASTER_ADMIN
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-bold text-[#0F172A]">Master Admin Login</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                  Manage farmers, employees, procurement, payments, approvals and reports.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100">
                <Link
                  href="/master-admin/login"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] px-5 py-3 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors"
                >
                  Login as Admin
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Card 2 - Employee */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-7 shadow-2xs transition-colors hover:border-[#15803D]/50">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
                    <UserCheck className="h-6 w-6" />
                  </div>
                  <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-[#0F172A]">
                    EMPLOYEE
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-bold text-[#0F172A]">Employee Login</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                  Manage farmer registration, manual weight entries, receipts and daily shift operations.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100">
                <Link
                  href="/employee/login"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border-2 border-[#15803D] bg-white px-5 py-2.5 text-sm font-semibold text-[#15803D] hover:bg-[#DCFCE7]/50 transition-colors"
                >
                  Login as Employee
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Feature Highlights */}
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#15803D]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h4 className="mt-3 text-sm font-bold text-[#0F172A]">{feature.title}</h4>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#0F172A]">SugarFlow ERP V1.0</span>
            <span>·</span>
            <span>Designed &amp; Developed by Grow Skills Tech Pvt. Ltd.</span>
            <span>·</span>
            <a
              href="http://www.growskillstech.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#15803D] hover:underline"
            >
              www.growskillstech.com
            </a>
          </div>
          <div>
            &copy; {currentYear} Grow Skills Tech Pvt. Ltd. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
