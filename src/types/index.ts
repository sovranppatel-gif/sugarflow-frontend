export type UserRole = 'MASTER_ADMIN' | 'EMPLOYEE';
export type AccountStatus = 'ACTIVE' | 'INACTIVE';
export type ShiftCode = 'SHIFT_A' | 'SHIFT_B' | 'SHIFT_C';

export interface ShiftInfo {
  _id?: string;
  shiftId?: string | null;
  shiftCode: ShiftCode;
  shiftName: string;
  startTime: string;
  endTime: string;
  durationHours?: number;
  isOvernight: boolean;
  timezone: string;
  timingLabel: string;
  description?: string;
  istDate?: string;
  istTime?: string;
  operationalDateIST?: string;
  remainingMinutes?: number;
  remainingLabel?: string;
  upcomingShift?: {
    shiftCode: ShiftCode;
    shiftName: string;
    timingLabel: string;
  } | null;
}

export interface AuthUser {
  _id: string;
  userId: string;
  employeeId?: string;
  fullName: string;
  fathersName?: string;
  username: string;
  email?: string;
  mobile?: string;
  alternateMobile?: string;
  address?: string;
  villageCity?: string;
  district?: string;
  state?: string;
  photoUrl?: string;
  role: UserRole;
  designation: string;
  joiningDate?: string;
  assignedShift?: ShiftCode | null;
  assignedShiftDetails?: ShiftInfo | null;
  status: AccountStatus;
  statusReason?: string;
  remarks?: string;
  mustChangePassword: boolean;
  lastLogin?: string | null;
  passwordResetAt?: string | null;
}

export interface TrolleyEntryItem {
  _id: string;
  receiptNumber: string;
  farmer?: string | FarmerRecord;
  farmerIdCode: string;
  farmerName: string;
  vehicleNumber: string;
  vehicleNumberNormalized?: string;
  trolleyNumber?: string;
  driverName?: string;
  caneVariety: string;
  loadedWeightKg: number;
  emptyWeightKg: number | null;
  netWeightKg: number;
  netWeightQuintals: number;
  appliedRatePerQuintal?: number;
  rateEffectiveDate?: string | null;
  purchaseAmount?: number;
  weighmentStatus: 'PENDING_WEIGHMENT' | 'COMPLETED' | 'CANCELLED';
  shiftCode: ShiftCode;
  loadedAt: string;
  emptyAt?: string | null;
  completedAt?: string | null;
  paymentStatus?: 'UNPAID' | 'PARTIAL' | 'PAID';
  remarks?: string;
  completionRemarks?: string;
  weightEntryMode?: string;
  inactiveFarmerOverride?: boolean;
  recordVersion?: number;
  season?: {
    _id?: string;
    seasonCode: string;
    seasonName: string;
    status?: string;
  } | null;
  rateConfig?: {
    _id?: string;
    rateCode: string;
    ratePerQuintal: number;
    effectiveFrom?: string;
  } | null;
  recordedBy?: {
    _id?: string;
    fullName: string;
    employeeId?: string;
    username: string;
    role?: string;
  };
  completedBy?: {
    _id?: string;
    fullName: string;
    employeeId?: string;
    username?: string;
    role?: string;
  } | null;
  loadedWeightEnteredBySnapshot?: {
    userId?: string;
    employeeId?: string;
    fullName: string;
    username?: string;
    role?: string;
  } | null;
  emptyWeightEnteredBySnapshot?: {
    userId?: string;
    employeeId?: string;
    fullName: string;
    username?: string;
    role?: string;
  } | null;
  loadedWeightShiftSnapshot?: {
    shiftCode: ShiftCode;
    shiftName: string;
    startTime: string;
    endTime: string;
  } | null;
  emptyWeightShiftSnapshot?: {
    shiftCode: ShiftCode;
    shiftName: string;
    startTime: string;
    endTime: string;
  } | null;
  initiatedByThisEmployee?: boolean;
  completedByThisEmployee?: boolean;
  originalShiftCode?: ShiftCode;
  isCarriedFromPreviousShift?: boolean;
  isCrossShiftCompleted?: boolean;
  pendingMinutes?: number;
  pendingDurationLabel?: string;
  pendingBucket?: 'UNDER_2H' | 'OVER_2H' | 'OVER_4H';
}

