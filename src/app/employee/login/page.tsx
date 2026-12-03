'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertTriangle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { SugarFlowLogo } from '@/components/SugarFlowLogo';
import { apiClient, extractApiError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

const employeeLoginSchema = z.object({
  employeeLoginId: z.string().trim().min(1, 'Employee Login ID is required'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional(),
});

type EmployeeLoginFormValues = z.infer<typeof employeeLoginSchema>;

export default function EmployeeLoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<{ message: string; code?: string } | null>(null);
  const router = useRouter();
  const { user, setAuthenticatedSession } = useAuth();

  useEffect(() => {
    if (user?.role === 'EMPLOYEE') {
      router.replace('/employee/dashboard');
    }
  }, [user, router]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EmployeeLoginFormValues>({
    resolver: zodResolver(employeeLoginSchema),
    defaultValues: {
      employeeLoginId: '',
      password: '',
      rememberMe: false,
    },
  });

  const onSubmit = async (values: EmployeeLoginFormValues) => {
    setServerError(null);
    try {
      const response = await apiClient.post('/auth/employee/login', values);
      const data = response.data?.data;
      setAuthenticatedSession({
        user: data.user,
        currentShift: data.currentShift,
        csrfToken: data.csrfToken,
      });
      toast.success(`Signed in as ${data.user.fullName}`);
      router.push('/employee/dashboard');
    } catch (error) {
      const parsed = extractApiError(error, 'Invalid Employee Login ID or password.');
      setServerError(parsed);
      toast.error(parsed.message);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#F8FAFC] px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <SugarFlowLogo showVersion />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#15803D]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-7 shadow-xs">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
              <UserCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#0F172A]">Employee Login</h1>
              <p className="text-xs text-[#64748B]">
                Weighbridge, farmer desk &amp; shift operations
              </p>
            </div>
          </div>

          {serverError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">
                  {serverError.code === 'ACCOUNT_INACTIVE'
                    ? 'Account Inactive'
                    : serverError.code === 'ROLE_MISMATCH'
                      ? 'Role Access Denied'
                      : 'Login Failed'}
                </p>
                <p className="mt-0.5">{serverError.message}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="emp-login-id"
                className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
              >
                Employee Login ID
              </label>
              <input
                id="emp-login-id"
                type="text"
                autoComplete="username"
                {...register('employeeLoginId')}
                placeholder="e.g. emp001 or EMP-001"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
              />
              {errors.employeeLoginId && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.employeeLoginId.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="emp-password"
                className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="emp-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  {...register('password')}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-2.5 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.password.message}</p>
              )}
            </div>

            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-xs text-[#64748B] cursor-pointer">
                <input
                  type="checkbox"
                  {...register('rememberMe')}
                  className="h-4 w-4 rounded border-slate-300 text-[#15803D] focus:ring-[#15803D]"
                />
                Remember Me (7 days)
              </label>
              <Link
                href="/master-admin/login"
                className="text-xs font-medium text-[#15803D] hover:underline"
              >
                Admin Login →
              </Link>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSubmitting ? 'Signing In...' : 'Login as Employee'}
            </button>
          </form>

          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11px] text-[#64748B]">
            Self-registration is disabled. Employee accounts are created and assigned shifts exclusively by Master Admin.
          </div>
        </div>
      </div>
    </div>
  );
}
