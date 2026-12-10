import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { useAuth } from '../../context/AuthContext';
import { GlassCard } from '../ui/GlassCard';
import { GlassButton } from '../ui/GlassButton';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { AtmosphericEditorialCard } from '../ui/AtmosphericEditorialCard';
import { BankConnectionModal } from '../banking/BankConnectionModal';
import {
  User,
  Shield,
  Sliders,
  Database,
  RotateCcw,
  CheckCircle2,
  Lock,
  Download,
  Bell,
  Moon,
  LogOut,
  Landmark,
  Sparkles,
  Info
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const { settings, updateSettings, resetToDemo, exportTransactionsCsv, showToast } = useFinance();
  const { user, signOut, isDemoMode, isConfigured, resetPassword } = useAuth();

  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [isBankModalOpen, setIsBankModalOpen] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);

  const handlePasswordReset = async () => {
    const targetEmail = user?.email || settings.userProfile.email;
    if (!targetEmail) return;
    setIsResettingPassword(true);
    const res = await resetPassword(targetEmail);
    setIsResettingPassword(false);
    if (res.error) {
      showToast(`Password reset error: ${res.error}`);
    } else {
      showToast(`Recovery link sent to ${targetEmail}`);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20 select-none">
      {/* Header matching Reference Image 2 */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold font-editorial text-[#F5F5F0] tracking-tight">
          Settings & Account
        </h2>
        <p className="text-xs text-[#8E9A92] mt-0.5">
          Manage your authenticated identity, preferences, and data governance.
        </p>
      </div>

      {/* Main Grid: Left Settings Cards (7 Cols) + Mountain Panel (5 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Settings Sections (7 Cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* 1. Profile / Session Section */}
          <div className="rounded-3xl frosted-glass p-5 sm:p-6 border border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs uppercase font-semibold tracking-wider text-[#8E9A92]">
                Account & Authentication
              </h3>
              <span
                className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${
                  user
                    ? 'bg-emerald-500/10 text-[#42D392] border-[#42D392]/30'
                    : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                }`}
              >
                {user ? 'Cloud Authenticated' : isDemoMode ? 'Simulated Demo Mode' : 'Guest'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#1b4332] to-[#42D392] flex items-center justify-center font-bold text-sm text-[#0c100e] shadow-md border border-white/20">
                  {user?.email
                    ? user.email.charAt(0).toUpperCase()
                    : settings.userProfile.name.split(' ').map((n) => n[0]).join('')}
                </div>
                <div>
                  <div className="text-sm font-bold text-[#F5F5F0]">
                    {user?.user_metadata?.full_name || settings.userProfile.name}
                  </div>
                  <div className="text-xs text-[#8E9A92]">
                    {user?.email || settings.userProfile.email}
                  </div>
                  <div className="text-[10px] text-[#8E9A92]/70 mt-0.5">
                    {user ? `User ID: ${user.id.slice(0, 8)}...` : 'Local memory session'}
                  </div>
                </div>
              </div>

              {user ? (
                <GlassButton
                  variant="secondary"
                  size="sm"
                  icon={<LogOut className="w-3.5 h-3.5 text-rose-400" />}
                  onClick={signOut}
                >
                  Sign Out
                </GlassButton>
              ) : (
                <GlassButton
                  variant="primary"
                  size="sm"
                  icon={<Sparkles className="w-3.5 h-3.5" />}
                  onClick={() => window.location.reload()}
                >
                  Switch Session
                </GlassButton>
              )}
            </div>
          </div>

          {/* 2. Security Section */}
          <div className="rounded-3xl frosted-glass p-5 sm:p-6 border border-white/10 space-y-3">
            <h3 className="text-xs uppercase font-semibold tracking-wider text-[#8E9A92]">
              Security & Credentials
            </h3>

            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 rounded-2xl bg-white/4 hover:bg-white/6 transition-colors">
                <div className="flex items-center gap-3">
                  <Lock className="w-4 h-4 text-[#8E9A92]" />
                  <div>
                    <span className="text-xs font-medium text-[#F5F5F0] block">Password Recovery</span>
                    <span className="text-[10px] text-[#8E9A92]">Send reset instructions to your registered email</span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isResettingPassword}
                  onClick={handlePasswordReset}
                  className="text-[11px] text-[#06B6D4] hover:underline font-semibold cursor-pointer disabled:opacity-50"
                >
                  {isResettingPassword ? 'Sending...' : 'Reset →'}
                </button>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-white/4 hover:bg-white/6 transition-colors">
                <div className="flex items-center gap-3">
                  <Shield className="w-4 h-4 text-[#10B981]" />
                  <div>
                    <span className="text-xs font-medium text-[#F5F5F0] block">Backend API Token Validation</span>
                    <span className="text-[10px] text-[#8E9A92]">Cryptographic Supabase JWKS verification on port 5000</span>
                  </div>
                </div>
                <span className="text-[11px] text-[#10B981] font-semibold">Active & Scoped</span>
              </div>
            </div>
          </div>

          {/* 3. Bank Integrations & Account Aggregator */}
          <div className="rounded-3xl frosted-glass p-5 sm:p-6 border border-white/10 space-y-4">
            <h3 className="text-xs uppercase font-semibold tracking-wider text-[#8E9A92]">
              Bank Integrations & Consent
            </h3>

            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/4 border border-white/6">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#165a3d]/30 text-[#42D392] flex items-center justify-center">
                  <Landmark className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-medium text-[#F5F5F0]">Account Aggregator (India)</div>
                  <div className="text-[10px] text-amber-300">Provider integration pending FIU approval</div>
                </div>
              </div>

              <GlassButton
                variant="secondary"
                size="sm"
                onClick={() => setIsBankModalOpen(true)}
              >
                View Consent
              </GlassButton>
            </div>
          </div>

          {/* 4. App Preferences */}
          <div className="rounded-3xl frosted-glass p-5 sm:p-6 border border-white/10 space-y-4">
            <h3 className="text-xs uppercase font-semibold tracking-wider text-[#8E9A92]">
              App Preferences
            </h3>

            <div className="space-y-4">
              {/* Theme */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Moon className="w-4 h-4 text-[#8E9A92]" />
                  <span className="text-xs font-medium text-[#F5F5F0]">Theme</span>
                </div>
                <span className="text-xs font-semibold text-[#F5F5F0] bg-white/8 px-3 py-1 rounded-full border border-white/10">
                  Dark Charcoal & Emerald
                </span>
              </div>

              {/* Currency */}
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-medium text-[#F5F5F0] block">Currency</span>
                  <span className="text-[10px] text-[#8E9A92]">Primary reporting currency</span>
                </div>
                <select
                  value={settings.currency}
                  onChange={(e) => updateSettings({ currency: e.target.value as any })}
                  className="px-3 py-1.5 rounded-2xl bg-[#141a17] border border-white/12 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#42D392] cursor-pointer"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>

              {/* Notifications Toggle */}
              <div className="flex items-center justify-between pt-2 border-t border-white/8">
                <div className="flex items-center gap-3">
                  <Bell className="w-4 h-4 text-[#8E9A92]" />
                  <span className="text-xs font-medium text-[#F5F5F0]">Notifications & Alerts</span>
                </div>
                <button
                  onClick={() => setNotificationsEnabled(!notificationsEnabled)}
                  className={`w-11 h-6 rounded-full transition-all duration-300 relative p-0.5 cursor-pointer ${
                    notificationsEnabled
                      ? 'bg-gradient-to-r from-[#10B981] to-[#06B6D4] shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                      : 'bg-white/10'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-300 ${
                      notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* 5. Data & Privacy */}
          <div className="rounded-3xl frosted-glass p-5 sm:p-6 border border-white/10 space-y-4">
            <h3 className="text-xs uppercase font-semibold tracking-wider text-[#8E9A92]">
              Data Export & Maintenance
            </h3>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-[#F5F5F0]">Export Transaction History</div>
                  <div className="text-[11px] text-[#8E9A92]">Download your verified records as a CSV file</div>
                </div>
                <GlassButton
                  variant="secondary"
                  size="sm"
                  icon={<Download className="w-3.5 h-3.5" />}
                  onClick={exportTransactionsCsv}
                >
                  Export CSV
                </GlassButton>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/8">
                <div>
                  <div className="text-xs font-medium text-[#F87171]">Reset Local Demo Data</div>
                  <div className="text-[11px] text-[#8E9A92]">Revert local benchmark sample values</div>
                </div>
                <GlassButton
                  variant="danger"
                  size="sm"
                  icon={<RotateCcw className="w-3.5 h-3.5" />}
                  onClick={() => setIsResetConfirmOpen(true)}
                >
                  Reset Demo
                </GlassButton>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Mountain Panel */}
        <div className="lg:col-span-5">
          <AtmosphericEditorialCard
            quote={`Your data.\nYour control.`}
            subtext="Complete cryptographic isolation. Your private financial telemetry remains strictly isolated to your authenticated account."
            heightClass="h-full min-h-[300px]"
          />
        </div>
      </div>

      {/* Reset Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isResetConfirmOpen}
        onClose={() => setIsResetConfirmOpen(false)}
        onConfirm={async () => {
          await resetToDemo();
          setIsResetConfirmOpen(false);
        }}
        title="Reset Local Benchmark Data?"
        description="This will restore the local demonstration records and benchmark accounts. Your cloud database records remain unaffected."
        confirmLabel="Reset Local Demo"
        variant="danger"
      />

      {/* Bank Connection Modal */}
      <BankConnectionModal
        isOpen={isBankModalOpen}
        onClose={() => setIsBankModalOpen(false)}
      />
    </div>
  );
};
