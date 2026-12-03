'use client';

import { BookOpen } from 'lucide-react';
import { ModulePlaceholder } from '@/components/ui/ModulePlaceholder';

export default function AdminFarmerLedgerPage() {
  return (
    <ModulePlaceholder
      title="Farmer Ledger"
      subtitle="Consolidated farmer-wise statement of sugarcane supplied, total purchase value, payments done, and net balance."
      icon={BookOpen}
      backHref="/master-admin/dashboard"
      plannedCapabilities={[
        'View chronological credit (cane receipts) and debit (payments) entries per farmer.',
        'Track Total Purchase Amount, Total Payment Done, and Total Pending Payment.',
        'Export farmer ledger statements for seasonal reconciliation.',
      ]}
    />
  );
}
