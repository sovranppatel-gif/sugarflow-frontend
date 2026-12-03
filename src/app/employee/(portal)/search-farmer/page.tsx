'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  Eye,
  FileSpreadsheet,
  Scale,
  Search,
  UserPlus,
} from 'lucide-react';
import { apiClient, extractApiError } from '@/lib/api';
import { FarmerRecord } from '@/types';
import { formatINR, formatISTDate, formatNumber } from '@/lib/format';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/States';

export default function EmployeeSearchFarmerPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<FarmerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      apiClient
        .get('/farmers/search', { params: { q: query, limit: 18 } })
        .then((res) => {
          if (active) {
            setResults(res.data?.data?.farmers || []);
            setErrorMsg(null);
          }
        })
        .catch((error) => {
          if (active) setErrorMsg(extractApiError(error, 'Search failed.').message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <div className="space-y-6">
      {/* Fast Search Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-[#0F172A]">Fast Farmer Search</h1>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Find an existing farmer before weighment by Name, Mobile, Farmer ID, Receipt Number, or Tractor Number.
            </p>
          </div>
          <Link
            href="/employee/register-farmer"
            className="inline-flex items-center gap-1.5 self-start rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Register New Farmer
          </Link>
        </div>

        <div className="relative mt-4">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#15803D]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setLoading(true);
              setQuery(e.target.value);
            }}
            placeholder="Type Farmer Name, Mobile (e.g. 90000), Farmer ID (FMR-000004), Receipt (RCP-2026-0035), or Tractor (MP-49-AA-2004)..."
            className="w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFC] pl-10 pr-4 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#15803D] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Results */}
      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-[#DC2626]">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-52 rounded-xl border border-slate-200 bg-white p-5 animate-pulse" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8">
          <EmptyState
            title="No matching farmer account found"
            description="Verify the identifier or register this grower once as a permanent farmer account."
          />
          <div className="mt-4 flex justify-center">
            <Link
              href="/employee/register-farmer"
              className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
            >
              <UserPlus className="h-4 w-4" />
              Register New Farmer
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {results.map((farmer) => {
            const fin = farmer.financials;
            return (
              <div
                key={farmer._id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-2xs transition-colors hover:border-[#15803D]/50"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[#DCFCE7] px-2 py-0.5 font-mono text-xs font-bold text-[#14532D]">
                          {farmer.farmerId}
                        </span>
                        <StatusBadge status={farmer.status} />
                      </div>
                      <h3 className="mt-2 text-base font-bold text-[#0F172A]">
                        {farmer.fullName}
                      </h3>
                      <p className="text-xs text-[#64748B]">
                        S/o {farmer.fathersName || '—'} · Village: {farmer.village}
                      </p>
                    </div>
                  </div>

                  {farmer.matchedReceiptNumber && (
                    <p className="mt-2 inline-block rounded bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
                      Matched Receipt: {farmer.matchedReceiptNumber}
                    </p>
                  )}

                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-slate-100 bg-[#F8FAFC] p-3 text-xs">
                    <div>
                      <p className="text-[10px] text-[#64748B]">Mobile</p>
                      <p className="font-semibold text-[#0F172A]">{farmer.mobile}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#64748B]">Last Visit</p>
                      <p className="font-semibold text-[#0F172A]">
                        {fin?.lastVisit ? formatISTDate(fin.lastVisit) : 'No Visits'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#64748B]">Trolleys / Cane</p>
                      <p className="font-bold text-[#0F172A] tabular-nums">
                        {fin?.totalTrolleys ?? 0} · {formatNumber(fin?.totalSugarcaneQuintals ?? 0, 1)} Qtl
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#64748B]">Purchase / Paid</p>
                      <p className="font-semibold text-[#15803D] tabular-nums">
                        {formatINR(fin?.totalPurchaseAmount ?? 0)} / {formatINR(fin?.totalPaidAmount ?? 0)}
                      </p>
                    </div>
                    <div className="col-span-2 flex items-center justify-between border-t border-slate-200 pt-2">
                      <span className="text-[11px] font-semibold text-[#64748B]">
                        {(fin?.advanceBalance ?? 0) > 0 ? 'Advance Credit:' : 'Pending Payment:'}
                      </span>
                      <span
                        className={`font-bold tabular-nums ${
                          (fin?.advanceBalance ?? 0) > 0
                            ? 'text-blue-700'
                            : (fin?.outstandingAmount ?? 0) > 0
                              ? 'text-[#F59E0B]'
                              : 'text-[#16A34A]'
                        }`}
                      >
                        {(fin?.advanceBalance ?? 0) > 0
                          ? `+${formatINR(fin?.advanceBalance ?? 0)}`
                          : formatINR(fin?.outstandingAmount ?? 0)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  <Link
                    href={`/employee/farmers/${farmer._id}`}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#15803D] px-3 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Profile
                  </Link>
                  <Link
                    href={`/employee/farmers/${farmer._id}?tab=receipts`}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                    title="Previous Receipts"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Receipts
                  </Link>
                  <Link
                    href={`/employee/farmers/${farmer._id}?tab=payments`}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                    title="Payment History"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href={`/employee/weight-entry?farmerId=${farmer._id}`}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#15803D]/30 bg-[#DCFCE7]/50 px-3 py-1.5 text-[11px] font-bold text-[#14532D] hover:bg-[#DCFCE7]"
                  >
                    <Scale className="h-3.5 w-3.5" />
                    New Loaded Weight Entry
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
