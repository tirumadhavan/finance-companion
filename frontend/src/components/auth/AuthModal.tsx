import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  ShieldCheck,
  Lock,
  Mail,
  User as UserIcon,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  X,
  Sparkles,
  Info
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMode?: 'signin' | 'signup' | 'forgot';
  onSuccess?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  defaultMode = 'signin',
  onSuccess,
}) => {
  const { signIn, signUp, resetPassword, enterDemoMode, isConfigured, signInWithGoogle, authError, clearAuthError } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>(defaultMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(authError);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  React.useEffect(() => {
    if (authError) {
      setErrorMessage(authError);
    }
  }, [authError]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsLoading(true);

    try {
      if (mode === 'signin') {
        const result = await signIn(email, password);
        if (result.error) {
          setErrorMessage(result.error);
        } else {
          onSuccess?.();
          onClose();
        }
      } else if (mode === 'signup') {
        if (password.length < 6) {
          setErrorMessage('Password must be at least 6 characters.');
          setIsLoading(false);
          return;
        }
        const result = await signUp(email, password, fullName);
        if (result.error) {
          setErrorMessage(result.error);
        } else {
          setSuccessMessage(result.message || 'Account created successfully!');
          if (result.message?.includes('signed in')) {
            setTimeout(() => {
              onSuccess?.();
              onClose();
            }, 800);
          }
        }
      } else if (mode === 'forgot') {
        const result = await resetPassword(email);
        if (result.error) {
          setErrorMessage(result.error);
        } else {
          setSuccessMessage(result.message || 'Check your email for recovery link.');
        }
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'An error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoMode = () => {
    enterDemoMode();
    onSuccess?.();
    onClose();
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsGoogleLoading(true);
    try {
      const result = await signInWithGoogle();
      if (result.error) {
        setErrorMessage(result.error);
        setIsGoogleLoading(false);
      }
      // On success: browser is redirecting to Google. Keep button in loading
      // state so the user knows something is happening. The page will navigate
      // away, so no need to reset it.
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Google sign-in failed.');
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#080b09]/80 backdrop-blur-xl transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-md bg-[#0e1411]/95 border border-white/12 rounded-3xl p-6 sm:p-8 shadow-2xl z-10 animate-in zoom-in-95 duration-200 text-[#F5F5F0]">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-[#8E9A92] hover:text-[#F5F5F0] hover:bg-white/6 transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Brand Header */}
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#165a3d] to-[#42D392] flex items-center justify-center text-white shadow-lg shadow-[#42D392]/20">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-editorial text-lg font-bold tracking-tight">
              Finance Companion
            </h3>
            <p className="text-[11px] text-[#8E9A92]">
              {mode === 'signin' && 'Sign in to access your financial dashboard'}
              {mode === 'signup' && 'Create your secure personal finance account'}
              {mode === 'forgot' && 'Reset your password'}
            </p>
          </div>
        </div>

        {/* Supabase status banner if unconfigured */}
        {!isConfigured && (
          <div className="mb-5 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200/90 flex gap-2.5 items-start">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-amber-300">Live Auth Setup Pending</p>
              <p className="text-[11px] leading-relaxed text-amber-200/80">
                To enable live cloud authentication, add <code className="bg-black/30 px-1 py-0.5 rounded text-amber-200">VITE_SUPABASE_ANON_KEY</code> to your <code className="bg-black/30 px-1 py-0.5 rounded text-amber-200">frontend/.env</code> file.
              </p>
              <p className="text-[11px] leading-relaxed text-amber-200/80">
                You can immediately explore the complete dashboard using <strong>Demo Mode</strong> below.
              </p>
            </div>
          </div>
        )}

        {/* Tabs for Sign In vs Sign Up */}
        {mode !== 'forgot' && (
          <div className="flex p-1 rounded-2xl bg-white/5 border border-white/8 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-xl transition-all ${
                mode === 'signin'
                  ? 'bg-white/12 text-[#42D392] shadow-sm'
                  : 'text-[#8E9A92] hover:text-[#F5F5F0]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-xl transition-all ${
                mode === 'signup'
                  ? 'bg-white/12 text-[#42D392] shadow-sm'
                  : 'text-[#8E9A92] hover:text-[#F5F5F0]'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {/* Error Alert */}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex items-start gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Success Alert */}
        {successMessage && (
          <div className="mb-4 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 flex items-start gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-[11px] font-medium text-[#8E9A92] mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-[#8E9A92] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Alex Sharma"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-xs text-[#F5F5F0] placeholder:text-[#8E9A92]/50 focus:outline-none focus:border-[#42D392]/60 focus:ring-1 focus:ring-[#42D392]/40 transition-all"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-medium text-[#8E9A92] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#8E9A92] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-xs text-[#F5F5F0] placeholder:text-[#8E9A92]/50 focus:outline-none focus:border-[#42D392]/60 focus:ring-1 focus:ring-[#42D392]/40 transition-all"
              />
            </div>
          </div>

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[11px] font-medium text-[#8E9A92]">
                  Password
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setErrorMessage(null);
                      setSuccessMessage(null);
                    }}
                    className="text-[11px] text-[#42D392] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8E9A92] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-xs text-[#F5F5F0] placeholder:text-[#8E9A92]/50 focus:outline-none focus:border-[#42D392]/60 focus:ring-1 focus:ring-[#42D392]/40 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8E9A92] hover:text-[#F5F5F0]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-3 px-4 rounded-2xl bg-[#42D392] hover:bg-[#34c783] text-[#080b09] font-bold text-xs tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-[#42D392]/25 disabled:opacity-50 transition-all cursor-pointer"
          >
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>
                  {mode === 'signin' && 'Sign In to Dashboard'}
                  {mode === 'signup' && 'Create Account'}
                  {mode === 'forgot' && 'Send Reset Instructions'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Google OAuth — only show on sign-in and sign-up, not password reset */}
        {mode !== 'forgot' && (
          <>
            {/* Divider */}
            <div className="flex items-center gap-3 mt-4">
              <div className="flex-1 h-px bg-white/8" />
              <span className="text-[11px] text-[#8E9A92] font-medium">or continue with</span>
              <div className="flex-1 h-px bg-white/8" />
            </div>

            {/* Google Button */}
            <button
              id="google-signin-btn"
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isGoogleLoading || isLoading}
              aria-label="Continue with Google"
              className="mt-3 w-full py-2.5 px-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 flex items-center justify-center gap-3 text-xs font-semibold text-[#F5F5F0] transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer group"
            >
              {isGoogleLoading ? (
                <>
                  <span className="w-4 h-4 border-2 border-[#8E9A92] border-t-transparent rounded-full animate-spin" />
                  <span className="text-[#8E9A92]">Redirecting to Google...</span>
                </>
              ) : (
                <>
                  {/* Official Google "G" SVG logo */}
                  <svg
                    aria-hidden="true"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                    className="shrink-0"
                  >
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </>
              )}
            </button>
          </>
        )}

        {mode === 'forgot' && (
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className="text-xs text-[#8E9A92] hover:text-[#F5F5F0]"
            >
              ← Back to Sign In
            </button>
          </div>
        )}

        {/* Demo Mode Button */}
        <div className="mt-6 pt-5 border-t border-white/8 text-center space-y-2">
          <p className="text-[11px] text-[#8E9A92]">
            Want to test without creating an account?
          </p>
          <button
            type="button"
            onClick={handleDemoMode}
            className="w-full py-2.5 px-4 rounded-2xl bg-white/6 hover:bg-white/10 text-xs font-semibold text-[#F5F5F0] border border-white/10 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#42D392]" />
            <span>Launch Live Demo Mode</span>
          </button>
        </div>
      </div>
    </div>
  );
};
