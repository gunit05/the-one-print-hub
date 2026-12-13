import React, { useState } from 'react';
import { supabase, IS_SUPABASE_CONFIGURED } from '../lib/supabase';
import { X, Mail, Lock, User, CheckCircle2, AlertCircle, ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdminLogin?: () => void;
}

const ADMIN_EMAIL = 'admin@gmail.com';
const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || 'theone@2026';

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onAdminLogin }) => {
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const ensureConfigured = () => {
    if (!IS_SUPABASE_CONFIGURED) {
      setMessage({
        type: 'error',
        text: 'Cloud sign-in is not configured yet. Please add your Supabase URL and Key in environment settings.',
      });
      return false;
    }
    return true;
  };

  const handleOAuthLogin = async () => {
    if (!ensureConfigured()) return;
    try {
      setLoading(true);
      setMessage(null);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) setMessage({ type: 'error', text: error.message });
    } catch (err: unknown) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Sign-in error' });
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !ensureConfigured()) return;

    try {
      setLoading(true);
      setMessage(null);

      if (authMode === 'login') {
        const cleanEmail = email.trim().toLowerCase();
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) {
          if (cleanEmail === ADMIN_EMAIL && password === ADMIN_PASSWORD && onAdminLogin) {
            onAdminLogin();
            onClose();
            return;
          }
          setMessage({ type: 'error', text: error.message });
        } else {
          onClose();
        }
      } else {
        const cleanEmail = email.trim().toLowerCase();
        if (cleanEmail === ADMIN_EMAIL) {
          setMessage({
            type: 'error',
            text: 'admin@gmail.com is reserved for Admin access. Please switch to Login.',
          });
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { full_name: fullName.trim() || email.split('@')[0] },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) {
          setMessage({ type: 'error', text: error.message });
        } else if (data.session) {
          onClose();
        } else {
          setMessage({
            type: 'success',
            text: `Account created! Please check ${email} to verify your account.`,
          });
        }
      }
    } catch (err: unknown) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Authentication failed',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
              <img src="/logo.svg" alt="" className="h-6 w-6 object-contain" />
            </div>
            <div>
              <h3 id="auth-title" className="font-extrabold text-base text-slate-900">
                Welcome to The One Print Hub
              </h3>
              <p className="text-xs text-slate-500">
                Sign in with Google or Email
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Message Banner */}
        {message && (
          <div
            className={`p-3 rounded-2xl border text-xs flex items-start gap-2 ${
              message.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
            role={message.type === 'error' ? 'alert' : 'status'}
          >
            {message.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {/* Top Google OAuth Button */}
        <Button
          type="button"
          disabled={loading}
          onClick={handleOAuthLogin}
          className="w-full py-3 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-2xl font-bold text-xs flex items-center justify-center gap-2.5 shadow-xs cursor-pointer"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Continue with Google</span>
        </Button>

        {/* Divider */}
        <div className="relative flex items-center justify-center">
          <div className="border-t border-slate-200 w-full" />
          <span className="bg-white px-3 text-[11px] font-medium text-slate-400 whitespace-nowrap">
            or continue with email
          </span>
          <div className="border-t border-slate-200 w-full" />
        </div>

        {/* Normal Login / Sign Up Switcher */}
        <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
          {[
            { id: 'login' as const, label: 'Login' },
            { id: 'signup' as const, label: 'Sign Up' },
          ].map((m) => (
            <button
              type="button"
              key={m.id}
              onClick={() => {
                setAuthMode(m.id);
                setMessage(null);
              }}
              className={`py-2 rounded-lg cursor-pointer transition ${
                authMode === m.id ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Email & Password Form */}
        <form onSubmit={handleEmailSubmit} className="space-y-3">
          {authMode === 'signup' && (
            <div className="space-y-1">
              <Label htmlFor="auth-name" className="text-xs font-bold text-slate-700">
                Full Name
              </Label>
              <div className="relative">
                <Input
                  id="auth-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your Name"
                  className="pr-9 rounded-xl text-xs"
                />
                <User className="h-4 w-4 absolute right-3 top-2.5 text-slate-400 pointer-events-none" />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <Label htmlFor="auth-email" className="text-xs font-bold text-slate-700">
              Email Address
            </Label>
            <div className="relative">
              <Input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="pr-9 rounded-xl text-xs"
              />
              <Mail className="h-4 w-4 absolute right-3 top-2.5 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="auth-password" className="text-xs font-bold text-slate-700">
              Password
            </Label>
            <div className="relative">
              <Input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="pr-9 rounded-xl text-xs"
              />
              <Lock className="h-4 w-4 absolute right-3 top-2.5 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-md cursor-pointer"
          >
            <span className="text-white">
              {loading
                ? 'Please wait...'
                : authMode === 'login'
                ? 'Login'
                : 'Create Account'}
            </span>
            <ArrowRight className="h-4 w-4 text-white" />
          </Button>
        </form>

        <div className="text-center text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
          <span>Sync orders, saved models &amp; rewards across devices</span>
        </div>
      </div>
    </div>
  );
};
