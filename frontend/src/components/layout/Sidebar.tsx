import React from 'react';
import {
  LayoutDashboard,
  ArrowLeftRight,
  PieChart,
  Target,
  WalletCards,
  CalendarClock,
  Sparkles,
  SlidersHorizontal,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';

export const Sidebar: React.FC = () => {
  const { activeTab, setActiveTab, settings } = useFinance();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
    { id: 'budgets', label: 'Budgets', icon: PieChart },
    { id: 'goals', label: 'Savings Goals', icon: Target },
    { id: 'accounts', label: 'Accounts', icon: WalletCards },
    { id: 'bills', label: 'Upcoming Bills', icon: CalendarClock },
    { id: 'insights', label: 'Insights', icon: Sparkles },
    { id: 'settings', label: 'Settings', icon: SlidersHorizontal },
  ];

  return (
    <aside className="hidden lg:flex flex-col w-64 shrink-0 h-screen sticky top-0 bg-[#0e1310]/80 backdrop-blur-2xl border-r border-white/8 p-4 z-30 select-none">
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-3 py-3 mb-6">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#1b4332] via-[#2d6a4f] to-[#42D392] flex items-center justify-center shadow-[0_4px_20px_rgba(66,211,146,0.35)] border border-white/25">
          {/* Custom geometric liquid wealth prism */}
          <svg
            className="w-5 h-5 text-[#0c100e]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polygon points="12 2 2 7 12 12 22 7 12 2" />
            <polyline points="2 17 12 22 22 17" />
            <polyline points="2 12 12 17 22 12" />
          </svg>
        </div>
        <div>
          <span className="font-editorial font-bold text-base tracking-tight text-[#F5F5F0] block leading-none">
            Finance Companion
          </span>
          <span className="text-[10px] tracking-wider uppercase text-[#8E9A92] mt-1 block font-medium">
            Executive Wealth OS
          </span>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 space-y-1.5 overflow-y-auto pr-1">
        <div className="text-[10px] font-semibold tracking-wider uppercase text-[#8E9A92]/70 px-3 py-1">
          Command
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-medium transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-white/14 to-white/6 text-[#F5F5F0] border border-white/20 border-t-white/35 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.3),0_6px_20px_-4px_rgba(0,0,0,0.5)] font-semibold'
                  : 'text-[#8E9A92] hover:text-[#F5F5F0] hover:bg-white/4'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 transition-colors ${
                    isActive ? 'text-[#42D392]' : 'text-[#8E9A92]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </div>
              {isActive && (
                <div className="w-1.5 h-1.5 rounded-full bg-[#42D392] shadow-[0_0_10px_#42D392]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Inspirational Footer matching Reference Image 1 */}
      <div className="px-3 py-4 mb-2">
        <p className="text-xs font-medium text-[#8E9A92] leading-snug">
          Better decisions.
        </p>
        <p className="text-xs font-medium text-[#8E9A92] leading-snug">
          A brighter tomorrow.
        </p>
        <div className="mt-2.5 flex items-center gap-1 opacity-70">
          <svg width="24" height="8" viewBox="0 0 24 8" fill="none" className="text-[#42D392]">
            <path d="M 0 4 Q 6 0, 12 4 T 24 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <svg width="24" height="8" viewBox="0 0 24 8" fill="none" className="text-[#06B6D4]">
            <path d="M 0 4 Q 6 8, 12 4 T 24 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      {/* User Profile Capsule */}
      <div className="pt-3 border-t border-white/8">
        <div className="flex items-center gap-3 p-2.5 rounded-2xl frosted-glass-subtle">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#1e2a22] to-[#121a15] border border-white/15 flex items-center justify-center font-bold text-xs text-[#42D392] shadow-inner">
            {settings.userProfile.name
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)
              .toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold text-[#F5F5F0] truncate">
              {settings.userProfile.name}
            </div>
            <div className="text-[10px] text-[#8E9A92] truncate">
              {settings.userProfile.location || settings.userProfile.email}
            </div>
          </div>
          <button
            onClick={() => setActiveTab('settings')}
            className="p-1 text-[#8E9A92] hover:text-[#F5F5F0] transition-colors cursor-pointer"
            title="Preferences"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