export interface FarmerPaymentItem {
  _id: string;
  paymentNumber: string;
  farmerIdCode: string;
  farmerName: string;
  amount: number;
  paymentMode: string;
  transactionReference: string;
  paymentDate: string;
  status: string;
  farmer?: {
    farmerId: string;
    fullName: string;
    village?: string;
    bankName?: string;
    bankAccountMasked?: string;
  } | null;
}

export interface ApprovalRequestItem {
  _id: string;
  requestNumber: string;
  requestType: 'EDIT_RECEIPT' | 'DELETE_RECEIPT';
  receiptNumber: string;
  requestedByShift: ShiftCode;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewNotes?: string;
  reviewedAt?: string | null;
  createdAt: string;
  requestedBy?: {
    fullName: string;
    employeeId?: string;
    username: string;
  };
  reviewedBy?: {
    fullName: string;
    username: string;
  } | null;
}

export interface ActivityLogItem {
  _id: string;
  actorUsername: string;
  actorRole: string;
  action: string;
  module: string;
  description: string;
  ipAddress?: string;
  createdAt: string;
  isSynthetic: boolean;
}

export interface AdminDashboardData {
  summary: {
    totalRegisteredFarmers: number;
    farmersRegisteredToday?: number;
    totalTrolleys?: number;
    todayTrolleyEntries: number;
    todayLoadedEntries?: number;
    todayCompletedWeighments?: number;
    pendingWeighment: number;
    totalPendingWeighments?: number;
    todaySugarcanePurchaseQuintals: number;
    todayNetSugarcaneQuintals?: number;
    todayPurchaseAmount?: number;
    totalSeasonSugarcanePurchaseQuintals: number;
    totalPurchaseAmount: number;
    totalPaymentDone: number;
    totalPendingPayment: number;
    activeEmployees: number;
    pendingApprovalRequests: number;
  };
  activeSeason: {
    seasonCode: string;
    seasonName: string;
    status: string;
    targetQuintals: number;
  } | null;
  activeRate: {
    rateCode: string;
    ratePerQuintal: number;
    effectiveFrom: string;
  } | null;
  currentShift: ShiftInfo;
  dailyProcurementChart: Array<{
    isoDate: string;
    label: string;
    quintals: number;
    entries: number;
    amount: number;
  }>;
  paymentOverviewChart: Array<{
    name: string;
    amount: number;
    fill: string;
  }>;
  paymentModeBreakdown: Array<{
    mode: string;
    totalAmount: number;
    count: number;
  }>;
  shiftWiseSummary: Array<{
    shiftCode: ShiftCode;
    shiftName: string;
    timingLabel: string;
    isOvernight: boolean;
    totalEntries: number;
    completedEntries: number;
    pendingEntries: number;
    totalQuintals: number;
  }>;
  recentTrolleyEntries: TrolleyEntryItem[];
  recentCompletedReceipts?: TrolleyEntryItem[];
  recentFarmerPayments: FarmerPaymentItem[];
  pendingApprovalsList: ApprovalRequestItem[];
  recentActivityLogs: ActivityLogItem[];
}

export interface EmployeeDashboardData {
  employee: {
    userId: string;
    employeeId: string;
    fullName: string;
    designation: string;
    assignedShift: ShiftCode | null;
    assignedShiftDetails: ShiftInfo | null;
  };
  currentShift: ShiftInfo;
  activeSeason: {
    seasonCode: string;
    seasonName: string;
    status: string;
  } | null;
  activeRate: {
    rateCode: string;
    ratePerQuintal: number;
  } | null;
  summary: {
    todayEntries: number;
    myLoadedEntries?: number;
    completedWeighments: number;
    myCompletedWeighments?: number;
    myCompletedByMeCount?: number;
    pendingWeighments: number;
    currentShiftEntries?: number;
    totalSugarcaneRecordedQuintals: number;
    myRecordedNetSugarcaneQuintals?: number;
    pendingEditRequests: number;
    pendingDeleteRequests: number;
    myPendingApprovalRequests?: number;
    previousShiftPendingCount?: number;
    farmersRegisteredByCurrentEmployee?: number;
  };
  myRecentEntries: TrolleyEntryItem[];
  recentReceipts?: TrolleyEntryItem[];
  pendingWeighmentQueue: TrolleyEntryItem[];
  previousShiftPendingEntries?: TrolleyEntryItem[];
  myRecentRequests: ApprovalRequestItem[];
  recentlyRegisteredFarmers?: FarmerRecord[];
  recentFarmerActivity?: ActivityLogItem[];
}

