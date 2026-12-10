import React, { useState, useMemo } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { GlassCard } from '../ui/GlassCard';
import { GlassButton } from '../ui/GlassButton';
import { Modal } from '../ui/Modal';
import { AddAccountModal } from '../modals/AddAccountModal';
import { BankConnectionModal } from '../banking/BankConnectionModal';
import { AtmosphericEditorialCard } from '../ui/AtmosphericEditorialCard';
import { formatCurrency } from '../../utils/formatters';
import { Account, AccountType } from '../../types/finance';
import {
  Wallet,
  Building2,
  CreditCard,
  Plus,
  Search,
  MoreVertical,
  ArrowRightLeft,
  Trash2,
  CheckCircle2,
  Landmark,
} from 'lucide-react';

export const AccountsView: React.FC = () => {
  const { accounts, summary, settings, addTransaction, addAccount, deleteAccount, transferFunds } = useFinance();

  const [searchQuery, setSearchQuery] = useState('');
  const [isAddAccountOpen, setIsAddAccountOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isBankModalOpen, setIsBankModalOpen] = useState(false);
  const [fromAccountId, setFromAccountId] = useState(accounts[0]?.id || '');
  const [toAccountId, setToAccountId] = useState(accounts[1]?.id || '');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferError, setTransferError] = useState('');
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // Filtered accounts
  const filteredAccounts = useMemo(() => {
    if (!searchQuery.trim()) return accounts;
    const q = searchQuery.toLowerCase();
    return accounts.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.institution.toLowerCase().includes(q) ||
        a.type.toLowerCase().includes(q) ||
        a.mask.includes(q)
    );
  }, [accounts, searchQuery]);

  // Account type summary distribution for the Donut
  const typeBreakdown = useMemo(() => {
    let savings = 0;
    let current = 0;
    let other = 0;

    for (const acc of accounts) {
      if (acc.type === 'savings') savings += acc.balance;
      else if (acc.type === 'checking') current += acc.balance;
      else other += acc.balance;
    }

    const total = savings + current + other || 1;
    return [
      { label: 'Savings', percentage: Math.round((savings / total) * 100), color: '#06B6D4' },
      { label: 'Current', percentage: Math.round((current / total) * 100), color: '#10B981' },
      { label: 'Other', percentage: Math.max(0, 100 - Math.round((savings / total) * 100) - Math.round((current / total) * 100)), color: '#3B82F6' },
    ];
  }, [accounts]);

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(transferAmount);
    if (isNaN(amount) || amount <= 0) {
      setTransferError('Please enter a valid positive transfer amount.');
      return;
    }
    if (fromAccountId === toAccountId) {
      setTransferError('Origin and destination vaults must be distinct.');
      return;
    }

    const fromAcc = accounts.find((a) => a.id === fromAccountId);
    const toAcc = accounts.find((a) => a.id === toAccountId);
    if (!fromAcc || !toAcc) return;

    if (fromAcc.balance < amount) {
      setTransferError(`Insufficient funds in ${fromAcc.name}.`);
      return;
    }

    try {
      await transferFunds(
        fromAccountId,
        toAccountId,
        amount,
        `Transfer: ${fromAcc.institution || fromAcc.name} → ${toAcc.institution || toAcc.name}`
      );
      setTransferAmount('');
      setTransferError('');
      setIsTransferModalOpen(false);
    } catch (err: unknown) {
      setTransferError(err instanceof Error ? err.message : 'Transfer failed');
    }
  };

  const getBankBadgeStyle = (name: string, institution: string) => {
    const text = (name + institution).toLowerCase();
    if (text.includes('hdfc')) return { bg: 'bg-[#004C8F]', text: 'HDFC', circle: 'bg-[#ED232A]' };
    if (text.includes('icici')) return { bg: 'bg-[#B02A30]', text: 'ICICI', circle: 'bg-[#F58220]' };
    if (text.includes('axis')) return { bg: 'bg-[#861F41]', text: 'AXIS', circle: 'bg-[#97144D]' };
    if (text.includes('sbi')) return { bg: 'bg-[#0082C6]', text: 'SBI', circle: 'bg-[#2995D4]' };
    return { bg: 'bg-[#1e2924]', text: 'BANK', circle: 'bg-[#42D392]' };
  };

  const totalBalance = summary.totalNetWorth;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20 select-none">
      {/* Header matching Reference Image 2 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold font-editorial text-[#F5F5F0] tracking-tight">
            Accounts
          </h2>
          <p className="text-xs text-[#8E9A92] mt-0.5">
            Manage your bank accounts and balances
          </p>
        </div>

        <div className="flex items-center gap-3">
          <GlassButton
            variant="secondary"
            size="sm"
            icon={<Landmark className="w-3.5 h-3.5 text-[#42D392]" />}
            onClick={() => setIsBankModalOpen(true)}
          >
            Bank Sync
          </GlassButton>
          <GlassButton
            variant="secondary"
            size="sm"
            icon={<ArrowRightLeft className="w-3.5 h-3.5 text-[#06B6D4]" />}
            onClick={() => setIsTransferModalOpen(true)}
          >
            Transfer Money
          </GlassButton>
          <GlassButton
            variant="primary"
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setIsAddAccountOpen(true)}
          >
            Add Account
          </GlassButton>
        </div>
      </div>

      {/* Main Grid: Left (7 Cols) + Right (5 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Total Balance Hero + Search + Account Cards */}
        <div className="lg:col-span-7 space-y-5">
          {/* Total Balance Card */}
          <div className="rounded-3xl frosted-glass-elevated p-6 sm:p-7 border border-white/12 shadow-[0_16px_40px_rgba(0,0,0,0.5)]">
            <span className="text-xs uppercase font-semibold tracking-wider text-[#8E9A92] block">
              Total Balance
            </span>
            <div className="flex items-baseline gap-3 mt-1.5">
              <span className="text-3xl sm:text-4xl font-extrabold font-editorial text-[#F5F5F0] tracking-tight tabular-nums">
                {formatCurrency(totalBalance, settings.currency, settings.privacyMode)}
              </span>
              {/* Hardcoded % badge removed — no real comparative data available yet */}
            </div>
          </div>

          {/* Search accounts input */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#8E9A92] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search accounts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl liquid-input text-xs text-[#F5F5F0] placeholder-[#8E9A92]/60 focus:outline-none"
            />
          </div>

          {/* Account Cards List matching Reference Image 2 */}
          <div className="space-y-3">
            {filteredAccounts.map((acc) => {
              const badge = getBankBadgeStyle(acc.name, acc.institution);

              return (
                <div
                  key={acc.id}
                  className="rounded-2xl p-4 sm:p-5 frosted-glass border border-white/8 hover:border-white/20 transition-all duration-200 flex items-center justify-between gap-4 group relative"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {/* Bank Icon Badge */}
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs text-white shrink-0 shadow-md ${badge.circle}`}
                    >
                      {badge.text.charAt(0)}
                    </div>

                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#F5F5F0] truncate flex items-center gap-2">
                        <span>{acc.institution}</span>
                        <span className="text-[10px] text-[#8E9A92] font-mono">•••• {acc.mask}</span>
                      </div>
                      <div className="text-xs text-[#8E9A92] capitalize">
                        {acc.type} Account
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <span className="text-sm sm:text-base font-bold font-editorial text-[#F5F5F0] tabular-nums block">
                        {formatCurrency(acc.balance, settings.currency, settings.privacyMode)}
                      </span>
                    </div>

                    {/* Options Menu Trigger */}
                    <div className="relative">
                      <button
                        onClick={() => setActiveMenuId(activeMenuId === acc.id ? null : acc.id)}
                        className="p-1.5 rounded-xl text-[#8E9A92] hover:text-[#F5F5F0] hover:bg-white/8 transition-colors cursor-pointer"
                        title="Account options"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {activeMenuId === acc.id && (
                        <div className="absolute right-0 mt-2 w-36 rounded-2xl frosted-glass-elevated border border-white/15 p-1.5 z-30 shadow-2xl animate-in fade-in zoom-in-95">
                          <button
                            onClick={() => {
                              setFromAccountId(acc.id);
                              setIsTransferModalOpen(true);
                              setActiveMenuId(null);
                            }}
                            className="w-full text-left px-3 py-1.5 rounded-xl text-xs text-[#F5F5F0] hover:bg-white/10 flex items-center gap-2 transition-colors cursor-pointer"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5 text-[#06B6D4]" />
                            <span>Transfer</span>
                          </button>
                          {accounts.length > 1 && (
                            <button
                              onClick={() => {
                                deleteAccount(acc.id);
                                setActiveMenuId(null);
                              }}
                              className="w-full text-left px-3 py-1.5 rounded-xl text-xs text-[#F87171] hover:bg-[#F87171]/10 flex items-center gap-2 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Account Summary Donut + Atmospheric Mountain Card */}
        <div className="lg:col-span-5 space-y-6">
          {/* Account Summary Card */}
          <div className="rounded-3xl frosted-glass p-6 sm:p-7 border border-white/10 flex flex-col justify-between">
            <h3 className="text-sm font-bold text-[#F5F5F0] tracking-tight mb-4">
              Account Summary
            </h3>

            {/* Circular Ring Geometry */}
            <div className="flex items-center justify-between gap-4 py-2">
              <div className="relative w-[130px] h-[130px] shrink-0 flex items-center justify-center">
                <svg width="130" height="130" viewBox="0 0 130 130" className="transform -rotate-90">
                  <circle
                    cx="65"
                    cy="65"
                    r="52"
                    stroke="rgba(255, 255, 255, 0.06)"
                    strokeWidth="14"
                    fill="transparent"
                  />
                  {typeBreakdown.map((item, i) => {
                    const radius = 52;
                    const circ = 2 * Math.PI * radius;
                    const prevPercent = typeBreakdown
                      .slice(0, i)
                      .reduce((sum, curr) => sum + curr.percentage, 0);
                    const strokeDasharray = `${(item.percentage / 100) * circ} ${circ}`;
                    const strokeDashoffset = -((prevPercent / 100) * circ);

                    return (
                      <circle
                        key={item.label}
                        cx="65"
                        cy="65"
                        r={radius}
                        stroke={item.color}
                        strokeWidth="14"
                        strokeDasharray={strokeDasharray}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                        fill="transparent"
                        className="transition-all duration-300"
                      />
                    );
                  })}
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] text-[#8E9A92] uppercase font-semibold">Vaults</span>
                  <span className="text-lg font-bold font-editorial text-[#F5F5F0] tabular-nums">
                    {accounts.length}
                  </span>
                </div>
              </div>

              {/* Legend List */}
              <div className="space-y-2 flex-1">
                {typeBreakdown.map((item) => (
                  <div key={item.label} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-[#8E9A92]">{item.label}</span>
                    </div>
                    <span className="text-[#F5F5F0] font-semibold tabular-nums">
                      {item.percentage}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Total Accounts pill counter */}
            <div className="pt-4 border-t border-white/8 mt-4 flex items-center justify-between text-xs text-[#8E9A92]">
              <span>Total Accounts</span>
              <span className="font-bold text-[#F5F5F0] tabular-nums text-sm">
                {accounts.length}
              </span>
            </div>
          </div>

          {/* Mountain Card matching Reference Image 2: "Your money, your goals." */}
          <AtmosphericEditorialCard
            quote={`Your money,\nyour goals.`}
            subtext="Consolidated wealth tracking across all institutional accounts."
            heightClass="min-h-[220px]"
          />
        </div>
      </div>

      {/* Add Account Modal */}
      <AddAccountModal
        isOpen={isAddAccountOpen}
        onClose={() => setIsAddAccountOpen(false)}
        onAddAccount={(acc) => addAccount(acc)}
      />

      {/* Transfer Funds Modal */}
      <Modal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        title="Transfer Funds Between Vaults"
        subtitle="Simulate internal liquidity rebalancing"
        maxWidth="sm"
      >
        <form onSubmit={handleTransferSubmit} className="space-y-4">
          {transferError && (
            <div className="p-3 rounded-2xl bg-[#F87171]/15 border border-[#F87171]/30 text-xs text-[#F87171]">
              {transferError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1.5">
              From Origin Account
            </label>
            <select
              value={fromAccountId}
              onChange={(e) => setFromAccountId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#141a17] border border-white/12 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#42D392]"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.institution} - {acc.name} ({formatCurrency(acc.balance, settings.currency, settings.privacyMode)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1.5">
              To Destination Account
            </label>
            <select
              value={toAccountId}
              onChange={(e) => setToAccountId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#141a17] border border-white/12 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#42D392]"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.institution} - {acc.name} ({formatCurrency(acc.balance, settings.currency, settings.privacyMode)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1.5">
              Amount (₹)
            </label>
            <input
              type="number"
              step="100"
              required
              placeholder="e.g. 25000"
              value={transferAmount}
              onChange={(e) => setTransferAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl liquid-input text-xs text-[#F5F5F0] font-mono tabular-nums focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/8">
            <GlassButton
              variant="ghost"
              type="button"
              onClick={() => setIsTransferModalOpen(false)}
            >
              Cancel
            </GlassButton>
            <GlassButton variant="primary" type="submit">
              Execute Transfer
            </GlassButton>
          </div>
        </form>
      </Modal>

      <BankConnectionModal
        isOpen={isBankModalOpen}
        onClose={() => setIsBankModalOpen(false)}
      />
    </div>
  );
};
