import React, { useState, useEffect, useMemo } from 'react';
import { Search, X, ArrowLeftRight, Wallet, CalendarClock, Target } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency } from '../../utils/formatters';

export const SearchModal: React.FC = () => {
  const {
    isSearchOpen,
    setIsSearchOpen,
    transactions,
    accounts,
    bills,
    goals,
    setActiveTab,
    settings,
  } = useFinance();

  const [term, setTerm] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(!isSearchOpen);
      }
      if (e.key === 'Escape' && isSearchOpen) {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen, setIsSearchOpen]);

  // Filter items
  const results = useMemo(() => {
    if (!term.trim()) return { txs: [], accs: [], bls: [], gls: [] };
    const q = term.toLowerCase();

    return {
      txs: transactions.filter(
        (t) =>
          t.merchant.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          (t.notes && t.notes.toLowerCase().includes(q))
      ).slice(0, 4),
      accs: accounts.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.institution.toLowerCase().includes(q)
      ),
      bls: bills.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.merchant.toLowerCase().includes(q)
      ),
      gls: goals.filter((g) => g.title.toLowerCase().includes(q)),
    };
  }, [term, transactions, accounts, bills, goals]);

  if (!isSearchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4">
      <div
        className="fixed inset-0 bg-[#060907]/80 backdrop-blur-xl"
        onClick={() => setIsSearchOpen(false)}
      />

      <div className="relative w-full max-w-xl frosted-glass-elevated rounded-3xl p-5 border border-white/18 shadow-[0_24px_60px_rgba(0,0,0,0.85)] z-10 animate-in fade-in zoom-in-95">
        <div className="flex items-center gap-3 pb-3 border-b border-white/8 px-1">
          <Search className="w-5 h-5 text-[#8E9A92]" />
          <input
            type="text"
            autoFocus
            placeholder="Search transactions, accounts, bills, goals..."
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            className="w-full bg-transparent text-sm text-[#F5F5F0] placeholder-[#8E9A92] focus:outline-none"
          />
          <button
            onClick={() => setIsSearchOpen(false)}
            className="p-1 rounded-md text-[#8E9A92] hover:text-[#F5F5F0]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="py-3 max-h-96 overflow-y-auto space-y-4">
          {!term.trim() ? (
            <div className="py-6 text-center text-xs text-[#8E9A92]">
              Type a merchant, bill, account name, or category...
            </div>
          ) : (
            <>
              {/* Transactions */}
              {results.txs.length > 0 && (
                <div>
                  <div className="text-[10px] uppercase font-semibold text-[#8E9A92] px-2 mb-1.5 flex items-center gap-1.5">
                    <ArrowLeftRight className="w-3 h-3 text-[#42D392]" />
                    <span>Transactions</span>
                  </div>
                  <div className="space-y-1">
                    {results.txs.map((tx) => (
                      <div
                        key={tx.id}
                        onClick={() => {
                          setActiveTab('transactions');
                          setIsSearchOpen(false);
                        }}
                        className="flex items-center justify-between p-2.5 rounded-2xl bg-white/4 hover:bg-white/8 cursor-pointer transition-colors text-xs"
                      >
                        <div>
                          <div className="font-medium text-[#F5F5F0]">{tx.merchant}</div>
                          <div className="text-[10px] text-[#8E9A92]">{tx.category} · {tx.date}</div>
                        </div>
                        <div
                          className={`font-semibold tabular-nums ${
                            tx.type === 'income' ? 'text-[#42D392]' : 'text-[#F5F5F0]'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatCurrency(tx.amount, settings.currency, settings.privacyMode)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Accounts */}
              {results.accs.length > 0 && (
                <div>
                  <div className="text-[10px] uppercase font-semibold text-[#8E9A92] px-2 mb-1.5 flex items-center gap-1.5">
                    <Wallet className="w-3 h-3 text-[#60A5FA]" />
                    <span>Accounts</span>
                  </div>
                  <div className="space-y-1">
                    {results.accs.map((acc) => (
                      <div
                        key={acc.id}
                        onClick={() => {
                          setActiveTab('accounts');
                          setIsSearchOpen(false);
                        }}
                        className="flex items-center justify-between p-2.5 rounded-2xl bg-white/4 hover:bg-white/8 cursor-pointer transition-colors text-xs"
                      >
                        <div>
                          <div className="font-medium text-[#F5F5F0]">{acc.name}</div>
                          <div className="text-[10px] text-[#8E9A92]">{acc.institution}</div>
                        </div>
                        <div className="font-semibold text-[#42D392] tabular-nums">
                          {formatCurrency(acc.balance, settings.currency, settings.privacyMode)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Bills */}
              {results.bls.length > 0 && (
                <div>
                  <div className="text-[10px] uppercase font-semibold text-[#8E9A92] px-2 mb-1.5 flex items-center gap-1.5">
                    <CalendarClock className="w-3 h-3 text-[#E5A84B]" />
                    <span>Upcoming Bills</span>
                  </div>
                  <div className="space-y-1">
                    {results.bls.map((b) => (
                      <div
                        key={b.id}
                        onClick={() => {
                          setActiveTab('bills');
                          setIsSearchOpen(false);
                        }}
                        className="flex items-center justify-between p-2.5 rounded-2xl bg-white/4 hover:bg-white/8 cursor-pointer transition-colors text-xs"
                      >
                        <div>
                          <div className="font-medium text-[#F5F5F0]">{b.title}</div>
                          <div className="text-[10px] text-[#8E9A92]">Due {b.dueDate}</div>
                        </div>
                        <div className="font-semibold text-[#E5A84B] tabular-nums">
                          {formatCurrency(b.amount, settings.currency, settings.privacyMode)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Goals */}
              {results.gls.length > 0 && (
                <div>
                  <div className="text-[10px] uppercase font-semibold text-[#8E9A92] px-2 mb-1.5 flex items-center gap-1.5">
                    <Target className="w-3 h-3 text-[#A78BFA]" />
                    <span>Savings Goals</span>
                  </div>
                  <div className="space-y-1">
                    {results.gls.map((g) => (
                      <div
                        key={g.id}
                        onClick={() => {
                          setActiveTab('goals');
                          setIsSearchOpen(false);
                        }}
                        className="flex items-center justify-between p-2.5 rounded-2xl bg-white/4 hover:bg-white/8 cursor-pointer transition-colors text-xs"
                      >
                        <div className="font-medium text-[#F5F5F0]">{g.title}</div>
                        <div className="font-semibold text-[#42D392] tabular-nums">
                          {formatCurrency(g.currentAmount, settings.currency, settings.privacyMode)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
