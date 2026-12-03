'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  ExternalLink,
  Hourglass,
  IndianRupee,
  Loader2,
  Printer,
  RefreshCw,
  Scale,
  Search,
  ShieldAlert,
  Truck,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient, extractApiError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import {
  FarmerRecord,
  TrolleyEntryItem,
  WeighmentStatsData,
} from '@/types';
import {
  formatINR,
  formatISTDate,
  formatISTDateTime,
  formatNumber,
  formatShiftLabel,
} from '@/lib/format';
import {
  CANE_VARIETY_OPTIONS,
  calculateWeighmentPreview,
  normalizeVehicleDisplay,
} from '@/lib/weighmentCalc';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DashboardSkeleton, ErrorState } from '@/components/ui/States';
import {
  CompletedReceiptModal,
  LoadedSlipModal,
} from '@/components/weighments/ReceiptAndSlipModals';

type ModeTab = 'loaded' | 'complete';

const generateIdempotencyKey = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

export function WeightEntryWorkspace({
  portalMode,
}: {
  portalMode: 'ADMIN' | 'EMPLOYEE';
}) {
  const { user } = useAuth();
  const basePath = portalMode === 'ADMIN' ? '/master-admin' : '/employee';

  const [activeTab, setActiveTab] = useState<ModeTab>('loaded');
  const [statsData, setStatsData] = useState<WeighmentStatsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Loaded Weight Entry State
  const [farmerQuery, setFarmerQuery] = useState('');
  const [farmerResults, setFarmerResults] = useState<FarmerRecord[]>([]);
  const [searchingFarmers, setSearchingFarmers] = useState(false);
  const [selectedFarmer, setSelectedFarmer] = useState<FarmerRecord | null>(null);

  const [vehicleNumber, setVehicleNumber] = useState('');
  const [trolleyNumber, setTrolleyNumber] = useState('');
  const [driverName, setDriverName] = useState('');
  const [caneVariety, setCaneVariety] = useState('CO-0238');
  const [loadedWeightKg, setLoadedWeightKg] = useState('');
  const [loadedRemarks, setLoadedRemarks] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState<string>(generateIdempotencyKey);

  const [vehicleConflict, setVehicleConflict] = useState<{
    hasActivePending: boolean;
    pendingEntry: TrolleyEntryItem | null;
  } | null>(null);
  const [confirmLoadedOpen, setConfirmLoadedOpen] = useState(false);
  const [submittingLoaded, setSubmittingLoaded] = useState(false);
  const [savedLoadedEntry, setSavedLoadedEntry] = useState<TrolleyEntryItem | null>(null);

  // Complete Empty Weight State
  const [pendingQuery, setPendingQuery] = useState('');
  const [pendingSuggestions, setPendingSuggestions] = useState<TrolleyEntryItem[]>([]);
  const [searchingPending, setSearchingPending] = useState(false);
  const [selectedPending, setSelectedPending] = useState<TrolleyEntryItem | null>(null);
  const [emptyWeightKg, setEmptyWeightKg] = useState('');
  const [completionRemarks, setCompletionRemarks] = useState('');
  const [allowInactiveOverride, setAllowInactiveOverride] = useState(false);
  const [confirmCompleteOpen, setConfirmCompleteOpen] = useState(false);
  const [submittingComplete, setSubmittingComplete] = useState(false);
  const [completedEntry, setCompletedEntry] = useState<TrolleyEntryItem | null>(null);
  const [unusualWarning, setUnusualWarning] = useState<string | null>(null);

  // Slip & Receipt Modals
  const [slipModalEntryId, setSlipModalEntryId] = useState<string | null>(null);
  const [receiptModalEntryId, setReceiptModalEntryId] = useState<string | null>(null);

  const loadedWeightInputRef = useRef<HTMLInputElement | null>(null);
  const emptyWeightInputRef = useRef<HTMLInputElement | null>(null);

  const loadWorkspaceStats = useCallback(async () => {
    try {
      const res = await apiClient.get<{ data: WeighmentStatsData }>('/weighments/stats');
      setStatsData(res.data.data);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Failed to load weighment workspace context.').message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadPendingSuggestions = useCallback(async (searchTerm = '') => {
    setSearchingPending(true);
    try {
      const res = await apiClient.get<{
        data: { entries: TrolleyEntryItem[] };
      }>('/weighments/pending', {
        params: { search: searchTerm, limit: 8, sortOrder: 'OLDEST_FIRST' },
      });
      setPendingSuggestions(res.data.data.entries || []);
    } catch {
      // ignore transient search error
    } finally {
      setSearchingPending(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadWorkspaceStats();
      void loadPendingSuggestions('');
    }, 0);
    return () => clearTimeout(timer);
  }, [loadWorkspaceStats, loadPendingSuggestions]);

  // Read URL context (?farmerId=... | ?tab=complete&entryId=... | ?receipt=...) safely
  useEffect(() => {
    let cancelled = false;
    const params =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    if (!params) return;

    const farmerId = params.get('farmerId');
    const tabParam = params.get('tab');
    const entryId = params.get('entryId') || params.get('receipt');

    (async () => {
      if (tabParam === 'complete' || entryId) {
        if (!cancelled) setActiveTab('complete');
      }

      if (farmerId) {
        try {
          const res = await apiClient.get<{ data: { farmer: FarmerRecord } }>(
            `/farmers/${farmerId}`
          );
          if (!cancelled && res.data.data?.farmer) {
            const f = res.data.data.farmer;
            setSelectedFarmer(f);
            if (f.preferredTractorNumber && !vehicleNumber) {
              setVehicleNumber(normalizeVehicleDisplay(f.preferredTractorNumber));
            }
            if (f.sugarcaneVariety) {
              setCaneVariety(f.sugarcaneVariety);
            }
          }
        } catch {
          // ignore if invalid param
        }
      }

      if (entryId) {
        try {
          const res = await apiClient.get<{ data: { entry: TrolleyEntryItem } }>(
            `/weighments/${entryId}`
          );
          if (!cancelled && res.data.data?.entry) {
            const e = res.data.data.entry;
            if (e.weighmentStatus === 'PENDING_WEIGHMENT') {
              setSelectedPending(e);
              setActiveTab('complete');
            }
          }
        } catch {
          // fallback search by receipt string if not ObjectId
          try {
            const res = await apiClient.get<{ data: { entries: TrolleyEntryItem[] } }>(
              '/weighments/search',
              { params: { q: entryId, weighmentStatus: 'PENDING_WEIGHMENT' } }
            );
            if (!cancelled && res.data.data.entries?.[0]) {
              setSelectedPending(res.data.data.entries[0]);
              setActiveTab('complete');
            }
          } catch {
            // ignore
          }
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced Farmer Search
  useEffect(() => {
    const q = farmerQuery.trim();
    if (q.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearchingFarmers(true);
      try {
        const res = await apiClient.get<{ data: { farmers: FarmerRecord[] } }>(
          '/farmers/search',
          { params: { q, limit: 8 } }
        );
        if (!cancelled) {
          setFarmerResults(res.data.data.farmers || []);
        }
      } catch {
        if (!cancelled) setFarmerResults([]);
      } finally {
        if (!cancelled) setSearchingFarmers(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [farmerQuery]);

  // Debounced Vehicle Pending Conflict Check
  useEffect(() => {
    const trimmed = vehicleNumber.trim();
    if (trimmed.length < 4) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await apiClient.get<{
          data: { hasActivePending: boolean; pendingEntry: TrolleyEntryItem | null };
        }>('/weighments/check-vehicle', {
          params: { vehicleNumber: trimmed },
        });
        if (!cancelled) {
          setVehicleConflict(res.data.data);
        }
      } catch {
        if (!cancelled) setVehicleConflict(null);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [vehicleNumber]);

  // Debounced Pending Weighment Search
  useEffect(() => {
    const q = pendingQuery.trim();
    const timer = setTimeout(() => {
      void loadPendingSuggestions(q);
    }, 300);
    return () => clearTimeout(timer);
  }, [pendingQuery, loadPendingSuggestions]);

  // Warn on unsaved changes before tab close/reload
  const hasUnsavedLoaded = Boolean(
    !savedLoadedEntry && (loadedWeightKg.trim() || vehicleNumber.trim() || selectedFarmer)
  );
  const hasUnsavedEmpty = Boolean(!completedEntry && (emptyWeightKg.trim() || selectedPending));

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedLoaded || hasUnsavedEmpty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasUnsavedLoaded, hasUnsavedEmpty]);

  const handleSelectFarmer = (farmer: FarmerRecord) => {
    setSelectedFarmer(farmer);
    setFarmerQuery('');
    setFarmerResults([]);
    setSavedLoadedEntry(null);
    if (farmer.preferredTractorNumber && !vehicleNumber.trim()) {
      setVehicleNumber(normalizeVehicleDisplay(farmer.preferredTractorNumber));
    }
    if (farmer.sugarcaneVariety) {
      setCaneVariety(farmer.sugarcaneVariety);
    }
  };

  const resetLoadedForm = () => {
    setSelectedFarmer(null);
    setFarmerQuery('');
    setFarmerResults([]);
    setVehicleNumber('');
    setTrolleyNumber('');
    setDriverName('');
    setCaneVariety('CO-0238');
    setLoadedWeightKg('');
    setLoadedRemarks('');
    setVehicleConflict(null);
    setSavedLoadedEntry(null);
    setIdempotencyKey(generateIdempotencyKey());
  };

  const limits = statsData?.weightLimits || {
    minLoadedWeightKg: 500,
    maxLoadedWeightKg: 100000,
    minEmptyWeightKg: 300,
    maxEmptyWeightKg: 50000,
    unusualNetLowKg: 500,
    unusualNetHighKg: 30000,
  };

  const parsedLoadedKg = Number(loadedWeightKg);
  const isLoadedValid =
    Boolean(selectedFarmer) &&
    selectedFarmer?.status === 'ACTIVE' &&
    Boolean(statsData?.activeSeason) &&
    Boolean(statsData?.activeRate) &&
    vehicleNumber.trim().length >= 3 &&
    !vehicleConflict?.hasActivePending &&
    Number.isFinite(parsedLoadedKg) &&
    Number.isInteger(parsedLoadedKg) &&
    parsedLoadedKg >= limits.minLoadedWeightKg &&
    parsedLoadedKg <= limits.maxLoadedWeightKg;

  const openLoadedConfirm = () => {
    if (!selectedFarmer) {
      toast.error('Please select an existing farmer before saving.');
      return;
    }
    if (selectedFarmer.status !== 'ACTIVE') {
      toast.error('Loaded weight entries cannot be created for inactive farmers.');
      return;
    }
    if (!statsData?.activeSeason || !statsData?.activeRate) {
      toast.error('Active crushing season or sugarcane rate configuration is missing.');
      return;
    }
    if (vehicleConflict?.hasActivePending) {
      toast.error('This vehicle already has an active pending weighment.');
      return;
    }
    if (
      !Number.isInteger(parsedLoadedKg) ||
      parsedLoadedKg < limits.minLoadedWeightKg ||
      parsedLoadedKg > limits.maxLoadedWeightKg
    ) {
      toast.error(
        `Loaded weight must be a whole number between ${formatNumber(limits.minLoadedWeightKg)} and ${formatNumber(limits.maxLoadedWeightKg)} kg.`
      );
      return;
    }
    setConfirmLoadedOpen(true);
  };

  const submitLoadedEntry = async () => {
    if (!selectedFarmer || submittingLoaded) return;
    setSubmittingLoaded(true);
    try {
      const res = await apiClient.post<{
        data: { entry: TrolleyEntryItem; isIdempotentReplay: boolean };
      }>('/weighments/loaded', {
        farmerId: selectedFarmer._id,
        vehicleNumber: normalizeVehicleDisplay(vehicleNumber),
        trolleyNumber: trolleyNumber.trim(),
        driverName: driverName.trim(),
        caneVariety: caneVariety.trim() || 'CO-0238',
        loadedWeightKg: parsedLoadedKg,
        remarks: loadedRemarks.trim(),
        idempotencyKey,
      });

      const created = res.data.data.entry;
      setSavedLoadedEntry(created);
      setConfirmLoadedOpen(false);
      toast.success(
        `Loaded weight saved (${created.receiptNumber}). Pending empty trolley weighment.`
      );
      await Promise.all([loadWorkspaceStats(), loadPendingSuggestions('')]);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save loaded weight entry.').message);
    } finally {
      setSubmittingLoaded(false);
    }
  };

  // Empty weight completion helpers
  const pendingFarmerObj =
    selectedPending?.farmer && typeof selectedPending.farmer === 'object'
      ? (selectedPending.farmer as FarmerRecord)
      : null;
  const isPendingFarmerInactive = pendingFarmerObj?.status === 'INACTIVE';

  const completionPreview = calculateWeighmentPreview({
    loadedWeightKg: selectedPending?.loadedWeightKg || 0,
    emptyWeightKg: emptyWeightKg || null,
    appliedRatePerQuintal: selectedPending?.appliedRatePerQuintal || 0,
  });

  const parsedEmptyKg = Number(emptyWeightKg);
  const isEmptyRangeValid =
    Number.isInteger(parsedEmptyKg) &&
    parsedEmptyKg >= limits.minEmptyWeightKg &&
    parsedEmptyKg <= limits.maxEmptyWeightKg &&
    Boolean(selectedPending) &&
    parsedEmptyKg < (selectedPending?.loadedWeightKg || 0);

  const isUnusualNetPreview =
    completionPreview.isValidNet &&
    (completionPreview.netWeightKg < limits.unusualNetLowKg ||
      completionPreview.netWeightKg > limits.unusualNetHighKg);

  const openCompleteConfirm = () => {
    if (!selectedPending) {
      toast.error('Please select a pending trolley entry first.');
      return;
    }
    if (isPendingFarmerInactive && portalMode !== 'ADMIN') {
      toast.error(
        'This farmer is inactive. Only Master Admin can review or override completion.'
      );
      return;
    }
    if (isPendingFarmerInactive && portalMode === 'ADMIN' && !allowInactiveOverride) {
      toast.error(
        'Enable the Master Admin Override toggle to complete weighment for an inactive farmer.'
      );
      return;
    }
    if (
      !Number.isInteger(parsedEmptyKg) ||
      parsedEmptyKg < limits.minEmptyWeightKg ||
      parsedEmptyKg > limits.maxEmptyWeightKg
    ) {
      toast.error(
        `Empty weight must be a whole number between ${formatNumber(limits.minEmptyWeightKg)} and ${formatNumber(limits.maxEmptyWeightKg)} kg.`
      );
      return;
    }
    if (parsedEmptyKg >= selectedPending.loadedWeightKg) {
      toast.error(
        `Empty weight (${parsedEmptyKg} kg) must be strictly less than loaded weight (${selectedPending.loadedWeightKg} kg).`
      );
      return;
    }
    setConfirmCompleteOpen(true);
  };

  const submitCompleteWeighment = async () => {
    if (!selectedPending || submittingComplete) return;
    setSubmittingComplete(true);
    try {
      const res = await apiClient.post<{
        data: { entry: TrolleyEntryItem; unusualWeightWarning?: string | null };
      }>(`/weighments/${selectedPending._id}/complete`, {
        emptyWeightKg: parsedEmptyKg,
        completionRemarks: completionRemarks.trim(),
        allowInactiveFarmerOverride: allowInactiveOverride,
        expectedRecordVersion: selectedPending.recordVersion || 1,
      });

      const finished = res.data.data.entry;
      setCompletedEntry(finished);
      setUnusualWarning(res.data.data.unusualWeightWarning || null);
      setConfirmCompleteOpen(false);
      toast.success(
        `Weighment completed (${finished.receiptNumber}) · Net ${formatNumber(finished.netWeightQuintals, 2)} Qtl (${formatINR(finished.purchaseAmount || 0)})`
      );
      await Promise.all([loadWorkspaceStats(), loadPendingSuggestions('')]);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to complete weighment.').message);
    } finally {
      setSubmittingComplete(false);
    }
  };

  if (isLoading) return <DashboardSkeleton />;
  if (errorMsg || !statsData) {
    return (
      <ErrorState
        message={errorMsg || 'Unable to load weighment workspace.'}
        onRetry={() => {
          setIsLoading(true);
          void loadWorkspaceStats();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Context Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-bold text-[#14532D]">
              <Scale className="h-3.5 w-3.5" />
              {statsData.currentShift.shiftName} ({statsData.currentShift.timingLabel})
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              Operator: {user?.fullName} {user?.employeeId ? `(${user.employeeId})` : '(Master Admin)'}
            </span>
            {statsData.activeSeason && (
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                Season: {statsData.activeSeason.seasonCode}
              </span>
            )}
          </div>
          <h1 className="mt-2.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Manual Sugarcane Weight Entry Workspace
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Two-stage manual tractor-trolley weighbridge workflow supporting cross-shift completion.
          </p>
        </div>

        {/* Active Rate Card */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-[#15803D]/25 bg-[#DCFCE7]/50 px-4 py-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#14532D]">
              Active Cane Rate
            </p>
            {statsData.activeRate ? (
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="text-xl font-black text-[#15803D]">
                  {formatINR(statsData.activeRate.ratePerQuintal)}
                </span>
                <span className="text-xs font-semibold text-slate-600">
                  / Quintal ({statsData.activeRate.rateCode})
                </span>
              </div>
            ) : (
              <p className="mt-0.5 text-xs font-semibold text-red-700">
                No active rate configured
              </p>
            )}
            {statsData.activeRate && (
              <p className="text-[11px] text-slate-500">
                Effective {formatISTDate(statsData.activeRate.effectiveFrom)}
              </p>
            )}
          </div>

          {portalMode === 'ADMIN' && (
            <Link
              href="/master-admin/rates"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <IndianRupee className="h-3.5 w-3.5 text-[#15803D]" />
              Rate Settings
            </Link>
          )}
        </div>
      </div>

      {/* Warning if active season or active rate is missing */}
      {(!statsData.activeSeason || !statsData.activeRate) && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <p className="font-bold">Configuration Required Before New Loaded Weight Entries</p>
            <p className="text-xs mt-0.5">
              Both an Active Crushing Season and an Active Sugarcane Rate Config are required to lock the procurement rate on loaded weighments.
            </p>
          </div>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard
          title="Today Loaded Entries"
          value={formatNumber(statsData.stats?.todayLoadedEntries ?? 0)}
          subtitle="Stage 1 arrivals today"
          icon={Truck}
          tone="default"
        />
        <StatCard
          title="Today Completed"
          value={formatNumber(statsData.stats?.todayCompletedWeighments ?? 0)}
          subtitle="Two-stage finalized today"
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          title="Pending Weighments"
          value={formatNumber(statsData.stats?.totalPendingWeighments ?? 0)}
          subtitle={`${statsData.stats?.previousShiftPending ?? 0} from previous shifts`}
          icon={Hourglass}
          tone="warning"
        />
        <StatCard
          title="Today Net Cane"
          value={`${formatNumber(statsData.stats?.todayNetSugarcaneQuintals ?? 0, 2)} Qtl`}
          subtitle={`${formatNumber(statsData.stats?.todayNetSugarcaneKg ?? 0)} kg`}
          icon={Scale}
        />
        <StatCard
          title="Today Purchase Value"
          value={formatINR(statsData.stats?.todayPurchaseAmount ?? 0)}
          subtitle="Calculated on locked rates"
          icon={IndianRupee}
        />
      </div>

      {/* Mode Switch Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('loaded')}
            className={`rounded-lg px-4 py-2 text-sm font-bold transition cursor-pointer ${
              activeTab === 'loaded'
                ? 'bg-[#15803D] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            1. New Loaded Weight Entry
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('complete');
              void loadPendingSuggestions(pendingQuery);
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition cursor-pointer ${
              activeTab === 'complete'
                ? 'bg-[#15803D] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            2. Complete Empty Weight Entry
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                activeTab === 'complete'
                  ? 'bg-white/20 text-white'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {statsData.stats?.totalPendingWeighments ?? 0}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`${basePath}/pending-weighment`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Hourglass className="h-3.5 w-3.5 text-amber-600" />
            Open Pending Queue
          </Link>
          <Link
            href={`${basePath}/receipts`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5 text-[#15803D]" />
            Receipts History
          </Link>
        </div>
      </div>

      {/* TAB 1: NEW LOADED WEIGHT ENTRY */}
      {activeTab === 'loaded' && (
        <div
          className="grid grid-cols-1 gap-6 xl:grid-cols-12"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') {
              e.preventDefault();
            }
          }}
        >
          {/* Left Column: Farmer Selection & Loaded Entry Form */}
          <div className="space-y-6 xl:col-span-8">
            {savedLoadedEntry && (
              <div className="rounded-2xl border border-[#15803D]/30 bg-[#DCFCE7]/50 p-5 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#15803D]" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#14532D]">
                        Loaded Weighment Saved — Pending Empty Weighment
                      </p>
                      <h3 className="mt-0.5 font-mono text-lg font-extrabold text-slate-900">
                        {savedLoadedEntry.receiptNumber}
                      </h3>
                      <p className="mt-0.5 text-sm text-slate-700">
                        {savedLoadedEntry.farmerName} ({savedLoadedEntry.farmerIdCode}) ·{' '}
                        <span className="font-mono font-semibold">
                          {savedLoadedEntry.vehicleNumber}
                        </span>{' '}
                        · Loaded:{' '}
                        <span className="font-bold">
                          {formatNumber(savedLoadedEntry.loadedWeightKg)} kg
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setSlipModalEntryId(savedLoadedEntry._id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#14532D] cursor-pointer"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Print Temporary Loaded Slip
                    </button>
                    <button
                      type="button"
                      onClick={resetLoadedForm}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      New Entry
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Step 1: Farmer Lookup */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Step 1 · Select Registered Farmer
                  </h2>
                  <p className="text-xs text-slate-500">
                    Search once by Farmer ID, Name, Mobile, Village, or Vehicle Number. Register new farmers only if not already in records.
                  </p>
                </div>
                <Link
                  href={
                    portalMode === 'ADMIN'
                      ? '/master-admin/farmers/new?returnTo=weight-entry'
                      : '/employee/register-farmer?returnTo=weight-entry'
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#15803D]/30 bg-[#DCFCE7]/40 px-3 py-1.5 text-xs font-bold text-[#14532D] hover:bg-[#DCFCE7]"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Register New Farmer
                </Link>
              </div>

              <div className="relative mt-4">
                <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={farmerQuery}
                  onChange={(e) => setFarmerQuery(e.target.value)}
                  placeholder="Type Farmer ID (FMR-...), Full Name, Village, Mobile, or Vehicle No..."
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-10 text-sm text-slate-900 focus:border-[#15803D] focus:bg-white focus:outline-none"
                />
                {searchingFarmers && (
                  <Loader2 className="absolute right-3.5 top-3 h-4 w-4 animate-spin text-[#15803D]" />
                )}

                {farmerResults.length > 0 && (
                  <div className="absolute z-20 mt-1.5 max-h-72 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
                    {farmerResults.map((farmer) => (
                      <button
                        key={farmer._id}
                        type="button"
                        onClick={() => handleSelectFarmer(farmer)}
                        className="flex w-full items-center justify-between gap-3 border-b border-slate-100 px-4 py-2.5 text-left hover:bg-slate-50 last:border-b-0 cursor-pointer"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#15803D]">
                              {farmer.farmerId}
                            </span>
                            <span className="text-sm font-semibold text-slate-900">
                              {farmer.fullName}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">
                            {farmer.village}
                            {farmer.district ? `, ${farmer.district}` : ''} · Mob: {farmer.mobile}
                            {farmer.preferredTractorNumber
                              ? ` · Vehicle: ${farmer.preferredTractorNumber}`
                              : ''}
                          </p>
                        </div>
                        <StatusBadge status={farmer.status} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {selectedFarmer && (
                <div
                  className={`mt-4 rounded-xl border p-4 ${
                    selectedFarmer.status === 'INACTIVE'
                      ? 'border-red-300 bg-red-50'
                      : 'border-[#15803D]/30 bg-[#DCFCE7]/30'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <UserCheck className="h-4 w-4 text-[#15803D]" />
                        <span className="font-mono text-sm font-bold text-[#14532D]">
                          {selectedFarmer.farmerId}
                        </span>
                        <span className="text-sm font-bold text-slate-900">
                          {selectedFarmer.fullName}
                        </span>
                        <StatusBadge status={selectedFarmer.status} />
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        Village: {selectedFarmer.village} · Mobile: {selectedFarmer.mobile} · Bank:{' '}
                        {selectedFarmer.bankDetailsStatus === 'PROVIDED'
                          ? `${selectedFarmer.bankName} (${selectedFarmer.bankAccountMasked})`
                          : 'Bank Details Pending'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`${basePath}/farmers/${selectedFarmer._id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Profile
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setSelectedFarmer(null)}
                        className="rounded-lg p-1 text-slate-500 hover:bg-white hover:text-slate-800 cursor-pointer"
                        title="Change selected farmer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  {selectedFarmer.status === 'INACTIVE' && (
                    <p className="mt-2.5 flex items-center gap-1.5 text-xs font-bold text-red-700">
                      <ShieldAlert className="h-4 w-4 shrink-0" />
                      Loaded weight entries cannot be created for inactive farmers. Please activate the farmer first or select an active farmer.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Step 2: Loaded Weight Details */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <h2 className="border-b border-slate-100 pb-3 text-base font-bold text-slate-900">
                Step 2 · Vehicle &amp; Loaded Trolley Weight
              </h2>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tractor / Vehicle Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={vehicleNumber}
                    onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                    placeholder="e.g. MP-49-AA-3401"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm uppercase focus:border-[#15803D] focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Auto-formatted uppercase. Duplicate active pending vehicles are blocked.
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Trolley Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={trolleyNumber}
                    onChange={(e) => setTrolleyNumber(e.target.value.toUpperCase())}
                    placeholder="e.g. TRL-14"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm uppercase focus:border-[#15803D] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Sugarcane Variety <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={caneVariety}
                    onChange={(e) => setCaneVariety(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#15803D] focus:outline-none"
                  >
                    {CANE_VARIETY_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Driver Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={driverName}
                    onChange={(e) => setDriverName(e.target.value)}
                    placeholder="Driver full name"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#15803D] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Loaded Gross Weight (kg) <span className="text-red-500">*</span>
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      ref={loadedWeightInputRef}
                      type="number"
                      step={1}
                      min={limits.minLoadedWeightKg}
                      max={limits.maxLoadedWeightKg}
                      value={loadedWeightKg}
                      onChange={(e) => setLoadedWeightKg(e.target.value)}
                      placeholder={`Enter whole kg (${formatNumber(limits.minLoadedWeightKg)} – ${formatNumber(limits.maxLoadedWeightKg)})`}
                      className="w-full max-w-sm rounded-xl border-2 border-slate-300 px-4 py-3 text-lg font-extrabold text-slate-900 focus:border-[#15803D] focus:outline-none"
                    />
                    {Number.isFinite(parsedLoadedKg) && parsedLoadedKg > 0 && (
                      <div className="rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-700">
                        Gross Load Preview:{' '}
                        <span className="text-sm font-extrabold text-[#15803D]">
                          {formatNumber(parsedLoadedKg / 100, 2)} Quintals
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Remarks / Gate Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={loadedRemarks}
                    onChange={(e) => setLoadedRemarks(e.target.value)}
                    placeholder="Optional gate slip or cane condition note..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#15803D] focus:outline-none"
                  />
                </div>
              </div>

              {/* Vehicle Conflict Warning */}
              {vehicleConflict?.hasActivePending && vehicleConflict.pendingEntry && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <div>
                      <p className="font-bold">
                        Vehicle {vehicleConflict.pendingEntry.vehicleNumber} already has an active pending weighment!
                      </p>
                      <p className="mt-0.5">
                        Receipt <span className="font-mono font-bold">{vehicleConflict.pendingEntry.receiptNumber}</span> ({vehicleConflict.pendingEntry.farmerName} ·{' '}
                        {formatNumber(vehicleConflict.pendingEntry.loadedWeightKg)} kg) must complete empty weighment first.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPending(vehicleConflict.pendingEntry);
                      setActiveTab('complete');
                      setCompletedEntry(null);
                      setEmptyWeightKg('');
                    }}
                    className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
                  >
                    Complete Empty Weight Instead
                  </button>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={resetLoadedForm}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Clear Form
                </button>
                <button
                  type="button"
                  disabled={!isLoadedValid || submittingLoaded}
                  onClick={openLoadedConfirm}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-6 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#14532D] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  <Scale className="h-4 w-4" />
                  Preview &amp; Save Loaded Weight
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Live Context Summary */}
          <div className="space-y-4 xl:col-span-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <h3 className="text-sm font-bold text-slate-900">Rate Snapshot Guarantee</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                When you save the loaded weighment, the active crushing season sugarcane rate{' '}
                <strong className="text-[#15803D]">
                  {statsData.activeRate ? formatINR(statsData.activeRate.ratePerQuintal) : '—'}/Qtl
                </strong>{' '}
                is permanently locked onto the receipt. Even if empty weighment finishes in a later shift after a rate change, this trolley calculates at its locked rate.
              </p>

              <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Current Shift</span>
                  <span className="font-bold text-slate-800">{statsData.currentShift.shiftName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Loaded Range</span>
                  <span className="font-semibold text-slate-800">
                    {formatNumber(limits.minLoadedWeightKg)} – {formatNumber(limits.maxLoadedWeightKg)} kg
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Weight Mode</span>
                  <span className="font-semibold text-slate-800">MANUAL (Integer kg)</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-amber-900">Pending Queue Snapshot</h3>
                <span className="rounded-full bg-amber-200 px-2.5 py-0.5 text-xs font-bold text-amber-950">
                  {statsData.stats?.totalPendingWeighments ?? 0}
                </span>
              </div>
              <p className="mt-1 text-xs text-amber-800">
                Quick-pick a pending vehicle to record empty tare weight immediately:
              </p>
              <div className="mt-3 space-y-2">
                {pendingSuggestions.slice(0, 4).map((item) => (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => {
                      setSelectedPending(item);
                      setCompletedEntry(null);
                      setEmptyWeightKg('');
                      setActiveTab('complete');
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-amber-200 bg-white px-3 py-2 text-left text-xs hover:border-[#15803D] cursor-pointer"
                  >
                    <div>
                      <p className="font-mono font-bold text-slate-900">{item.receiptNumber}</p>
                      <p className="text-slate-600">
                        {item.vehicleNumber} · {item.farmerName}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-900">{formatNumber(item.loadedWeightKg)} kg</p>
                      <p className="text-[11px] text-amber-700">{item.pendingDurationLabel}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: COMPLETE EMPTY WEIGHT ENTRY */}
      {activeTab === 'complete' && (
        <div
          className="grid grid-cols-1 gap-6 xl:grid-cols-12"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') {
              e.preventDefault();
            }
          }}
        >
          {/* Left: Pending Search + Queue Picker */}
          <div className="space-y-4 xl:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Find Pending Weighment</h2>
                <button
                  type="button"
                  onClick={() => void loadPendingSuggestions(pendingQuery)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${searchingPending ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>

              <div className="relative mt-3">
                <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={pendingQuery}
                  onChange={(e) => setPendingQuery(e.target.value)}
                  placeholder="Receipt No., Vehicle No., Farmer ID, or Farmer Name..."
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-sm focus:border-[#15803D] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="mt-3 max-h-[460px] space-y-2 overflow-y-auto pr-1">
                {pendingSuggestions.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                    No matching pending weighments found.
                  </p>
                ) : (
                  pendingSuggestions.map((item) => {
                    const isSelected = selectedPending?._id === item._id;
                    return (
                      <button
                        key={item._id}
                        type="button"
                        onClick={() => {
                          setSelectedPending(item);
                          setCompletedEntry(null);
                          setEmptyWeightKg('');
                          setCompletionRemarks('');
                          setAllowInactiveOverride(false);
                          setTimeout(() => emptyWeightInputRef.current?.focus(), 50);
                        }}
                        className={`w-full rounded-xl border p-3 text-left transition cursor-pointer ${
                          isSelected
                            ? 'border-[#15803D] bg-[#DCFCE7]/50 ring-1 ring-[#15803D]'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-extrabold text-[#14532D]">
                            {item.receiptNumber}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {item.isCarriedFromPreviousShift && (
                              <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800">
                                Carried ({formatShiftLabel(item.originalShiftCode)})
                              </span>
                            )}
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                item.pendingBucket === 'OVER_4H'
                                  ? 'bg-red-100 text-red-800'
                                  : item.pendingBucket === 'OVER_2H'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {item.pendingDurationLabel}
                            </span>
                          </div>
                        </div>
                        <p className="mt-1 text-sm font-bold text-slate-900">{item.farmerName}</p>
                        <p className="text-xs text-slate-600">
                          <span className="font-mono font-semibold">{item.vehicleNumber}</span> ·{' '}
                          {item.farmerIdCode} · Loaded:{' '}
                          <strong className="text-slate-900">
                            {formatNumber(item.loadedWeightKg)} kg
                          </strong>
                        </p>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Right: Selected Entry & Empty Weight Completion Panel */}
          <div className="space-y-4 xl:col-span-7">
            {completedEntry && (
              <div className="rounded-2xl border border-[#15803D]/30 bg-[#DCFCE7]/50 p-5 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-[#15803D]" />
                      <span className="text-xs font-bold uppercase tracking-wider text-[#14532D]">
                        Weighment Completed &amp; Receipt Generated
                      </span>
                      {completedEntry.isCrossShiftCompleted && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800">
                          <ArrowLeftRight className="h-3 w-3" />
                          Cross-Shift Completion
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 font-mono text-xl font-black text-slate-900">
                      {completedEntry.receiptNumber}
                    </h3>
                    <p className="mt-1 text-sm text-slate-700">
                      Net Cane:{' '}
                      <strong>
                        {formatNumber(completedEntry.netWeightKg)} kg (
                        {formatNumber(completedEntry.netWeightQuintals, 2)} Qtl)
                      </strong>{' '}
                      · Purchase Value:{' '}
                      <strong className="text-[#15803D]">
                        {formatINR(completedEntry.purchaseAmount || 0)}
                      </strong>
                    </p>
                    {unusualWarning && (
                      <p className="mt-1.5 text-xs font-semibold text-amber-800">{unusualWarning}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setReceiptModalEntryId(completedEntry._id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#14532D] cursor-pointer"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Print Completed Receipt
                    </button>
                    <Link
                      href={`${basePath}/receipts/${completedEntry._id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Receipt Details
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {!selectedPending ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                <Truck className="mb-3 h-10 w-10 text-slate-300" />
                <p className="text-sm font-bold text-slate-800">
                  Select a Pending Trolley Entry from the Left
                </p>
                <p className="mt-1 max-w-md text-xs text-slate-500">
                  Entries recorded in earlier shifts remain active in the queue so you can complete empty tare weight seamlessly across shifts.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-lg font-extrabold text-[#15803D]">
                        {selectedPending.receiptNumber}
                      </span>
                      <StatusBadge status={selectedPending.weighmentStatus} />
                      {(selectedPending.loadedWeightShiftSnapshot?.shiftCode ||
                        selectedPending.shiftCode) !== statsData.currentShift.shiftCode && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-800">
                          <ArrowLeftRight className="h-3 w-3" />
                          Cross-Shift Completion
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      {selectedPending.farmerName} ({selectedPending.farmerIdCode})
                    </p>
                    <p className="text-xs text-slate-500">
                      Vehicle: <strong className="font-mono">{selectedPending.vehicleNumber}</strong> · Variety:{' '}
                      {selectedPending.caneVariety}
                    </p>
                  </div>
                  <div className="text-right text-xs">
                    <p className="text-slate-500">Locked Rate</p>
                    <p className="text-base font-extrabold text-slate-900">
                      {formatINR(selectedPending.appliedRatePerQuintal || 0)}/Qtl
                    </p>
                  </div>
                </div>

                {/* Loaded Stage Snapshot */}
                <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-3">
                  <div>
                    <p className="text-slate-500">Loaded Gross Weight</p>
                    <p className="mt-0.5 text-lg font-extrabold text-slate-900">
                      {formatNumber(selectedPending.loadedWeightKg)} kg
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Loaded Shift &amp; Time</p>
                    <p className="mt-0.5 font-bold text-slate-800">
                      {selectedPending.loadedWeightShiftSnapshot?.shiftName ||
                        formatShiftLabel(selectedPending.shiftCode)}
                    </p>
                    <p className="text-slate-500">{formatISTDateTime(selectedPending.loadedAt)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Loaded Operator</p>
                    <p className="mt-0.5 font-bold text-slate-800">
                      {selectedPending.loadedWeightEnteredBySnapshot?.fullName ||
                        selectedPending.recordedBy?.fullName ||
                        '—'}
                    </p>
                    <p className="text-slate-500">
                      {selectedPending.loadedWeightEnteredBySnapshot?.employeeId ||
                        selectedPending.recordedBy?.employeeId ||
                        ''}
                    </p>
                  </div>
                </div>

                {/* Inactive Farmer Edge-Case Banner */}
                {isPendingFarmerInactive && (
                  <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-xs text-red-800">
                    <div className="flex items-start gap-2.5">
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                      <div>
                        <p className="font-bold">Farmer Account Marked Inactive Since Loaded Entry</p>
                        <p className="mt-0.5">
                          {portalMode === 'ADMIN'
                            ? 'Employees cannot complete this entry. As Master Admin, you may enable explicit override below.'
                            : 'This farmer was deactivated after loaded weighment. Master Admin review is required to complete this entry.'}
                        </p>
                        {portalMode === 'ADMIN' && (
                          <label className="mt-2.5 inline-flex items-center gap-2 font-bold text-red-900 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={allowInactiveOverride}
                              onChange={(e) => setAllowInactiveOverride(e.target.checked)}
                              className="h-4 w-4 accent-red-700"
                            />
                            Master Admin Override: Allow completing weighment for inactive farmer
                          </label>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Empty Weight Input */}
                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Empty Trolley Weight (Tare kg) <span className="text-red-500">*</span>
                    </label>
                    <input
                      ref={emptyWeightInputRef}
                      type="number"
                      step={1}
                      min={limits.minEmptyWeightKg}
                      max={Math.min(limits.maxEmptyWeightKg, selectedPending.loadedWeightKg - 1)}
                      value={emptyWeightKg}
                      onChange={(e) => setEmptyWeightKg(e.target.value)}
                      disabled={selectedPending.weighmentStatus !== 'PENDING_WEIGHMENT'}
                      placeholder={`Enter whole kg (< ${formatNumber(selectedPending.loadedWeightKg)})`}
                      className="w-full max-w-sm rounded-xl border-2 border-slate-300 px-4 py-3 text-lg font-extrabold text-slate-900 focus:border-[#15803D] focus:outline-none"
                    />
                    {emptyWeightKg &&
                      Number.isFinite(parsedEmptyKg) &&
                      parsedEmptyKg >= selectedPending.loadedWeightKg && (
                        <p className="mt-1 text-xs font-bold text-red-600">
                          Empty weight must be strictly less than loaded weight ({formatNumber(selectedPending.loadedWeightKg)} kg).
                        </p>
                      )}
                  </div>

                  {/* Live Calculation Panel */}
                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#15803D]/25 bg-[#DCFCE7]/40 p-4 sm:grid-cols-4">
                    <div>
                      <p className="text-[11px] font-medium text-slate-600">Net Cane (kg)</p>
                      <p className="mt-0.5 text-lg font-black text-slate-900">
                        {completionPreview.isValidNet
                          ? `${formatNumber(completionPreview.netWeightKg)} kg`
                          : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-slate-600">Net Cane (Quintals)</p>
                      <p className="mt-0.5 text-lg font-black text-slate-900">
                        {completionPreview.isValidNet
                          ? `${formatNumber(completionPreview.netWeightQuintals, 2)} Qtl`
                          : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-slate-600">Applied Rate</p>
                      <p className="mt-0.5 text-base font-bold text-slate-800">
                        {formatINR(selectedPending.appliedRatePerQuintal || 0)}/Qtl
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-[#14532D]">Purchase Amount</p>
                      <p className="mt-0.5 text-xl font-black text-[#15803D]">
                        {completionPreview.isValidNet
                          ? formatINR(completionPreview.purchaseAmount)
                          : '—'}
                      </p>
                    </div>
                  </div>

                  {isUnusualNetPreview && (
                    <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                      Unusual net weight ({formatNumber(completionPreview.netWeightKg)} kg) outside standard range ({formatNumber(limits.unusualNetLowKg)} – {formatNumber(limits.unusualNetHighKg)} kg). Double-check before confirming.
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Completion Remarks (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={completionRemarks}
                      onChange={(e) => setCompletionRemarks(e.target.value)}
                      placeholder="Optional note on tare weight or cross-shift handover..."
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#15803D] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPending(null);
                        setEmptyWeightKg('');
                        setCompletionRemarks('');
                      }}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Clear Selection
                    </button>

                    <button
                      type="button"
                      disabled={
                        !isEmptyRangeValid ||
                        submittingComplete ||
                        selectedPending.weighmentStatus !== 'PENDING_WEIGHMENT' ||
                        (isPendingFarmerInactive && (portalMode !== 'ADMIN' || !allowInactiveOverride))
                      }
                      onClick={openCompleteConfirm}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-6 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#14532D] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Preview &amp; Complete Weighment
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Modal: Loaded Weight */}
      {confirmLoadedOpen && selectedFarmer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">
              Confirm Loaded Weight Entry
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Review all details below. A temporary receipt number will be generated and the active rate locked.
            </p>
            <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Farmer</span>
                <span className="font-bold text-slate-900">
                  {selectedFarmer.fullName} ({selectedFarmer.farmerId})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Vehicle / Variety</span>
                <span className="font-mono font-bold text-slate-900">
                  {normalizeVehicleDisplay(vehicleNumber)} · {caneVariety}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Loaded Gross Weight</span>
                <span className="text-sm font-black text-[#15803D]">
                  {formatNumber(parsedLoadedKg)} kg ({formatNumber(parsedLoadedKg / 100, 2)} Qtl)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Locked Cane Rate</span>
                <span className="font-bold text-slate-900">
                  {statsData.activeRate ? formatINR(statsData.activeRate.ratePerQuintal) : '—'}/Qtl
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Shift &amp; Operator</span>
                <span className="font-semibold text-slate-800">
                  {statsData.currentShift.shiftName} · {user?.fullName}
                </span>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={submittingLoaded}
                onClick={() => setConfirmLoadedOpen(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submittingLoaded}
                onClick={() => void submitLoadedEntry()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-5 py-2 text-xs font-bold text-white hover:bg-[#14532D] disabled:opacity-60 cursor-pointer"
              >
                {submittingLoaded && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Confirm &amp; Save Loaded Weight
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Complete Empty Weight */}
      {confirmCompleteOpen && selectedPending && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">
              Confirm Weighment Completion
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Empty tare weight finalizes net cane procurement calculation. Saved records cannot be edited directly by employees.
            </p>
            <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Receipt &amp; Farmer</span>
                <span className="font-bold text-slate-900">
                  {selectedPending.receiptNumber} · {selectedPending.farmerName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Loaded Weight</span>
                <span className="font-semibold text-slate-900">
                  {formatNumber(selectedPending.loadedWeightKg)} kg (
                  {formatShiftLabel(
                    selectedPending.loadedWeightShiftSnapshot?.shiftCode ||
                      selectedPending.shiftCode
                  )}
                  )
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Empty Tare Weight</span>
                <span className="font-semibold text-slate-900">
                  {formatNumber(parsedEmptyKg)} kg ({statsData.currentShift.shiftName})
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2">
                <span className="text-slate-600 font-semibold">Net Sugarcane Weight</span>
                <span className="font-extrabold text-slate-900">
                  {formatNumber(completionPreview.netWeightKg)} kg (
                  {formatNumber(completionPreview.netWeightQuintals, 2)} Qtl)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 font-semibold">Total Purchase Amount</span>
                <span className="text-base font-black text-[#15803D]">
                  {formatINR(completionPreview.purchaseAmount)}
                </span>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={submittingComplete}
                onClick={() => setConfirmCompleteOpen(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submittingComplete}
                onClick={() => void submitCompleteWeighment()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-5 py-2 text-xs font-bold text-white hover:bg-[#14532D] disabled:opacity-60 cursor-pointer"
              >
                {submittingComplete && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Confirm &amp; Finalize Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      <LoadedSlipModal entryId={slipModalEntryId} onClose={() => setSlipModalEntryId(null)} />
      <CompletedReceiptModal
        entryId={receiptModalEntryId}
        portalMode={portalMode}
        onClose={() => setReceiptModalEntryId(null)}
      />
    </div>
  );
}
