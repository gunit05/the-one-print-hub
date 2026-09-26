import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { X, Lock, Mail, CheckCircle2, AlertCircle, ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleOAuthLogin = async (provider: 'google' | 'github') => {
    try {
      setLoading(true);
      setMessage(null);
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: window.location.origin,
        },
      });

      if (error) {
        setMessage({ type: 'error', text: error.message });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign-in error';
      setMessage({ type: 'error', text: msg });
    } finally {
      setLoading(false);
    }
  };

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    try {
      setLoading(true);
      setMessage(null);
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: window.location.origin,
        },
      });

      if (error) {
        setMessage({ type: 'error', text: error.message });
      } else {
        setMessage({
          type: 'success',
          text: `Check your inbox at ${email}! We sent an instant sign-in link.`,
        });
        if (onSuccess) onSuccess();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to send login link';
      setMessage({ type: 'error', text: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-[#0F172A] border border-violet-500/25 rounded-2xl p-6 sm:p-7 shadow-2xl shadow-violet-950/40 text-foreground animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-violet-500/20">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-violet-600/15 border border-violet-500/30 flex items-center justify-center text-violet-400">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base sm:text-lg text-white tracking-wide">
                CLIENT ACCESS
              </h3>
              <p className="text-[11px] font-mono text-violet-300/70">
                SECURE 3D LAB PORTAL
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="h-8 w-8 rounded-lg bg-background/60 border border-violet-500/20 text-slate-400 hover:text-white hover:bg-background flex items-center justify-center transition-all cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Message Banner */}
        {message && (
          <div className={`my-4 p-3 rounded-xl flex items-start gap-2.5 text-xs font-mono border ${
            message.type === 'success'
              ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
              : 'bg-red-950/40 border-red-500/30 text-red-300'
          }`}>
            {message.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400 mt-0.5" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {/* OAuth Buttons Section */}
        <div className="flex flex-col gap-2.5 my-5">
          {/* Google OAuth */}
          <Button
            type="button"
            disabled={loading}
            onClick={() => handleOAuthLogin('google')}
            className="w-full h-11 bg-white hover:bg-slate-100 text-slate-950 font-semibold rounded-xl flex items-center justify-center gap-2.5 shadow-md shadow-white/5 transition-all"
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

          {/* GitHub OAuth */}
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() => handleOAuthLogin('github')}
            className="w-full h-11 border-violet-500/30 hover:border-violet-400 bg-background/60 hover:bg-background/90 text-white rounded-xl flex items-center justify-center gap-2.5 font-semibold"
          >
            <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
            <span>Continue with GitHub</span>
          </Button>
        </div>

        {/* Divider */}
        <div className="relative text-center my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-violet-500/20" />
          </div>
          <span className="relative bg-[#0F172A] px-3 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
            or passwordless email
          </span>
        </div>

        {/* Email form */}
        <form onSubmit={handleMagicLink} className="flex flex-col gap-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="auth-email" className="text-violet-300">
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
                className="pr-10 bg-background/50 border-violet-500/30"
              />
              <Mail className="h-4 w-4 absolute right-3 top-3 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <Button
            type="submit"
            variant="glow"
            disabled={loading}
            className="w-full h-10 mt-1 flex items-center justify-center gap-2 font-semibold"
          >
            <span>{loading ? 'Sending magic link...' : 'Send Magic Sign-in Link'}</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <div className="mt-5 pt-3.5 border-t border-violet-500/15 text-center">
          <p className="text-[11px] font-mono text-slate-400 flex items-center justify-center gap-1.5">
            <Sparkles className="h-3 w-3 text-amber-400" />
            Encrypted authentication & order history.
          </p>
        </div>
      </div>
    </div>
  );
};
