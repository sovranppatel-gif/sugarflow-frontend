'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { apiClient, registerAuthFailureHandler, setInMemoryCsrfToken } from '@/lib/api';
import { AuthUser, ShiftInfo } from '@/types';

interface AuthContextValue {
  user: AuthUser | null;
  currentShift: ShiftInfo | null;
  isLoading: boolean;
  refreshSession: () => Promise<AuthUser | null>;
  setAuthenticatedSession: (payload: {
    user: AuthUser;
    currentShift: ShiftInfo;
    csrfToken?: string;
  }) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [currentShift, setCurrentShift] = useState<ShiftInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const router = useRouter();
  const pathname = usePathname();

  const refreshSession = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const response = await apiClient.get('/auth/me');
      const data = response.data?.data;
      if (data?.user) {
        setUser(data.user);
        setCurrentShift(data.currentShift || null);
        if (data.csrfToken) {
          setInMemoryCsrfToken(data.csrfToken);
        }
        return data.user;
      }
      setUser(null);
      return null;
    } catch {
      setUser(null);
      setCurrentShift(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiClient
      .get('/auth/me')
      .then((response) => {
        if (!active) return;
        const data = response.data?.data;
        if (data?.user) {
          setUser(data.user);
          setCurrentShift(data.currentShift || null);
          if (data.csrfToken) {
            setInMemoryCsrfToken(data.csrfToken);
          }
        } else {
          setUser(null);
        }
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setCurrentShift(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    registerAuthFailureHandler((code) => {
      const wasAdminPath = pathname?.startsWith('/master-admin');
      const wasEmployeePath = pathname?.startsWith('/employee');
      const isLoginPage =
        pathname === '/master-admin/login' || pathname === '/employee/login';

      setUser(null);
      setInMemoryCsrfToken(null);

      if ((wasAdminPath || wasEmployeePath) && !isLoginPage) {
        if (code === 'SESSION_EXPIRED') {
          toast.error('Session expired. Please log in again.');
        } else if (code === 'SESSION_INVALIDATED') {
          toast.error('Your session was reset by an administrator. Please sign in again.');
        } else if (code === 'ACCOUNT_INACTIVE') {
          toast.error('Your account is inactive. Contact Master Admin.');
        }
        const targetLogin = wasAdminPath ? '/master-admin/login' : '/employee/login';
        router.replace(targetLogin);
      }
    });
  }, [pathname, router]);

  const setAuthenticatedSession = useCallback(
    (payload: { user: AuthUser; currentShift: ShiftInfo; csrfToken?: string }) => {
      setUser(payload.user);
      setCurrentShift(payload.currentShift);
      if (payload.csrfToken) {
        setInMemoryCsrfToken(payload.csrfToken);
      }
      setIsLoading(false);
    },
    []
  );

  const logout = useCallback(async () => {
    const targetLogin =
      user?.role === 'MASTER_ADMIN' || pathname?.startsWith('/master-admin')
        ? '/master-admin/login'
        : '/employee/login';

    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Clear client state even if session already expired
    } finally {
      setUser(null);
      setCurrentShift(null);
      setInMemoryCsrfToken(null);
      toast.success('Signed out securely.');
      router.replace(targetLogin);
    }
  }, [pathname, router, user?.role]);

  return (
    <AuthContext.Provider
      value={{
        user,
        currentShift,
        isLoading,
        refreshSession,
        setAuthenticatedSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
};
