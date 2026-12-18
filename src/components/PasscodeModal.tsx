'use client';

import React, { useState, useRef } from 'react';
import { KeyRound, Eye, EyeOff, Lock, Sun, Moon } from 'lucide-react';
import { Button, Input, Card, Spinner } from '@/components/ui';
import { useTheme } from '@/context/ThemeContext';

export interface PasscodeModalProps {
  mode?: 'gate';
  onLogin: (code: string) => Promise<boolean>;
  loading: boolean;
  error: string | null;
}

export default function PasscodeModal({
  onLogin,
  loading,
  error,
}: PasscodeModalProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || loading) return;
    const success = await onLogin(code.trim());
    if (success) {
      setCode('');
    }
  };

  return (
    <div
      className={`fixed inset-0 min-h-screen w-full flex items-center justify-center p-4 z-40 transition-colors ${
        isDark ? 'bg-[#0c1317]' : 'bg-[#F8F7FF]'
      }`}
    >
      {/* Top Header Theme Toggle */}
      <div className="absolute top-4 right-4 z-50">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          className={`p-2.5 rounded-full transition-all border shadow-sm flex items-center justify-center ${
            isDark
              ? 'bg-[#202c33] border-[#2a3942] text-[#00a884] hover:bg-[#2a3942]'
              : 'bg-white border-[#E8E3FA] text-[#00a884] hover:bg-[#EDE9FE]'
          }`}
        >
          {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
      </div>

      {/* Decorative background elements */}
      {!isDark && (
        <>
          <div className="absolute top-1/4 -left-20 w-80 h-80 rounded-full bg-[#EDE9FE]/50 blur-3xl pointer-events-none" />
          <div className="absolute bottom-1/4 -right-20 w-80 h-80 rounded-full bg-[#E4DEFD]/40 blur-3xl pointer-events-none" />
        </>
      )}
      {isDark && (
        <div className="absolute inset-0 bg-[radial-gradient(#1f2c34_1px,transparent_1px)] [background-size:24px_24px] opacity-30 pointer-events-none" />
      )}

      <Card
        variant="white"
        className={`relative w-full max-w-md p-6 sm:p-8 border shadow-xl z-10 transition-colors ${
          isDark
            ? '!bg-[#111b21] !border-[#222d34] shadow-black/40 text-[#e9edef]'
            : 'border-[#E8E3FA] shadow-[#4C3A8C]/5 text-[#1E1B2E]'
        }`}
      >
        <div className="flex flex-col items-center text-center mb-6">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-3 shadow-sm transition-transform hover:scale-105 border ${
              isDark
                ? 'bg-[#202c33] border-[#2a3942] text-[#00a884]'
                : 'bg-[#d9fdd3] border-[#00a884]/30 text-[#00a884]'
            }`}
          >
            <Lock className="w-7 h-7" />
          </div>
          <h1
            className={`text-2xl font-bold tracking-tight ${
              isDark ? 'text-[#e9edef]' : 'text-[#1E1B2E]'
            }`}
          >
            Login
          </h1>
          <p
            className={`text-xs mt-1.5 max-w-xs leading-relaxed ${
              isDark ? 'text-[#8696a0]' : 'text-[#797196]'
            }`}
          >
            Enter your password to sign in to your account.
          </p>
        </div>

        {error && (
          <div
            id="passcode-error"
            role="alert"
            className="mb-4 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs text-center font-medium leading-relaxed"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="passcode"
              className={`block text-xs font-semibold mb-1.5 text-left ${
                isDark ? 'text-[#8696a0]' : 'text-[#4B4562]'
              }`}
            >
              Password
            </label>
            <Input
              ref={inputRef}
              id="passcode"
              type={showCode ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Password"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              disabled={loading}
              error={Boolean(error)}
              leftIcon={<KeyRound className={`w-4 h-4 ${isDark ? 'text-[#8696a0]' : ''}`} />}
              className={
                isDark
                  ? '!bg-[#202c33] !border-[#2a3942] !text-[#e9edef] placeholder:!text-[#8696a0] focus:!border-[#00a884] focus:!ring-[#00a884]/30'
                  : '!bg-[#f0f2f5] !border-[#e9edef] !text-[#111b21] placeholder:!text-[#8696a0] focus:!border-[#00a884] focus:!ring-[#00a884]/30'
              }
              rightIcon={
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={showCode ? 'Hide password' : 'Show password'}
                  onClick={() => setShowCode(!showCode)}
                  className={`p-1 transition-colors focus:outline-none ${
                    isDark ? 'text-[#8696a0] hover:text-[#00a884]' : 'text-[#797196] hover:text-[#00a884]'
                  }`}
                >
                  {showCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />
          </div>

          <Button
            type="submit"
            disabled={loading || !code.trim()}
            isLoading={loading}
            className="w-full !bg-[#00a884] hover:!bg-[#008f6f] !text-white font-semibold !shadow-md !border-none"
          >
            {loading ? (
              <>
                <Spinner size="sm" className="text-white mr-1.5" />
                <span>Logging in...</span>
              </>
            ) : (
              <span>Login</span>
            )}
          </Button>

          <div className="pt-2 text-center space-y-2">
            <div>
              <button
                type="button"
                onClick={() => alert('Please contact the administrator to retrieve or reset your password.')}
                className={`text-xs hover:underline transition-colors focus:outline-none ${
                  isDark ? 'text-[#00a884] hover:text-[#25d366]' : 'text-[#00a884] hover:text-[#008f6f]'
                }`}
              >
                Forgot Password?
              </button>
            </div>
            <p className={`text-xs ${isDark ? 'text-[#8696a0]' : 'text-[#797196]'}`}>
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => alert('New accounts are created by the administrator.')}
                className={`font-semibold hover:underline transition-colors focus:outline-none ${
                  isDark ? 'text-[#00a884] hover:text-[#25d366]' : 'text-[#00a884] hover:text-[#008f6f]'
                }`}
              >
                Sign up
              </button>
            </p>
          </div>
        </form>
      </Card>
    </div>
  );
}
