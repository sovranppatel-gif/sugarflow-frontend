import React from 'react';
import { ReceiptDetailsView } from '@/components/weighments/ReceiptDetailsView';

export default async function EmployeeReceiptDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ReceiptDetailsView entryId={id} portalMode="EMPLOYEE" />;
}