// Phase 02 Types
export interface EmployeeListItem extends AuthUser {
  shiftTiming: string;
  todayEntryCount: number;
}

export interface EmployeeStatsData {
  totalEmployees: number;
  activeEmployees: number;
  inactiveEmployees: number;
  shiftACount: number;
  shiftBCount: number;
  shiftCCount: number;
  currentShiftCount: number;
  currentShift: ShiftInfo;
}

export interface ShiftAssignmentHistoryItem {
  _id: string;
  employeeCode: string;
  previousShiftCode: ShiftCode | null;
  newShiftCode: ShiftCode;
  previousShiftTiming?: string;
  newShiftTiming?: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  status: 'ACTIVE' | 'SCHEDULED' | 'SUPERSEDED' | 'CANCELLED';
  reason: string;
  assignedBy?: {
    fullName: string;
    username: string;
  };
  createdAt: string;
}

export interface EmployeeDetailData {
  employee: AuthUser & {
    scheduledAssignment?: ShiftAssignmentHistoryItem | null;
  };
  summary: {
    totalTrolleyEntries: number;
    entriesInitiated: number;
    weighmentsCompleted: number;
    todayEntries: number;
    completedWeighments: number;
    pendingWeighments: number;
    totalSugarcaneRecordedQuintals: number;
    editRequests: number;
    deleteRequests: number;
    approvedRequests: number;
    rejectedRequests: number;
  };
}

export interface ShiftOverviewCard extends ShiftInfo {
  _id: string;
  assignedEmployeeCount: number;
  activeEmployeeCount: number;
  employees: AuthUser[];
  todayEntries: number;
  completedWeighments: number;
  pendingWeighments: number;
  isCurrent: boolean;
}

export interface ShiftOverviewData {
  currentShift: ShiftInfo;
  summary: {
    currentShiftName: string;
    startTime: string;
    endTime: string;
    timingLabel: string;
    remainingLabel: string;
    assignedEmployeesInCurrentShift: number;
    activeAccountsInCurrentShift: number;
    todayTrolleyEntries: number;
    completedWeighmentsToday: number;
    pendingWeighmentsTotal: number;
  };
  shifts: ShiftOverviewCard[];
  configurationHistory: Array<{
    _id: string;
    version: number;
    reason: string;
    effectiveAt: string;
    changedBy?: { fullName: string; username: string };
    schedules: Array<{
      shiftCode: ShiftCode;
      shiftName: string;
      startTime: string;
      endTime: string;
      isOvernight: boolean;
    }>;
  }>;
}

export interface EmployeeShiftSummaryData {
  employee: {
    employeeId: string;
    fullName: string;
    designation: string;
    assignedShift: ShiftCode | null;
    assignedShiftDetails: ShiftInfo | null;
  };
  operationalDateIST: string;
  currentShift: ShiftInfo;
  preset: string;
  metrics: {
    entriesInitiated: number;
    weighmentsCompleted: number;
    pendingEntries: number;
    previousShiftPendingCount: number;
    totalNetWeightCompletedQuintals: number;
    myApprovalRequestsCount: number;
  };
  entries: TrolleyEntryItem[];
  previousShiftPendingEntries: TrolleyEntryItem[];
}

// Phase 03 Farmer Management Types
export interface FarmerFinancials {
  totalTrolleys: number;
  completedTrolleys: number;
  pendingWeighments: number;
  totalSugarcaneKg: number;
  totalSugarcaneQuintals: number;
  totalPurchaseAmount: number;
  totalPaidAmount: number;
  netBalance: number;
  outstandingAmount: number;
  advanceBalance: number;
  paymentStatus: 'PAID' | 'PARTIAL' | 'UNPAID' | 'ADVANCE' | 'NO_PURCHASE';
  lastVisit: string | null;
  paymentCount?: number;
  lastPaymentDate?: string | null;
}

