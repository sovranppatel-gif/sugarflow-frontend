'use client';

import { useParams } from 'next/navigation';
import { FarmerProfileView } from '@/components/farmers/FarmerProfileView';

export default function AdminFarmerProfilePage() {
  const params = useParams<{ id: string }>();
  return <FarmerProfileView farmerIdParam={params?.id || ''} portalMode="ADMIN" />;
}
