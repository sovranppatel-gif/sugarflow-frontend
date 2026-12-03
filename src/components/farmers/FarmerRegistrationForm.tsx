'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  ExternalLink,
  Loader2,
  Sprout,
  UserPlus,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient, extractApiError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { FarmerDuplicateMatch, FarmerRecord } from '@/types';

const cleanDigits = (val: string) => val.replace(/[\s-]/g, '');

const farmerFormSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Farmer full name is required'),
    fathersName: z.string().trim().optional(),
    mobile: z
      .string()
      .trim()
      .refine((v) => /^\d{10}$/.test(cleanDigits(v)), 'Enter a valid 10-digit mobile number'),
    alternateMobile: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || /^\d{10}$/.test(cleanDigits(v)), 'Alternate mobile must be 10 digits'),
    photoUrl: z.string().trim().optional(),
    remarks: z.string().trim().optional(),
    village: z.string().trim().min(2, 'Village is required'),
    postOffice: z.string().trim().optional(),
    gramPanchayat: z.string().trim().optional(),
    tehsil: z.string().trim().optional(),
    district: z.string().trim().optional(),
    state: z.string().trim().optional(),
    pinCode: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || /^\d{6}$/.test(v), 'PIN Code must be 6 digits'),
    address: z.string().trim().optional(),
    bankAccountHolderName: z.string().trim().optional(),
    bankName: z.string().trim().optional(),
    bankBranchName: z.string().trim().optional(),
    bankAccountNumber: z.string().trim().optional(),
    confirmBankAccountNumber: z.string().trim().optional(),
    ifscCode: z
      .string()
      .trim()
      .toUpperCase()
      .optional()
      .refine(
        (v) => !v || /^[A-Z]{4}0[A-Z0-9]{6}$/.test(v),
        'IFSC must be 11 characters (e.g. SBIN0001234)'
      ),
    bankAccountType: z.enum(['SAVINGS', 'CURRENT', 'OTHER', '']).optional(),
    totalLandArea: z.string().optional(),
    sugarcaneCultivationArea: z.string().optional(),
    landUnit: z.enum(['ACRE', 'HECTARE']),
    sugarcaneVariety: z.string().trim().optional(),
    estimatedSupplyQuintals: z.string().optional(),
    preferredTractorNumber: z.string().trim().toUpperCase().optional(),
  })
  .superRefine((data, ctx) => {
    const acc = cleanDigits(data.bankAccountNumber || '');
    const conf = cleanDigits(data.confirmBankAccountNumber || '');
    if (acc || conf) {
      if (!/^\d{9,18}$/.test(acc)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['bankAccountNumber'],
          message: 'Account number must be 9 to 18 digits',
        });
      }
      if (acc !== conf) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['confirmBankAccountNumber'],
          message: 'Account numbers do not match',
        });
      }
      if (!data.bankName?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['bankName'],
          message: 'Bank name is required when providing account number',
        });
      }
      if (!data.ifscCode?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['ifscCode'],
          message: 'IFSC code is required when providing account number',
        });
      }
    }
  });

type FarmerFormValues = z.infer<typeof farmerFormSchema>;

