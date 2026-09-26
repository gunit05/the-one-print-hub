import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { X, Mail, CheckCircle2, AlertCircle, ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleOAuthLogin = async () => {
    try {
      setLoading(true);
      setMessage(null);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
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
        className="auth-dialog animate-scale-in"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
      >
        {/* Header */}
        <div className="auth-header">
          <div className="flex items-center gap-3">
            <div className="auth-brandmark">
              <img src="/logo.svg" alt="" className="h-7 w-7 object-contain" />
            </div>
            <div>
              <h3 id="auth-title" className="auth-title">
                Welcome back
              </h3>
              <p className="auth-subtitle">
                Sign in to The One Print Hub
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="auth-close"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Message Banner */}
        {message && (
          <div className={`auth-message auth-message-${message.type}`} role={message.type === 'error' ? 'alert' : 'status'}>
            {message.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400 mt-0.5" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {/* OAuth Buttons Section */}
        <div className="auth-methods">
          {/* Google OAuth */}
          <Button
            type="button"
            disabled={loading}
            onClick={handleOAuthLogin}
            className="auth-google-button"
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

        </div>

        {/* Divider */}
        <div className="auth-divider">
          <span>or continue with email</span>
        </div>

        {/* Email form */}
        <form onSubmit={handleMagicLink} className="flex flex-col gap-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="auth-email" className="auth-label">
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
                className="auth-email-input"
              />
              <Mail className="h-4 w-4 absolute right-3 top-3 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <Button
            type="submit"
            variant="glow"
            disabled={loading}
            className="auth-submit-button"
          >
            <span>{loading ? 'Sending magic link...' : 'Send Magic Sign-in Link'}</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <div className="auth-footnote">
          <p>
            <Sparkles className="h-3.5 w-3.5" />
            Secure, passwordless access.
          </p>
        </div>
      </div>
    </div>
  );
};
