'use client';

import { useParams } from 'next/navigation';
import { FarmerProfileView } from '@/components/farmers/FarmerProfileView';

export default function EmployeeFarmerProfilePage() {
  const params = useParams<{ id: string }>();
  return <FarmerProfileView farmerIdParam={params?.id || ''} portalMode="EMPLOYEE" />;
}
