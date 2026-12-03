'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  UserPlus,
  Wand2,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient, extractApiError } from '@/lib/api';
import { generateStrongPassword } from '@/components/employees/EmployeeModals';

const DESIGNATION_OPTIONS = [
  'Entry Operator',
  'Weighment Operator',
  'Data Entry Operator',
  'Supervisor',
  'Accountant',
  'Other',
];

const addEmployeeSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required'),
    fathersName: z.string().trim().optional(),
    mobile: z.string().trim().min(7, 'Valid mobile number is required'),
    alternateMobile: z.string().trim().optional(),
    email: z.string().trim().email('Invalid email').optional().or(z.literal('')),
    address: z.string().trim().optional(),
    villageCity: z.string().trim().optional(),
    district: z.string().trim().optional(),
    state: z.string().trim().optional(),
    photoUrl: z.string().trim().optional(),
    designation: z.string().min(1, 'Designation is required'),
    joiningDate: z.string().min(1, 'Joining date is required'),
    assignedShift: z.enum(['SHIFT_A', 'SHIFT_B', 'SHIFT_C']),
    status: z.enum(['ACTIVE', 'INACTIVE']),
    remarks: z.string().trim().optional(),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .min(3, 'Login ID must be at least 3 characters')
      .regex(/^[a-z0-9._-]+$/, 'Only lowercase letters, numbers, ., _, - allowed'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Confirm password is required'),
    mustChangePassword: z.boolean(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type AddEmployeeValues = z.infer<typeof addEmployeeSchema>;

export default function AddEmployeePage() {
  const [nextEmployeeId, setNextEmployeeId] = useState('EMP-XXXX');
  const [usernameManuallyEdited, setUsernameManuallyEdited] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{
    employeeId: string;
    fullName: string;
    username: string;
    password: string;
    assignedShift: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const todayIso = new Date().toISOString().split('T')[0];

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<AddEmployeeValues>({
    resolver: zodResolver(addEmployeeSchema),
    defaultValues: {
      fullName: '',
      fathersName: '',
      mobile: '',
      alternateMobile: '',
      email: '',
      address: '',
      villageCity: '',
      district: '',
      state: 'Maharashtra',
      photoUrl: '',
      designation: 'Entry Operator',
      joiningDate: todayIso,
      assignedShift: 'SHIFT_A',
      status: 'ACTIVE',
      remarks: '',
      username: '',
      password: '',
      confirmPassword: '',
      mustChangePassword: true,
    },
  });

  const watchedFullName = useWatch({ control, name: 'fullName' });

  useEffect(() => {
    let active = true;
    apiClient
      .get('/employees/next-id', { params: { fullName: watchedFullName || '' } })
      .then((res) => {
        if (!active) return;
        const data = res.data?.data;
        if (data?.nextEmployeeId) {
          setNextEmployeeId(data.nextEmployeeId);
        }
        if (!usernameManuallyEdited && data?.suggestedUsername && watchedFullName?.trim()) {
          setValue('username', data.suggestedUsername, { shouldValidate: false });
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [setValue, usernameManuallyEdited, watchedFullName]);

  const handleGeneratePassword = () => {
    const pwd = generateStrongPassword(12);
    setValue('password', pwd, { shouldValidate: true });
    setValue('confirmPassword', pwd, { shouldValidate: true });
    setShowPassword(true);
  };

  const onSubmit = async (values: AddEmployeeValues) => {
    try {
      const { confirmPassword: _unused, ...payload } = values;
      void _unused;
      const res = await apiClient.post('/employees', payload);
      const created = res.data?.data?.employee;
      toast.success(`Employee ${created.fullName} (${created.employeeId}) registered!`);
      setCreatedCredentials({
        employeeId: created.employeeId,
        fullName: created.fullName,
        username: created.username,
        password: values.password,
        assignedShift: created.assignedShiftDetails?.shiftName || created.assignedShift,
      });
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to register employee.').message);
    }
  };

  const handleCopyCredentials = async () => {
    if (!createdCredentials) return;
    await navigator.clipboard.writeText(
      `SugarFlow ERP Employee Credentials\nName: ${createdCredentials.fullName}\nEmployee ID: ${createdCredentials.employeeId}\nLogin ID: ${createdCredentials.username}\nTemporary Password: ${createdCredentials.password}\nAssigned Shift: ${createdCredentials.assignedShift}`
    );
    setCopied(true);
    toast.success('Initial credentials copied to clipboard.');
  };

  if (createdCredentials) {
    return (
      <div className="mx-auto max-w-xl space-y-6">
        <div className="rounded-xl border border-[#15803D]/30 bg-white p-7 shadow-xs">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#0F172A]">
                Employee Account Created Successfully
              </h1>
              <p className="text-xs text-[#64748B]">
                Initial credentials are displayed once below. Copy and share securely with the employee.
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[#64748B]">Employee Name:</span>
              <span className="font-bold text-[#0F172A]">{createdCredentials.fullName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Employee ID:</span>
              <span className="font-bold text-[#15803D]">{createdCredentials.employeeId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Login ID:</span>
              <span className="font-mono font-bold text-[#0F172A]">{createdCredentials.username}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Initial Password:</span>
              <span className="font-mono font-bold text-[#15803D]">{createdCredentials.password}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Assigned Shift:</span>
              <span className="font-semibold text-[#0F172A]">{createdCredentials.assignedShift}</span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleCopyCredentials}
              className="inline-flex items-center gap-2 rounded-lg border border-[#15803D] bg-white px-4 py-2 text-xs font-semibold text-[#15803D] hover:bg-[#DCFCE7]/50 cursor-pointer"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied to Clipboard' : 'Copy Credentials'}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCreatedCredentials(null);
                  setUsernameManuallyEdited(false);
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
              >
                Add Another Employee
              </button>
              <Link
                href="/master-admin/employees"
                className="rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
              >
                Return to Employee List
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0F172A]">Register New Employee</h1>
            <p className="text-xs text-[#64748B]">
              Provision a weighbridge or factory desk operator with an auto-generated Employee ID.
            </p>
          </div>
        </div>

        <Link
          href="/master-admin/employees"
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Employees
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Section 1: Personal Information */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <h2 className="border-b border-slate-100 pb-3 text-sm font-bold text-[#0F172A]">
            1. Personal Information
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Full Name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                {...register('fullName')}
                placeholder="e.g. Amit Sharma"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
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
                placeholder="Optional"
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
                placeholder="e.g. 90000-00125"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
              {errors.mobile && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.mobile.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Alternate Mobile Number
              </label>
              <input
                type="text"
                {...register('alternateMobile')}
                placeholder="Optional"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Email Address
              </label>
              <input
                type="email"
                {...register('email')}
                placeholder="Optional"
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
                placeholder="e.g. Kopargaon"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">District</label>
              <input
                type="text"
                {...register('district')}
                placeholder="e.g. Ahilyanagar"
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

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Employee Photo URL (Optional)
              </label>
              <input
                type="text"
                {...register('photoUrl')}
                placeholder="https://... (optional)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Address</label>
              <input
                type="text"
                {...register('address')}
                placeholder="Residential or mill quarter address"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Employment Information */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <h2 className="border-b border-slate-100 pb-3 text-sm font-bold text-[#0F172A]">
            2. Employment Information
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Employee ID (Auto-Generated)
              </label>
              <input
                type="text"
                value={nextEmployeeId}
                readOnly
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-[#15803D]"
              />
              <p className="mt-1 text-[11px] text-[#64748B]">
                Concurrency-safe sequence assigned on save. Role: EMPLOYEE.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Designation
              </label>
              <select
                {...register('designation')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              >
                {DESIGNATION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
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
                Employment Status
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
                placeholder="Optional administrative notes"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Login Credentials */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-[#0F172A]">3. Login Credentials</h2>
            <button
              type="button"
              onClick={handleGeneratePassword}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#15803D]/30 bg-[#DCFCE7]/50 px-3 py-1.5 text-xs font-semibold text-[#14532D] hover:bg-[#DCFCE7] cursor-pointer"
            >
              <Wand2 className="h-3.5 w-3.5" />
              Generate Strong Password
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Login ID <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                {...register('username', {
                  onChange: () => setUsernameManuallyEdited(true),
                })}
                placeholder="e.g. amit0013"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#15803D] focus:outline-none"
              />
              {errors.username && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.username.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Password <span className="text-[#DC2626]">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password')}
                  placeholder="Min 8 characters"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-10 text-sm focus:border-[#15803D] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-2.5 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.password.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                Confirm Password <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                {...register('confirmPassword')}
                placeholder="Re-enter password"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.confirmPassword.message}</p>
              )}
            </div>
          </div>

          <label className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] cursor-pointer">
            <input
              type="checkbox"
              {...register('mustChangePassword')}
              className="h-4 w-4 rounded border-slate-300 text-[#15803D] focus:ring-[#15803D]"
            />
            Require Password Change on First Login
          </label>
        </div>

        <div className="flex items-center justify-end gap-3">
          <Link
            href="/master-admin/employees"
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#14532D] disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isSubmitting ? 'Registering Employee...' : 'Register Employee Account'}
          </button>
        </div>
      </form>
    </div>
  );
}
