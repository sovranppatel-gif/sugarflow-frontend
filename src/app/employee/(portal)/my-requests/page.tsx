'use client';

import React, { useEffect, useState } from 'react';
import { FileCheck2 } from 'lucide-react';
import { apiClient, extractApiError } from '@/lib/api';
import { ApprovalRequestItem } from '@/types';
import { formatISTDateTime } from '@/lib/format';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DashboardSkeleton, EmptyState, ErrorState } from '@/components/ui/States';

export default function EmployeeMyRequestsPage() {
  const [requests, setRequests] = useState<ApprovalRequestItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiClient
      .get('/employee/my-requests')
      .then((res) => {
        if (active) setRequests(res.data?.data?.requests || []);
      })
      .catch((error) => {
        if (active) setErrorMsg(extractApiError(error, 'Failed to load approval requests.').message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (isLoading) return <DashboardSkeleton />;
  if (errorMsg) return <ErrorState message={errorMsg} />;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#15803D]">
          <FileCheck2 className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-[#0F172A]">My Receipt Approval Requests</h1>
          <p className="text-xs text-[#64748B]">
            Track receipt edit and deletion requests submitted for Master Admin review
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        {requests.length === 0 ? (
          <EmptyState
            title="No approval requests submitted yet"
            description="Saved receipts are locked for audit safety. Submit a request when a receipt correction is required."
          />
        ) : (
          <div className="space-y-3">
            {requests.map((req) => (
              <div
                key={req._id}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#0F172A]">{req.requestNumber}</span>
                    <StatusBadge status={req.requestType} />
                    <span className="font-semibold text-[#64748B]">
                      Receipt: {req.receiptNumber}
                    </span>
                  </div>
                  <StatusBadge status={req.status} />
                </div>
                <p className="mt-2 text-[#0F172A]">{req.reason}</p>
                <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-[#64748B]">
                  <span>Submitted: {formatISTDateTime(req.createdAt)}</span>
                  {req.reviewedAt && <span>Reviewed: {formatISTDateTime(req.reviewedAt)}</span>}
                  {req.reviewNotes && <span>Notes: {req.reviewNotes}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
