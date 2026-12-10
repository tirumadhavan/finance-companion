import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

interface PasswordResetModalProps {
  onSuccess?: () => void;
}

export const PasswordResetModal: React.FC<PasswordResetModalProps> = ({ onSuccess }) => {
  const { updatePassword } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (password.length < 6) {
      setErrorMessage('New password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter.');
      return;
    }

    setIsLoading(true);

    try {
      const result = await updatePassword(password);
      if (result.error) {
        setErrorMessage(result.error);
      } else {
        setSuccessMessage(
          result.message || 'Password updated successfully! Taking you to your dashboard...'
        );
        setTimeout(() => {
          onSuccess?.();
        }, 1200);
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop — non-clickable since password reset is mandatory */}
      <div className="fixed inset-0 bg-[#080b09]/85 backdrop-blur-xl transition-opacity animate-in fade-in duration-200" />

      {/* Modal Container */}
      <div className="relative w-full max-w-md bg-[#0e1411]/95 border border-white/12 rounded-3xl p-6 sm:p-8 shadow-2xl z-10 animate-in zoom-in-95 duration-200 text-[#F5F5F0]">
        {/* Brand / Header */}
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#165a3d] to-[#42D392] flex items-center justify-center text-white shadow-lg shadow-[#42D392]/20">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-editorial text-lg font-bold tracking-tight">
              Set New Password
            </h3>
            <p className="text-[11px] text-[#8E9A92]">
              Choose a strong, secure password for your account
            </p>
          </div>
        </div>

        {/* Feedback Messages */}
        {errorMessage && (
          <div className="mb-5 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex gap-2.5 items-start animate-in fade-in duration-150">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-5 p-3 rounded-2xl bg-[#42D392]/10 border border-[#42D392]/20 text-xs text-[#42D392] flex gap-2.5 items-start animate-in fade-in duration-150">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{successMessage}</span>
          </div>
        )}

        {/* Password Reset Form */}
        {!successMessage && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#8E9A92] mb-1.5">
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8E9A92] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full pl-10 pr-10 py-2.5 bg-white/5 border border-white/10 rounded-2xl text-xs text-[#F5F5F0] placeholder-[#8E9A92]/60 focus:outline-none focus:border-[#42D392]/50 focus:bg-white/8 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8E9A92] hover:text-[#F5F5F0] transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#8E9A92] mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8E9A92] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="w-full pl-10 pr-10 py-2.5 bg-white/5 border border-white/10 rounded-2xl text-xs text-[#F5F5F0] placeholder-[#8E9A92]/60 focus:outline-none focus:border-[#42D392]/50 focus:bg-white/8 transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-2xl font-semibold text-xs text-[#0e1411] bg-gradient-to-r from-[#42D392] to-[#36b87d] hover:from-[#36b87d] hover:to-[#2da56e] disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-[#42D392]/20 flex items-center justify-center gap-2 transition-all mt-2"
            >
              {isLoading ? (
                <>
                  <span className="w-4 h-4 border-2 border-[#0e1411] border-t-transparent rounded-full animate-spin" />
                  <span>Updating Password...</span>
                </>
              ) : (
                <>
                  <span>Save New Password</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
