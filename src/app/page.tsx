'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { APP_CONFIG } from '@/lib/config';
import PasscodeModal from '@/components/PasscodeModal';
import BeautyWebsite from '@/components/BeautyWebsite';
import { Lock } from 'lucide-react';
import { Spinner } from '@/components/ui';
import { useTheme } from '@/context/ThemeContext';

type AppState = 'loading' | 'gate' | 'disguise';

export default function HomePage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [appState, setAppState] = useState<AppState>('loading');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Verify passcode via backend POST /api/auth/verify (only @1234 unlocks Beauty Website)
  const handleLogin = useCallback(async (code: string): Promise<boolean> => {
    setAuthLoading(true);
    setAuthError(null);

    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        setAuthError(data.error || 'Invalid password');
        return false;
      }

      if (data.isDisguise) {
        if (typeof window !== 'undefined') {
          sessionStorage.setItem(APP_CONFIG.storageKeys.disguiseMode, 'true');
        }
        setAppState('disguise');
        return true;
      }

      setAuthError('Invalid password');
      return false;
    } catch {
      setAuthError('Network error while connecting to authentication service.');
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  // Check initial state or direct-link #code= on mount
  useEffect(() => {
    let isMounted = true;

    async function checkInitialSession() {
      if (typeof window !== 'undefined') {
        const isDisguised = sessionStorage.getItem(APP_CONFIG.storageKeys.disguiseMode);
        if (isDisguised === 'true') {
          if (isMounted) setAppState('disguise');
          return;
        }

        let directCode: string | null = null;

        if (window.location.hash) {
          const hashContent = window.location.hash.replace(/^#/, '');
          const hashParams = new URLSearchParams(hashContent);
          directCode = hashParams.get('code') || (hashContent.startsWith('code=') ? hashContent.slice(5) : null);
        }

        if (!directCode) {
          const searchParams = new URLSearchParams(window.location.search);
          directCode = searchParams.get('code');
        }

        if (directCode) {
          const cleanUrl = window.location.pathname;
          window.history.replaceState(null, '', cleanUrl);

          const success = await handleLogin(directCode);
          if (!success && isMounted) {
            setAppState('gate');
          }
          return;
        }
      }

      if (isMounted) {
        setAppState('gate');
      }
    }

    checkInitialSession();

    return () => {
      isMounted = false;
    };
  }, [handleLogin]);

  // Exit Beauty Website view and return to gate
  const handleResetDisguise = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(APP_CONFIG.storageKeys.disguiseMode);
    }
    setAuthError(null);
    setAppState('gate');
  };

  // 1. Initial Loading Screen
  if (appState === 'loading') {
    return (
      <main className={`min-h-screen flex flex-col items-center justify-center p-4 transition-colors duration-200 bg-[#F8F7FF] ${
        isDark ? '!bg-[#0c1317] text-[#e9edef]' : '!bg-[#f0f2f5] text-[#111b21]'
      }`}>
        <div className="flex flex-col items-center gap-4 text-center">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-xs animate-pulse border ${
            isDark
              ? 'bg-[#202c33] border-[#2a3942] text-[#00a884]'
              : 'bg-white border-[#e9edef] text-[#00a884]'
          }`}>
            <Lock className="w-7 h-7" />
          </div>
          <div>
            <p className={`text-xs flex items-center justify-center gap-2 ${
              isDark ? 'text-[#8696a0]' : 'text-[#667781]'
            }`}>
              <Spinner size="sm" className="text-[#00a884]" />
              <span>Verifying secure session...</span>
            </p>
          </div>
        </div>
      </main>
    );
  }

  // 2. Beauty Website Screen (@1234)
  if (appState === 'disguise') {
    return <BeautyWebsite onReset={handleResetDisguise} />;
  }

  // 3. Passcode Gate Screen
  return (
    <PasscodeModal
      mode="gate"
      onLogin={handleLogin}
      loading={authLoading}
      error={authError}
    />
  );
}