export interface FarmerRecord {
  _id: string;
  farmerId: string;
  fullName: string;
  fathersName?: string;
  mobile: string;
  alternateMobile?: string;
  photoUrl?: string;
  registrationDate: string;
  remarks?: string;
  village: string;
  postOffice?: string;
  gramPanchayat?: string;
  tehsil?: string;
  district?: string;
  state?: string;
  pinCode?: string;
  address?: string;
  bankAccountHolderName?: string;
  bankName?: string;
  bankBranchName?: string;
  bankAccountMasked: string;
  ifscCode?: string;
  bankAccountType?: string;
  bankDetailsStatus: 'PROVIDED' | 'PENDING';
  bankUpdatedAt?: string | null;
  totalLandArea?: number | null;
  sugarcaneCultivationArea?: number | null;
  landUnit?: 'ACRE' | 'HECTARE';
  sugarcaneVariety?: string;
  estimatedSupplyQuintals?: number | null;
  preferredTractorNumber?: string;
  status: AccountStatus;
  statusReason?: string;
  version: number;
  registeredByUserId?: string;
  registeredByName?: string;
  registeredByRole?: string;
  registrationShiftCode?: ShiftCode | null;
  registrationShiftSnapshot?: {
    shiftCode: ShiftCode;
    shiftName: string;
    startTime: string;
    endTime: string;
  } | null;
  financials?: FarmerFinancials;
  matchedReceiptNumber?: string | null;
}

export interface FarmerStatsData {
  totalFarmers: number;
  activeFarmers: number;
  inactiveFarmers: number;
  registeredToday: number;
  farmersWithPendingPayments: number;
  totalSugarcaneQuintals: number;
  totalPurchaseAmount: number;
  totalPaidAmount: number;
  totalOutstandingAmount: number;
  seasons: Array<{
    _id: string;
    seasonCode: string;
    seasonName: string;
    status: string;
  }>;
  filtersMeta: {
    villages: string[];
    districts: string[];
  };
}

export interface FarmerDuplicateMatch extends FarmerRecord {
  mobileMasked: string;
  totalTrolleys: number;
  confidence: 'HIGH' | 'MEDIUM';
  matchReasons: string[];
}

export interface FarmerProfileResponse {
  farmer: FarmerRecord;
  summary: FarmerFinancials;
  seasons: Array<{
    _id: string;
    seasonCode: string;
    seasonName: string;
    status: string;
  }>;
  recentTrolleys: TrolleyEntryItem[];
  recentPayments: FarmerPaymentItem[];
}

export interface FarmerLedgerEntry {
  id: string;
  date: string;
  transactionType: 'PURCHASE' | 'PAYMENT';
  referenceNumber: string;
  description: string;
  purchaseAmount: number;
  paymentAmount: number;
  runningBalance: number;
}

export interface FarmerLedgerResponse {
  farmer: FarmerRecord;
  openingBalance: number;
  closingBalance: number;
  totalPurchaseInRange: number;
  totalPaymentInRange: number;
  entries: FarmerLedgerEntry[];
}

export interface FarmerCardData {
  factoryName: string;
  farmerId: string;
  fullName: string;
  fathersName?: string;
  village: string;
  district?: string;
  state?: string;
  mobileMasked: string;
  registrationDate: string;
  status: AccountStatus;
  qrPayload: string;
}

export interface FarmerStatementData {
  factoryName: string;
  statementDate: string;
  seasonLabel: string;
  farmer: FarmerRecord;
  summary: FarmerFinancials;
  procurements: TrolleyEntryItem[];
  payments: FarmerPaymentItem[];
  ledger: FarmerLedgerResponse;
}