export function FarmerRegistrationForm({
  portalMode,
}: {
  portalMode: 'ADMIN' | 'EMPLOYEE';
}) {
  const router = useRouter();
  const { user, currentShift } = useAuth();
  const basePath = portalMode === 'ADMIN' ? '/master-admin/farmers' : '/employee/farmers';
  const backHref = portalMode === 'ADMIN' ? '/master-admin/farmers' : '/employee/dashboard';

  const [nextFarmerId, setNextFarmerId] = useState('FMR-XXXXXX');
  const [showAddressExtra, setShowAddressExtra] = useState(false);
  const [showBankSection, setShowBankSection] = useState(false);
  const [showAgriSection, setShowAgriSection] = useState(false);

  // Duplicate check state
  const [duplicateMatches, setDuplicateMatches] = useState<FarmerDuplicateMatch[]>([]);
  const [hasHighConfidenceDup, setHasHighConfidenceDup] = useState(false);
  const [duplicateModalOpen, setDuplicateModalOpen] = useState(false);
  const [duplicateReason, setDuplicateReason] = useState('');
  const [pendingValues, setPendingValues] = useState<FarmerFormValues | null>(null);
  const [createdFarmer, setCreatedFarmer] = useState<FarmerRecord | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FarmerFormValues>({
    resolver: zodResolver(farmerFormSchema),
    defaultValues: {
      fullName: '',
      fathersName: '',
      mobile: '',
      alternateMobile: '',
      photoUrl: '',
      remarks: '',
      village: '',
      postOffice: '',
      gramPanchayat: '',
      tehsil: '',
      district: 'Narsinghpur',
      state: 'Madhya Pradesh',
      pinCode: '',
      address: '',
      bankAccountHolderName: '',
      bankName: '',
      bankBranchName: '',
      bankAccountNumber: '',
      confirmBankAccountNumber: '',
      ifscCode: '',
      bankAccountType: '',
      totalLandArea: '',
      sugarcaneCultivationArea: '',
      landUnit: 'ACRE',
      sugarcaneVariety: '',
      estimatedSupplyQuintals: '',
      preferredTractorNumber: '',
    },
  });

  useEffect(() => {
    let active = true;
    apiClient
      .get('/farmers/next-id')
      .then((res) => {
        if (active && res.data?.data?.nextFarmerId) {
          setNextFarmerId(res.data.data.nextFarmerId);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [createdFarmer]);

  const runLiveDuplicateCheck = async () => {
    const vals = getValues();
    if (!vals.fullName && !vals.mobile) return;
    try {
      const res = await apiClient.post('/farmers/check-duplicate', {
        fullName: vals.fullName || '',
        fathersName: vals.fathersName || '',
        mobile: vals.mobile || '',
        alternateMobile: vals.alternateMobile || '',
        village: vals.village || '',
        bankAccountNumber: vals.bankAccountNumber || '',
      });
      const data = res.data?.data;
      setDuplicateMatches(data?.matches || []);
      setHasHighConfidenceDup(Boolean(data?.hasHighConfidence));
    } catch {
      // Non-blocking background check
    }
  };

  const submitFarmerPayload = async (
    values: FarmerFormValues,
    override = false,
    reason = ''
  ) => {
    const payload = {
      ...values,
      totalLandArea: values.totalLandArea ? Number(values.totalLandArea) : null,
      sugarcaneCultivationArea: values.sugarcaneCultivationArea
        ? Number(values.sugarcaneCultivationArea)
        : null,
      estimatedSupplyQuintals: values.estimatedSupplyQuintals
        ? Number(values.estimatedSupplyQuintals)
        : null,
      allowDuplicateWithReason: override,
      duplicateReason: reason,
    };

    try {
      const res = await apiClient.post('/farmers', payload);
      const farmer: FarmerRecord = res.data?.data?.farmer;
      toast.success(`Farmer ${farmer.fullName} (${farmer.farmerId}) registered!`);
      setDuplicateModalOpen(false);
      setDuplicateMatches([]);
      setPendingValues(null);
      setDuplicateReason('');
      setCreatedFarmer(farmer);
    } catch (error) {
      const parsed = extractApiError(error, 'Failed to register farmer.');
      if (
        parsed.code === 'DUPLICATE_FARMER_WARNING' ||
        parsed.code === 'DUPLICATE_FARMER_BLOCKED'
      ) {
        const errData = (error as { response?: { data?: { details?: { matches?: FarmerDuplicateMatch[] } } } })
          ?.response?.data?.details;
        const matches = errData?.matches || [];
        setDuplicateMatches(matches);
        setHasHighConfidenceDup(
          parsed.code === 'DUPLICATE_FARMER_BLOCKED' ||
            matches.some((m) => m.confidence === 'HIGH')
        );
        setPendingValues(values);
        setDuplicateModalOpen(true);
        return;
      }
      toast.error(parsed.message);
    }
  };

  if (createdFarmer) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-xl border border-[#15803D]/30 bg-white p-7 shadow-xs">
          <div className="flex items-start gap-3.5 border-b border-slate-100 pb-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#0F172A]">
                Farmer Registered Successfully
              </h1>
              <p className="text-xs text-[#64748B]">
                Permanent Farmer Account created and ready for all future sugarcane trolley entries.
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-xs">
            <div>
              <p className="text-[#64748B]">Permanent Farmer ID</p>
              <p className="mt-0.5 text-base font-bold text-[#15803D]">{createdFarmer.farmerId}</p>
            </div>
            <div>
              <p className="text-[#64748B]">Farmer Name</p>
              <p className="mt-0.5 text-sm font-bold text-[#0F172A]">{createdFarmer.fullName}</p>
            </div>
            <div>
              <p className="text-[#64748B]">Village &amp; District</p>
              <p className="mt-0.5 font-semibold text-[#0F172A]">
                {createdFarmer.village}, {createdFarmer.district}
              </p>
            </div>
            <div>
              <p className="text-[#64748B]">Bank Details Status</p>
              <p className="mt-0.5 font-semibold text-[#0F172A]">
                {createdFarmer.bankDetailsStatus === 'PROVIDED'
                  ? `${createdFarmer.bankName} (${createdFarmer.bankAccountMasked})`
                  : 'Bank Details Pending'}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setCreatedFarmer(null);
                reset();
              }}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
            >
              Register Another Farmer
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={backHref}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                Back to Directory
              </Link>
              <button
                type="button"
                onClick={() => router.push(`${basePath}/${createdFarmer._id}`)}
                className="rounded-lg border border-[#15803D] bg-white px-4 py-2 text-xs font-semibold text-[#15803D] hover:bg-[#DCFCE7]/50 cursor-pointer"
              >
                Open Farmer Profile &amp; Card
              </button>
              <button
                type="button"
                onClick={() =>
                  router.push(
                    `${portalMode === 'ADMIN' ? '/master-admin/weight-entry' : '/employee/weight-entry'}?farmerId=${createdFarmer._id}`
                  )
                }
                className="rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D] cursor-pointer"
              >
                Proceed to Weight Entry
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0F172A]">Register New Farmer</h1>
            <p className="text-xs text-[#64748B]">
              Quick registration requires only Name, Mobile &amp; Village. Optional sections can be expanded as needed.
            </p>
          </div>
        </div>

        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </Link>
      </div>

      {/* Inline Live Duplicate Alert Banner */}
      {duplicateMatches.length > 0 && !duplicateModalOpen && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-amber-900">
              <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
              Possible Existing Farmer Found ({duplicateMatches.length} match
              {duplicateMatches.length > 1 ? 'es' : ''})
            </div>
            <button
              type="button"
              onClick={() => setDuplicateModalOpen(true)}
              className="rounded-md bg-amber-200/70 px-3 py-1 font-semibold text-amber-950 hover:bg-amber-200 cursor-pointer"
            >
              Review Matching Records
            </button>
          </div>
          <p className="mt-1 text-amber-900">
            Farmers should be registered only once. Open an existing record if this farmer has supplied before.
          </p>
        </div>
      )}

      <form
        onSubmit={handleSubmit((vals) => submitFarmerPayload(vals, false, ''))}
        className="space-y-5"
      >
        {/* Section A: Personal Information */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-[#0F172A]">A. Personal Information</h2>
            <span className="rounded-md bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-bold text-[#14532D]">
              Next Permanent ID: {nextFarmerId}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Farmer Full Name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                {...register('fullName', { onBlur: runLiveDuplicateCheck })}
                placeholder="e.g. Rajesh Patel"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
              />
              {errors.fullName && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.fullName.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Father&apos;s / Husband&apos;s Name
              </label>
              <input
                type="text"
                {...register('fathersName')}
                placeholder="Optional"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Mobile Number <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                {...register('mobile', { onBlur: runLiveDuplicateCheck })}
                placeholder="10-digit mobile"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
              />
              {errors.mobile && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.mobile.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Alternate Mobile Number
              </label>
              <input
                type="text"
                {...register('alternateMobile', { onBlur: runLiveDuplicateCheck })}
                placeholder="Optional 10-digit mobile"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
              {errors.alternateMobile && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.alternateMobile.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Farmer Photo URL (Optional)
              </label>
              <input
                type="text"
                {...register('photoUrl')}
                placeholder="Optional URL"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Remarks</label>
              <input
                type="text"
                {...register('remarks')}
                placeholder="Optional registration notes"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Section B: Address Information */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#15803D]" />
              <h2 className="text-sm font-bold text-[#0F172A]">B. Address Information</h2>
            </div>
            <button
              type="button"
              onClick={() => setShowAddressExtra((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline cursor-pointer"
            >
              {showAddressExtra ? (
                <>
                  Hide Optional Address Fields <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Expand Full Address Fields <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Village <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                {...register('village', { onBlur: runLiveDuplicateCheck })}
                placeholder="e.g. Kareli / Bhainsa"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
              />
              {errors.village && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.village.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">District</label>
              <input
                type="text"
                {...register('district')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">State</label>
              <input
                type="text"
                {...register('state')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>
          </div>

          {showAddressExtra && (
            <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                  Post Office
                </label>
                <input
                  type="text"
                  {...register('postOffice')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                  Gram Panchayat
                </label>
                <input
                  type="text"
                  {...register('gramPanchayat')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Tehsil</label>
                <input
                  type="text"
                  {...register('tehsil')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">PIN Code</label>
                <input
                  type="text"
                  {...register('pinCode')}
                  placeholder="6 digits"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                {errors.pinCode && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.pinCode.message}</p>
                )}
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                  Complete Address
                </label>
                <input
                  type="text"
                  {...register('address')}
                  placeholder="Ward, landmark, street"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}
        </div>

        {/* Section C: Bank Details (Expandable, Optional) */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <button
            type="button"
            onClick={() => setShowBankSection((v) => !v)}
            className="flex w-full items-center justify-between text-left cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-[#15803D]" />
              <div>
                <h2 className="text-sm font-bold text-[#0F172A]">
                  C. Bank Details (Optional — Encrypted at Rest)
                </h2>
                <p className="text-xs text-[#64748B]">
                  Leave blank if unavailable now; status will show as Bank Details Pending.
                </p>
              </div>
            </div>
            {showBankSection ? (
              <ChevronUp className="h-4 w-4 text-[#64748B]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#64748B]" />
            )}
          </button>

          {showBankSection && (
            <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                  Account Holder Name
                </label>
                <input
                  type="text"
                  {...register('bankAccountHolderName')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                  Bank Name
                </label>
                <input
                  type="text"
                  {...register('bankName')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                {errors.bankName && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.bankName.message}</p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                  Branch Name
                </label>
                <input
                  type="text"
                  {...register('bankBranchName')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                  Account Number
                </label>
                <input
                  type="text"
                  {...register('bankAccountNumber', { onBlur: runLiveDuplicateCheck })}
                  placeholder="9 to 18 digits"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
                {errors.bankAccountNumber && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.bankAccountNumber.message}</p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                  Confirm Account Number
                </label>
                <input
                  type="text"
                  {...register('confirmBankAccountNumber')}
                  placeholder="Re-enter account number"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
                {errors.confirmBankAccountNumber && (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {errors.confirmBankAccountNumber.message}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                  IFSC Code
                </label>
                <input
                  type="text"
                  {...register('ifscCode')}
                  placeholder="e.g. SBIN0001234"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase"
                />
                {errors.ifscCode && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.ifscCode.message}</p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                  Account Type
                </label>
                <select
                  {...register('bankAccountType')}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Select (Optional)</option>
                  <option value="SAVINGS">Savings</option>
                  <option value="CURRENT">Current</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Section D: Agriculture Information (Expandable, Optional) */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <button
            type="button"
            onClick={() => setShowAgriSection((v) => !v)}
            className="flex w-full items-center justify-between text-left cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Sprout className="h-4 w-4 text-[#15803D]" />
              <div>
                <h2 className="text-sm font-bold text-[#0F172A]">
                  D. Agriculture &amp; Tractor Information (Optional)
                </h2>
                <p className="text-xs text-[#64748B]">
                  Cultivation area, cane variety, estimated supply, and preferred tractor registration.
                </p>
              </div>
            </div>
            {showAgriSection ? (
              <ChevronUp className="h-4 w-4 text-[#64748B]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#64748B]" />
            )}
          </button>

          {showAgriSection && (
            <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                  Total Agricultural Land
                </label>
                <input
                  type="number"
                  step="0.1"
                  {...register('totalLandArea')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                  Sugarcane Cultivation Area
                </label>
                <input
                  type="number"
                  step="0.1"
                  {...register('sugarcaneCultivationArea')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Land Unit</label>
                <select
                  {...register('landUnit')}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="ACRE">Acre</option>
                  <option value="HECTARE">Hectare</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                  Sugarcane Variety
                </label>
                <input
                  type="text"
                  {...register('sugarcaneVariety')}
                  placeholder="e.g. CO-86032 / CO-0238"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                  Estimated Supply (Quintals)
                </label>
                <input
                  type="number"
                  {...register('estimatedSupplyQuintals')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                  Preferred Tractor Number
                </label>
                <input
                  type="text"
                  {...register('preferredTractorNumber')}
                  placeholder="e.g. MP-49-AA-2025"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
                />
              </div>
            </div>
          )}
        </div>

        {/* Section E: Auto-Captured Registration Metadata */}
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-xs text-[#64748B] flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong className="text-[#0F172A]">E. Registration Audit:</strong>{' '}
            {user?.fullName} ({user?.role}) · Shift:{' '}
            <strong className="text-[#15803D]">
              {currentShift?.shiftName || 'Current IST Shift'}
            </strong>
          </div>
          <span>Registration Timestamp: Automatic (UTC stored, IST displayed)</span>
        </div>

        <div className="flex items-center justify-end gap-3">
          <Link
            href={backHref}
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#14532D] disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isSubmitting ? 'Registering Farmer...' : 'Register Farmer Account'}
          </button>
        </div>
      </form>

      {/* Duplicate Resolution Modal */}
      {duplicateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-amber-300 bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start gap-3 border-b border-slate-100 pb-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-[#F59E0B]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">
                  Existing Farmer Match Detected
                </h3>
                <p className="text-xs text-[#64748B]">
                  {hasHighConfidenceDup && portalMode === 'EMPLOYEE'
                    ? 'High-confidence match found. Employees cannot bypass high-confidence duplicate warnings without Master Admin authorization.'
                    : 'Review matching records below. If this is a distinct person (e.g., family member sharing a mobile number), you may continue with a reason.'}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {duplicateMatches.map((match) => (
                <div
                  key={match._id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-xs sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#15803D]">{match.farmerId}</span>
                      <span className="font-bold text-[#0F172A]">{match.fullName}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          match.confidence === 'HIGH'
                            ? 'bg-red-100 text-[#DC2626]'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {match.confidence} MATCH
                      </span>
                    </div>
                    <p className="mt-1 text-[#64748B]">
                      Village: <strong className="text-[#0F172A]">{match.village}</strong> · Mobile:{' '}
                      <strong className="text-[#0F172A]">{match.mobileMasked}</strong> · Total Trolleys:{' '}
                      <strong className="text-[#0F172A]">{match.totalTrolleys}</strong>
                    </p>
                    <p className="mt-1 text-[11px] text-amber-800">
                      Matched on: {match.matchReasons.join(', ')}
                    </p>
                  </div>

                  <Link
                    href={`${basePath}/${match._id}`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
                  >
                    Open Existing Farmer
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))}
            </div>

            {(!hasHighConfidenceDup || portalMode === 'ADMIN') && pendingValues && (
              <div className="mt-4 border-t border-slate-200 pt-4 space-y-3">
                <label className="block text-xs font-semibold text-[#0F172A]">
                  Continue Registration Reason (Required to confirm distinct farmer)
                </label>
                <input
                  type="text"
                  value={duplicateReason}
                  onChange={(e) => setDuplicateReason(e.target.value)}
                  placeholder="e.g. Son/spouse sharing family mobile number — verified separate landholder"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDuplicateModalOpen(false)}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel &amp; Review
                  </button>
                  <button
                    type="button"
                    disabled={!duplicateReason.trim() || isSubmitting}
                    onClick={() =>
                      submitFarmerPayload(pendingValues, true, duplicateReason.trim())
                    }
                    className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
                  >
                    Continue Registration with Reason
                  </button>
                </div>
              </div>
            )}

            {hasHighConfidenceDup && portalMode === 'EMPLOYEE' && (
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setDuplicateModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
                >
                  Close &amp; Review
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
