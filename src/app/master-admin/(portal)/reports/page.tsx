'use client';

import { BarChart3 } from 'lucide-react';
import { ModulePlaceholder } from '@/components/ui/ModulePlaceholder';

export default function AdminReportsPage() {
  return (
    <ModulePlaceholder
      title="Procurement & Financial Reports"
      subtitle="Comprehensive mill analytics covering daily cane arrival, shift throughput, and farmer payment reconciliation."
      icon={BarChart3}
      backHref="/master-admin/dashboard"
      plannedCapabilities={[
        'Generate daily, shift-wise, village-wise, and season-wise sugarcane procurement reports.',
        'Export farmer payment summaries and outstanding payable registers.',
        'Audit cancelled receipts and financial reconciliation records.',
      ]}
    />
  );
}
