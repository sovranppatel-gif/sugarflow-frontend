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
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { SugarFlowLogo } from '@/components/SugarFlowLogo';
import { apiClient, extractApiError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

const adminLoginSchema = z.object({
  identifier: z.string().trim().min(1, 'Username or email is required'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional(),
});

type AdminLoginFormValues = z.infer<typeof adminLoginSchema>;

export default function MasterAdminLoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<{ message: string; code?: string } | null>(null);
  const router = useRouter();
  const { user, setAuthenticatedSession } = useAuth();

  useEffect(() => {
    if (user?.role === 'MASTER_ADMIN') {
      router.replace('/master-admin/dashboard');
    }
  }, [user, router]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginFormValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: {
      identifier: '',
      password: '',
      rememberMe: false,
    },
  });

  const onSubmit = async (values: AdminLoginFormValues) => {
    setServerError(null);
    try {
      const response = await apiClient.post('/auth/admin/login', values);
      const data = response.data?.data;
      setAuthenticatedSession({
        user: data.user,
        currentShift: data.currentShift,
        csrfToken: data.csrfToken,
      });
      toast.success(`Welcome back, ${data.user.fullName}`);
      router.push('/master-admin/dashboard');
    } catch (error) {
      const parsed = extractApiError(error, 'Invalid credentials.');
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
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#0F172A]">Master Admin Login</h1>
              <p className="text-xs text-[#64748B]">
                Central mill administration &amp; financial controls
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
                      : 'Authentication Error'}
                </p>
                <p className="mt-0.5">{serverError.message}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="admin-identifier"
                className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
              >
                Username or Email
              </label>
              <input
                id="admin-identifier"
                type="text"
                autoComplete="username"
                {...register('identifier')}
                placeholder="Enter admin username or email"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
              />
              {errors.identifier && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.identifier.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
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
                href="/employee/login"
                className="text-xs font-medium text-[#15803D] hover:underline"
              >
                Employee Portal →
              </Link>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSubmitting ? 'Verifying Credentials...' : 'Login as Master Admin'}
            </button>
          </form>
        </div>

        <p className="mt-4 text-center text-[11px] text-[#64748B]">
          Restricted to authorized Master Admin accounts · SugarFlow ERP V1.0
        </p>
      </div>
    </div>
  );
}