export interface FarmerUpdateRequestItem {
  _id: string;
  requestNumber: string;
  requestType: 'FARMER_PROFILE_UPDATE';
  farmerIdCode: string;
  farmerRecordVersion: number;
  originalValues: Record<string, unknown>;
  proposedChanges: Record<string, unknown>;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewNotes?: string;
  reviewedAt?: string | null;
  createdAt: string;
  targetFarmer?: {
    _id: string;
    farmerId: string;
    fullName: string;
    village: string;
    version: number;
  };
  requestedBy?: {
    fullName: string;
    employeeId?: string;
    username: string;
  };
  reviewedBy?: {
    fullName: string;
    username: string;
  } | null;
}

// Phase 04 Weighment & Sugarcane Rate Types
export interface RateConfigItem {
  _id: string;
  rateCode: string;
  season?: {
    _id: string;
    seasonCode: string;
    seasonName: string;
    status: string;
  } | string;
  ratePerQuintal: number;
  currency: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  isActive: boolean;
  remarks?: string;
  createdBy?: {
    _id?: string;
    fullName: string;
    username: string;
  } | null;
  isSynthetic?: boolean;
  createdAt?: string;
}

export interface WeighmentStatsData {
  currentShift: ShiftInfo;
  activeSeason: {
    _id: string;
    seasonCode: string;
    seasonName: string;
    status: string;
  } | null;
  activeRate: RateConfigItem | null;
  weightLimits: {
    minLoadedWeightKg: number;
    maxLoadedWeightKg: number;
    minEmptyWeightKg: number;
    maxEmptyWeightKg: number;
    unusualNetLowKg: number;
    unusualNetHighKg: number;
  };
  stats: {
    todayLoadedEntries: number;
    todayCompletedWeighments: number;
    totalPendingWeighments: number;
    currentShiftPending: number;
    previousShiftPending: number;
    pendingOver2Hours: number;
    pendingOver4Hours: number;
    todayNetSugarcaneKg: number;
    todayNetSugarcaneQuintals: number;
    todayPurchaseAmount: number;
    currentShiftEntries: number;
  };
}

export interface LoadedSlipData {
  factoryName: string;
  factoryTagline: string;
  slipType: 'TEMPORARY_LOADED_WEIGHT_SLIP';
  disclaimer: string;
  entry: {
    _id: string;
    receiptNumber: string;
    farmerIdCode: string;
    farmerName: string;
    village?: string;
    mobileMasked?: string;
    seasonCode?: string;
    vehicleNumber: string;
    trolleyNumber?: string;
    driverName?: string;
    caneVariety: string;
    loadedWeightKg: number;
    loadedAt: string;
    loadedShiftCode: ShiftCode;
    loadedShiftLabel: string;
    loadedOperatorName: string;
    loadedOperatorCode?: string;
    appliedRatePerQuintal: number;
    weighmentStatus: string;
    remarks?: string;
  };
}

export interface CompletedReceiptData {
  factoryName: string;
  factoryTagline: string;
  factoryAddress: string;
  disclaimer: string;
  entry: {
    _id: string;
    receiptNumber: string;
    farmerIdCode: string;
    farmerName: string;
    fathersName?: string;
    village?: string;
    district?: string;
    mobileMasked?: string;
    seasonCode?: string;
    seasonName?: string;
    vehicleNumber: string;
    trolleyNumber?: string;
    driverName?: string;
    caneVariety: string;
    loadedWeightKg: number;
    emptyWeightKg: number;
    netWeightKg: number;
    netWeightQuintals: number;
    appliedRatePerQuintal: number;
    rateCode?: string;
    rateEffectiveDate?: string | null;
    purchaseAmount: number;
    loadedAt: string;
    emptyAt?: string | null;
    completedAt?: string | null;
    loadedShiftCode: ShiftCode;
    loadedShiftLabel: string;
    loadedOperatorName: string;
    loadedOperatorCode?: string;
    emptyShiftCode: ShiftCode;
    emptyShiftLabel: string;
    emptyOperatorName: string;
    emptyOperatorCode?: string;
    isCrossShiftCompleted: boolean;
    weighmentStatus: string;
    paymentStatus: string;
    remarks?: string;
    completionRemarks?: string;
  };
}

export interface WeighmentDetailResponse {
  entry: TrolleyEntryItem;
  farmerSummary?: FarmerFinancials | null;
  activityLogs: ActivityLogItem[];
}

