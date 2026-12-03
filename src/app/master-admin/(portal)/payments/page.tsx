'use client';

import { CreditCard } from 'lucide-react';
import { ModulePlaceholder } from '@/components/ui/ModulePlaceholder';

export default function AdminPaymentsPage() {
  return (
    <ModulePlaceholder
      title="Farmer Payment Disbursements"
      subtitle="Master Admin exclusive module for recording farmer payouts, partial settlements, and transaction references."
      icon={CreditCard}
      backHref="/master-admin/dashboard"
      plannedCapabilities={[
        'Record full or partial farmer payments via Bank Transfer, NEFT, RTGS, Cheque, or Cash.',
        'Capture bank transaction references and disbursement dates (IST).',
        'Automatically update farmer pending balances and receipt payment status.',
        'Enforce financial reconciliation before cancelling or editing already-paid receipts.',
      ]}
    />
  );
}
