'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckSquare, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient, extractApiError } from '@/lib/api';
import { FarmerUpdateRequestItem } from '@/types';
import { formatISTDateTime } from '@/lib/format';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DashboardSkeleton, EmptyState, ErrorState } from '@/components/ui/States';

export default function AdminApprovalsPage() {
  const [requests, setRequests] = useState<FarmerUpdateRequestItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setErrorMsg(null);
    try {
      const res = await apiClient.get('/farmers/update-requests', {
        params: { status: statusFilter || undefined },
      });
      setRequests(res.data?.data?.requests || []);
    } catch (error) {
      setErrorMsg(extractApiError(error, 'Failed to load farmer update requests.').message);
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    let active = true;
    apiClient
      .get('/farmers/update-requests', { params: { status: statusFilter || undefined } })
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
  }, [statusFilter]);

  const handleReview = async (requestId: string, decision: 'APPROVED' | 'REJECTED') => {
    try {
      await apiClient.patch(`/farmers/update-requests/${requestId}/review`, {
        decision,
        reviewNotes: `${decision} by Master Admin`,
      });
      toast.success(`Farmer update request ${decision.toLowerCase()}.`);
      loadRequests();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to process request.').message);
    }
  };

  if (isLoading) return <DashboardSkeleton />;
  if (errorMsg) return <ErrorState message={errorMsg} onRetry={loadRequests} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
            <CheckSquare className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0F172A]">Approval Requests</h1>
            <p className="text-xs text-[#64748B]">
              Review employee-submitted Farmer Profile Update Requests (version-checked). Receipt edit/delete approvals arrive in Phase 04+.
            </p>
          </div>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setIsLoading(true);
            setStatusFilter(e.target.value);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
        >
          <option value="PENDING">Pending Requests</option>
          <option value="APPROVED">Approved Requests</option>
          <option value="REJECTED">Rejected Requests</option>
          <option value="">All Farmer Requests</option>
        </select>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <h2 className="mb-4 text-sm font-bold text-[#0F172A]">
          Farmer Profile Update Requests ({requests.length})
        </h2>

        {requests.length === 0 ? (
          <EmptyState title="No farmer profile update requests in this view" />
        ) : (
          <div className="space-y-3">
            {requests.map((req) => (
              <div
                key={req._id}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-xs space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#0F172A]">{req.requestNumber}</span>
                    <StatusBadge status={req.requestType} />
                    {req.targetFarmer && (
                      <Link
                        href={`/master-admin/farmers/${req.targetFarmer._id}`}
                        className="font-bold text-[#15803D] hover:underline"
                      >
                        {req.targetFarmer.fullName} ({req.farmerIdCode})
                      </Link>
                    )}
                    <span className="text-[#64748B]">
                      Record Version: v{req.farmerRecordVersion}
                    </span>
                  </div>
                  <StatusBadge status={req.status} />
                </div>

                <p className="text-[#0F172A]">{req.reason}</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded border border-slate-200 bg-white p-2.5 font-mono text-[11px]">
                    <span className="font-sans font-semibold text-[#64748B]">Original: </span>
                    {JSON.stringify(req.originalValues)}
                  </div>
                  <div className="rounded border border-[#15803D]/30 bg-white p-2.5 font-mono text-[11px]">
                    <span className="font-sans font-semibold text-[#15803D]">Proposed: </span>
                    {JSON.stringify(req.proposedChanges)}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-[#64748B]">
                    Requested by {req.requestedBy?.fullName || 'Employee'} ·{' '}
                    {formatISTDateTime(req.createdAt)}
                  </span>

                  {req.status === 'PENDING' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleReview(req._id, 'REJECTED')}
                        className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 font-semibold text-[#DC2626] hover:bg-red-100 cursor-pointer"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReview(req._id, 'APPROVED')}
                        className="rounded-lg bg-[#15803D] px-3 py-1.5 font-semibold text-white hover:bg-[#14532D] cursor-pointer"
                      >
                        Approve &amp; Apply
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-xs text-amber-900 flex items-center gap-2.5">
        <Clock className="h-4 w-4 shrink-0 text-[#F59E0B]" />
        <span>
          <strong>Upcoming Phase Note:</strong> Receipt Edit &amp; Receipt Deletion Approval workflows will be activated alongside Manual Weight Entry in Phase 04+.
        </span>
      </div>
    </div>
  );
}
