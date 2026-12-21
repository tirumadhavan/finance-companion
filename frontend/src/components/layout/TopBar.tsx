import { BrandLogo } from '../ui/BrandLogo';
import React, { useState } from 'react';
import {
  Search,
  CircleHelp,
  Bell,
  Eye,
  EyeOff,
  Plus,
  Menu,
  X,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { GlassButton } from '../ui/GlassButton';
import { formatCurrency, formatRelativeDate } from '../../utils/formatters';

interface TopBarProps {
  onToggleMobileMenu: () => void;
  isMobileMenuOpen: boolean;
  onOpenHelp: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  onToggleMobileMenu,
  isMobileMenuOpen,
  onOpenHelp,
}) => {
  const {
    activeTab,
    settings,
    updateSettings,
    setIsSearchOpen,
    setIsAddTxModalOpen,
    bills,
    setActiveTab,
  } = useFinance();

  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const tabLabels: Record<string, string> = {
    dashboard: 'Executive Overview',
    transactions: 'Transaction Ledger',
    budgets: 'Spending Boundaries',
    goals: 'Capital Goals',
    accounts: 'Vaults & Accounts',
    bills: 'Recurring Commitments',
    insights: 'Quantitative Telemetry',
    settings: 'Environment Preferences',
  };

  const upcomingAlerts = bills.filter((b) => !b.isPaidThisPeriod);

  return (
    <header className="sticky top-0 z-20 w-full bg-[#0c100e]/75 backdrop-blur-2xl border-b border-white/8 px-4 lg:px-8 py-3.5 select-none">
      <div className="flex items-center justify-between gap-4">
        {/* Left: Mobile hamburger + Breadcrumb */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleMobileMenu}
            className="lg:hidden p-2 text-[#8E9A92] hover:text-[#F5F5F0] hover:bg-white/6 rounded-xl transition-colors"
            aria-label="Toggle navigation menu"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <BrandLogo size={30} className="lg:hidden" />
          <div>
            <div className="text-[11px] text-[#8E9A92] hidden sm:flex items-center gap-1.5 font-medium">
              <span>Finance Companion</span>
              <span className="text-[#8E9A92]/40">/</span>
              <span className="text-[#8E9A92]">{settings.userProfile.name}</span>
            </div>
            <h1 className="text-sm sm:text-base font-semibold text-[#F5F5F0] tracking-tight">
              {tabLabels[activeTab] || 'Overview'}
            </h1>
          </div>
        </div>

        {/* Center / Right: Liquid Capsule Search, Privacy Toggle, Notifications, Primary Action */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Quick search input trigger (Reference 1 & 3 capsule search) */}
          <button
            onClick={() => setIsSearchOpen(true)}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-full liquid-track text-xs text-[#8E9A92] hover:text-[#F5F5F0] transition-colors cursor-pointer group"
          >
            <Search className="w-3.5 h-3.5 group-hover:text-[#42D392] transition-colors" />
            <span className="hidden md:inline">Search anything...</span>
            <kbd className="hidden md:inline-block px-1.5 py-0.5 text-[10px] bg-white/6 rounded text-[#8E9A92] border border-white/10 font-mono">
              ⌘K
            </kbd>
          </button>

          <button type="button" onClick={onOpenHelp} aria-label="Help and walkthrough" title="Help and walkthrough"
            className="flex shrink-0 items-center gap-1.5 rounded-full p-2 text-xs text-[#b4beb3] hover:bg-white/6 hover:text-white focus-visible:outline-2 focus-visible:outline-[#def996]">
            <CircleHelp size={16} aria-hidden="true" /> <span className="hidden lg:inline">Help</span>
          </button>

          {/* Privacy Toggle */}
          <button
            onClick={() => updateSettings({ privacyMode: !settings.privacyMode })}
            className="p-2 rounded-full text-[#8E9A92] hover:text-[#F5F5F0] hover:bg-white/6 transition-colors cursor-pointer"
            title={settings.privacyMode ? 'Reveal monetary amounts' : 'Mask balances (Privacy Mode)'}
          >
            {settings.privacyMode ? (
              <EyeOff className="w-4 h-4 text-[#E5A84B]" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>

          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              className="relative p-2 rounded-full text-[#8E9A92] hover:text-[#F5F5F0] hover:bg-white/6 transition-colors cursor-pointer"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {upcomingAlerts.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#E5A84B] shadow-[0_0_8px_#E5A84B]" />
              )}
            </button>

            {isNotifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-3xl frosted-glass-elevated border border-white/15 p-4 z-40 animate-in fade-in zoom-in-95">
                <div className="flex items-center justify-between pb-3 border-b border-white/8">
                  <span className="text-xs font-semibold text-[#F5F5F0]">
                    Payment Reminders
                  </span>
                  <span className="text-[10px] text-[#8E9A92]">
                    {upcomingAlerts.length} upcoming
                  </span>
                </div>

                <div className="py-2 space-y-2 max-h-60 overflow-y-auto">
                  {upcomingAlerts.length === 0 ? (
                    <div className="text-center py-4 text-xs text-[#8E9A92]">
                      All upcoming bills are settled.
                    </div>
                  ) : (
                    upcomingAlerts.slice(0, 4).map((bill) => (
                      <div
                        key={bill.id}
                        onClick={() => {
                          setActiveTab('bills');
                          setIsNotifOpen(false);
                        }}
                        className="p-2.5 rounded-2xl bg-white/4 hover:bg-white/8 transition-colors cursor-pointer text-xs"
                      >
                        <div className="flex items-center justify-between font-medium text-[#F5F5F0]">
                          <span className="truncate">{bill.title}</span>
                          <span className="tabular-nums font-semibold text-[#E5A84B]">
                            {formatCurrency(bill.amount, settings.currency, settings.privacyMode)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-[#8E9A92] mt-1">
                          <span>Due {formatRelativeDate(bill.dueDate)}</span>
                          <span className="text-[#42D392] font-medium">Settle →</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="pt-2 border-t border-white/8">
                  <button
                    onClick={() => {
                      setActiveTab('bills');
                      setIsNotifOpen(false);
                    }}
                    className="w-full text-center text-[11px] text-[#8E9A92] hover:text-[#42D392] transition-colors py-1"
                  >
                    View all commitments
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* User Profile Avatar matching Reference Image 1 */}
          <button
            onClick={() => setActiveTab('settings')}
            className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#1b4332] to-[#42D392] border border-white/25 flex items-center justify-center font-bold text-xs text-[#0c100e] shadow-sm hover:scale-105 transition-transform cursor-pointer"
            title="User Profile"
          >
            {settings.userProfile.name.charAt(0)}
          </button>

          {/* Liquid Primary Action */}
          <GlassButton
            variant="primary"
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setIsAddTxModalOpen(true)}
          >
            Record Entry
          </GlassButton>
        </div>
      </div>
    </header>
  );
};
