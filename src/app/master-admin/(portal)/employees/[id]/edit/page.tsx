'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, KeyRound, Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient, extractApiError } from '@/lib/api';
import { AuthUser } from '@/types';
import { DashboardSkeleton, ErrorState } from '@/components/ui/States';
import { ResetPasswordModal } from '@/components/employees/EmployeeModals';

const DESIGNATION_OPTIONS = [
  'Entry Operator',
  'Weighment Operator',
  'Data Entry Operator',
  'Supervisor',
  'Accountant',
  'Other',
];

const editEmployeeSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required'),
  fathersName: z.string().trim().optional(),
  mobile: z.string().trim().min(7, 'Mobile number is required'),
  alternateMobile: z.string().trim().optional(),
  email: z.string().trim().email('Invalid email').optional().or(z.literal('')),
  address: z.string().trim().optional(),
  villageCity: z.string().trim().optional(),
  district: z.string().trim().optional(),
  state: z.string().trim().optional(),
  designation: z.string().min(1, 'Designation is required'),
  joiningDate: z.string().optional(),
  assignedShift: z.enum(['SHIFT_A', 'SHIFT_B', 'SHIFT_C']),
  status: z.enum(['ACTIVE', 'INACTIVE']),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Login ID must be at least 3 characters')
    .regex(/^[a-z0-9._-]+$/, 'Only lowercase letters, numbers, ., _, - allowed'),
  remarks: z.string().trim().optional(),
});

type EditEmployeeValues = z.infer<typeof editEmployeeSchema>;

export default function EditEmployeePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const employeeIdParam = params?.id;

  const [employee, setEmployee] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EditEmployeeValues>({
    resolver: zodResolver(editEmployeeSchema),
  });

  useEffect(() => {
    if (!employeeIdParam) return;
    let active = true;
    apiClient
      .get(`/employees/${employeeIdParam}`)
      .then((res) => {
        if (!active) return;
        const emp: AuthUser | undefined = res.data?.data?.employee;
        if (emp) {
          setEmployee(emp);
          reset({
            fullName: emp.fullName,
            fathersName: emp.fathersName || '',
            mobile: emp.mobile || '',
            alternateMobile: emp.alternateMobile || '',
            email: emp.email || '',
            address: emp.address || '',
            villageCity: emp.villageCity || '',
            district: emp.district || '',
            state: emp.state || '',
            designation: emp.designation || 'Entry Operator',
            joiningDate: emp.joiningDate
              ? new Date(emp.joiningDate).toISOString().split('T')[0]
              : '',
            assignedShift: emp.assignedShift || 'SHIFT_A',
            status: emp.status,
            username: emp.username,
            remarks: emp.remarks || '',
          });
        }
      })
      .catch((error) => {
        if (active) setErrorMsg(extractApiError(error, 'Failed to load employee.').message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [employeeIdParam, reset]);

  const onSubmit = async (values: EditEmployeeValues) => {
    if (!employee) return;
    try {
      await apiClient.patch(`/employees/${employee._id}`, values);
      toast.success('Employee profile updated.');
      router.push(`/master-admin/employees/${employee._id}`);
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to update employee.').message);
    }
  };

  if (isLoading) return <DashboardSkeleton />;
  if (errorMsg || !employee) {
    return <ErrorState message={errorMsg || 'Employee not found.'} />;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">
            Edit Employee · {employee.fullName}
          </h1>
          <p className="text-xs text-[#64748B]">
            Employee ID <strong className="text-[#15803D]">{employee.employeeId}</strong> is immutable. Use Reset Password for credential changes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setResetModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Reset Password
          </button>
          <Link
            href={`/master-admin/employees/${employee._id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Profile
          </Link>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <h2 className="border-b border-slate-100 pb-3 text-sm font-bold text-[#0F172A]">
            Personal &amp; Contact Information
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Employee ID (Read-Only)
              </label>
              <input
                type="text"
                value={employee.employeeId || ''}
                readOnly
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-[#64748B]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Full Name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                {...register('fullName')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
              {errors.fullName && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.fullName.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Father&apos;s Name
              </label>
              <input
                type="text"
                {...register('fathersName')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Mobile Number <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                {...register('mobile')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
              {errors.mobile && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.mobile.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Alternate Mobile
              </label>
              <input
                type="text"
                {...register('alternateMobile')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Email</label>
              <input
                type="email"
                {...register('email')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Village / City
              </label>
              <input
                type="text"
                {...register('villageCity')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">District</label>
              <input
                type="text"
                {...register('district')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">State</label>
              <input
                type="text"
                {...register('state')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Address</label>
              <input
                type="text"
                {...register('address')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <h2 className="border-b border-slate-100 pb-3 text-sm font-bold text-[#0F172A]">
            Employment, Shift &amp; Login ID
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Login ID <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                {...register('username')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#15803D] focus:outline-none"
              />
              {errors.username && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.username.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Designation
              </label>
              <select
                {...register('designation')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              >
                {DESIGNATION_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Joining Date
              </label>
              <input
                type="date"
                {...register('joiningDate')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Assigned Shift
              </label>
              <select
                {...register('assignedShift')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              >
                <option value="SHIFT_A">Shift A (06:00 AM - 02:00 PM)</option>
                <option value="SHIFT_B">Shift B (02:00 PM - 10:00 PM)</option>
                <option value="SHIFT_C">Shift C (10:00 PM - 06:00 AM)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Account Status
              </label>
              <select
                {...register('status')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Remarks</label>
              <input
                type="text"
                {...register('remarks')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Link
            href={`/master-admin/employees/${employee._id}`}
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#14532D] disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Changes
          </button>
        </div>
      </form>

      <ResetPasswordModal
        employee={employee}
        isOpen={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        onSuccess={() => {}}
      />
    </div>
  );
}
