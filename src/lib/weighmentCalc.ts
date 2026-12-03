export const normalizeVehicleDisplay = (raw: string): string => {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
};

export interface WeighmentCalcResult {
  loadedWeightKg: number;
  emptyWeightKg: number | null;
  netWeightKg: number;
  netWeightQuintals: number;
  purchaseAmount: number;
  isValidNet: boolean;
}

/**
 * Mirrors backend integer-kg & integer-paise calculation for live UI previews.
 */
export const calculateWeighmentPreview = ({
  loadedWeightKg,
  emptyWeightKg,
  appliedRatePerQuintal,
}: {
  loadedWeightKg: number | string;
  emptyWeightKg: number | string | null | undefined;
  appliedRatePerQuintal: number;
}): WeighmentCalcResult => {
  const loadedKg = Math.round(Number(loadedWeightKg || 0));
  const hasEmpty =
    emptyWeightKg !== null &&
    emptyWeightKg !== undefined &&
    String(emptyWeightKg).trim() !== '';
  const emptyKg = hasEmpty ? Math.round(Number(emptyWeightKg)) : null;
  const rate = Number(appliedRatePerQuintal || 0);

  if (
    emptyKg === null ||
    !Number.isFinite(loadedKg) ||
    !Number.isFinite(emptyKg) ||
    loadedKg <= 0 ||
    emptyKg <= 0 ||
    emptyKg >= loadedKg
  ) {
    return {
      loadedWeightKg: Number.isFinite(loadedKg) ? loadedKg : 0,
      emptyWeightKg: emptyKg !== null && Number.isFinite(emptyKg) ? emptyKg : null,
      netWeightKg: 0,
      netWeightQuintals: 0,
      purchaseAmount: 0,
      isValidNet: false,
    };
  }

  const netWeightKg = loadedKg - emptyKg;
  const netWeightQuintals = Number((netWeightKg / 100).toFixed(2));
  const ratePaise = Math.round(rate * 100);
  const purchasePaise = Math.round((netWeightKg * ratePaise) / 100);
  const purchaseAmount = Number((purchasePaise / 100).toFixed(2));

  return {
    loadedWeightKg: loadedKg,
    emptyWeightKg: emptyKg,
    netWeightKg,
    netWeightQuintals,
    purchaseAmount,
    isValidNet: true,
  };
};

export const formatMinutesDuration = (minutes: number): string => {
  const mins = Math.max(0, Math.round(minutes || 0));
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
};

export const CANE_VARIETY_OPTIONS = [
  'CO-0238',
  'CO-86032',
  'CO-M-0265',
  'CO-0118',
  'COJ-64',
  'COS-767',
];
