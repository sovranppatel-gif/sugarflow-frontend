'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, KeyRound, Loader2, LogOut, ShieldAlert, SkipForward } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient, extractApiError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

const forcePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Temporary / current password is required'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'New passwords do not match',
    path: ['confirmPassword'],
  });

type ForcePasswordValues = z.infer<typeof forcePasswordSchema>;

export function ForceChangePasswordOverlay() {
  const { user, refreshSession, logout } = useAuth();
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [skipping, setSkipping] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ForcePasswordValues>({
    resolver: zodResolver(forcePasswordSchema),
  });

  if (!user || user.role !== 'EMPLOYEE' || !user.mustChangePassword) {
    return null;
  }

  const onSubmit = async (values: ForcePasswordValues) => {
    try {
      await apiClient.post('/auth/change-password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      toast.success('Password updated! You now have full access to your shift dashboard.');
      reset();
      await refreshSession();
      window.location.reload();
    } catch (error) {
      const { message } = extractApiError(error, 'Failed to update password.');
      toast.error(message);
    }
  };

  const handleSkip = async () => {
    if (skipping || isSubmitting) return;
    setSkipping(true);
    try {
      await apiClient.post('/auth/skip-password-change');
      toast.info('Skipped for now. You can change your password anytime from My Profile.');
      await refreshSession();
      window.location.reload();
    } catch (error) {
      const { message } = extractApiError(error, 'Unable to skip password change.');
      toast.error(message);
    } finally {
      setSkipping(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-[#F59E0B]">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              Password Change Required
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Hello <span className="font-semibold text-[#0F172A]">{user.fullName}</span>, please replace your temporary password before accessing operational modules.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
              Current / Temporary Password
            </label>
            <div className="relative">
              <input
                type={showCurrent ? 'text' : 'password'}
                {...register('currentPassword')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-10 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                placeholder="Enter temporary password"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                className="absolute right-2.5 top-2.5 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
              >
                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.currentPassword && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.currentPassword.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
              New Password
            </label>
            <div className="relative">
              <input
                type={showNew ? 'text' : 'password'}
                {...register('newPassword')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-10 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                placeholder="Minimum 8 characters"
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                className="absolute right-2.5 top-2.5 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
              >
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.newPassword && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.newPassword.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
              Confirm New Password
            </label>
            <input
              type="password"
              {...register('confirmPassword')}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
              placeholder="Re-enter new password"
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.confirmPassword.message}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isSubmitting || skipping}
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-[#64748B] hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
              <button
                type="button"
                disabled={isSubmitting || skipping}
                onClick={() => void handleSkip()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
              >
                {skipping ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <SkipForward className="h-3.5 w-3.5" />
                )}
                Skip for Now
              </button>
            </div>
            <button
              type="submit"
              disabled={isSubmitting || skipping}
              className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D] disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <KeyRound className="h-3.5 w-3.5" />
              )}
              Save Password &amp; Continue
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
