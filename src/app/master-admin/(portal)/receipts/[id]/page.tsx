import React from 'react';
import { ReceiptDetailsView } from '@/components/weighments/ReceiptDetailsView';

export default async function MasterAdminReceiptDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ReceiptDetailsView entryId={id} portalMode="ADMIN" />;
}
