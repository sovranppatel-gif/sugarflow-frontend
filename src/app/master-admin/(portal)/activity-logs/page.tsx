'use client';

import { Activity } from 'lucide-react';
import { ModulePlaceholder } from '@/components/ui/ModulePlaceholder';

export default function AdminActivityLogsPage() {
  return (
    <ModulePlaceholder
      title="System Activity & Audit Logs"
      subtitle="Immutable audit trail of authentication events, weighment entries, approvals, and payment actions."
      icon={Activity}
      backHref="/master-admin/dashboard"
      plannedCapabilities={[
        'Filter audit logs by module (AUTH, WEIGHMENT, PAYMENTS, APPROVALS), actor, and IST date.',
        'Inspect failed login attempts, inactive account blocks, and role mismatch alerts.',
        'Track every Master Admin receipt override and approval decision.',
      ]}
    />
  );
}
