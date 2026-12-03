'use client';

import { CalendarRange } from 'lucide-react';
import { ModulePlaceholder } from '@/components/ui/ModulePlaceholder';

export default function AdminSeasonsPage() {
  return (
    <ModulePlaceholder
      title="Crushing Season Management"
      subtitle="Manage crushing season lifecycles, procurement targets, and season-end financial closeouts."
      icon={CalendarRange}
      backHref="/master-admin/dashboard"
      plannedCapabilities={[
        'Create and activate new crushing seasons (e.g., SS-2026-27).',
        'Track seasonal crushing targets against live cumulative quintals procured.',
        'Archive and close completed seasons with read-only historical reporting.',
      ]}
    />
  );
}
