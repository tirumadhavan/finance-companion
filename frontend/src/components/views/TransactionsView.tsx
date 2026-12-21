import React, { useState, useMemo } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { TransactionImport } from './TransactionImport';
import { GlassCard } from '../ui/GlassCard';
import { GlassButton } from '../ui/GlassButton';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { AddTransactionModal } from '../modals/AddTransactionModal';
import { SpendingOverviewBarChart } from '../charts/SpendingOverviewBarChart';
import { formatCurrency, formatRelativeDate } from '../../utils/formatters';
import { Transaction } from '../../types/finance';
import {
  Search,
  Plus,
  Trash2,
  Edit2,
  Utensils,
  Briefcase,
  Zap,
  ShoppingBag,
  Film,
  Fuel,
  Download,
  Building,
} from 'lucide-react';

export const TransactionsView: React.FC = () => {
  const {
    transactions,
    accounts,
    deleteTransaction,
    settings,
  } = useFinance();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<'all' | 'income' | 'expense'>('all');
  const [selectedAccount, setSelectedAccount] = useState<string>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Category & merchant icon mapping
  const getTransactionIcon = (merchant: string, category: string, type: string) => {
    const m = merchant.toLowerCase();
    if (m.includes('zomato') || m.includes('swiggy') || category.includes('Food')) {
      return (
        <div className="w-10 h-10 rounded-full bg-[#EF4444]/15 border border-[#EF4444]/30 flex items-center justify-center text-[#EF4444] shrink-0 shadow-sm">
          <Utensils className="w-4 h-4" />
        </div>
      );
    }
    if (type === 'income' || m.includes('salary')) {
      return (
        <div className="w-10 h-10 rounded-full bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center text-[#10B981] shrink-0 shadow-sm">
          <Briefcase className="w-4 h-4" />
        </div>
      );
    }
    if (m.includes('electricity') || m.includes('bescom') || category.includes('Utilities')) {
      return (
        <div className="w-10 h-10 rounded-full bg-[#F59E0B]/15 border border-[#F59E0B]/30 flex items-center justify-center text-[#F59E0B] shrink-0 shadow-sm">
          <Zap className="w-4 h-4" />
        </div>
      );
    }
    if (m.includes('amazon') || category.includes('Shopping')) {
      return (
        <div className="w-10 h-10 rounded-full bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center text-[#8B5CF6] shrink-0 shadow-sm">
          <ShoppingBag className="w-4 h-4" />
        </div>
      );
    }
    if (m.includes('netflix') || category.includes('Entertainment')) {
      return (
        <div className="w-10 h-10 rounded-full bg-[#E11D48]/15 border border-[#E11D48]/30 flex items-center justify-center text-[#E11D48] shrink-0 shadow-sm">
          <Film className="w-4 h-4" />
        </div>
      );
    }
    if (m.includes('petrol') || m.includes('fuel') || category.includes('Transport')) {
      return (
        <div className="w-10 h-10 rounded-full bg-[#F97316]/15 border border-[#F97316]/30 flex items-center justify-center text-[#F97316] shrink-0 shadow-sm">
          <Fuel className="w-4 h-4" />
        </div>
      );
    }
    return (
      <div className="w-10 h-10 rounded-full bg-[#06B6D4]/15 border border-[#06B6D4]/30 flex items-center justify-center text-[#06B6D4] shrink-0 shadow-sm">
        <Building className="w-4 h-4" />
      </div>
    );
  };

  // Filter logic
  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchMerchant = tx.merchant.toLowerCase().includes(q);
        const matchCategory = tx.category.toLowerCase().includes(q);
        const matchNotes = tx.notes ? tx.notes.toLowerCase().includes(q) : false;
        if (!matchMerchant && !matchCategory && !matchNotes) return false;
      }

      if (selectedType !== 'all' && tx.type !== selectedType) {
        return false;
      }

      if (selectedAccount !== 'all' && tx.accountId !== selectedAccount) {
        return false;
      }

      return true;
    });
  }, [transactions, searchTerm, selectedType, selectedAccount]);

  const handleExportCSV = () => {
    const headers = ['ID', 'Date', 'Type', 'Merchant', 'Category', 'Account', 'Amount', 'Notes'];
    const rows = filteredTransactions.map((t) => {
      const acc = accounts.find((a) => a.id === t.accountId);
      return [
        t.id,
        t.date,
        t.type,
        `"${t.merchant.replace(/"/g, '""')}"`,
        `"${t.category}"`,
        `"${acc?.institution || 'Primary'}"`,
        t.amount,
        `"${(t.notes || '').replace(/"/g, '""')}"`,
      ];
    });

    const csvContent =
      'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `FinanceCompanion_Ledger_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20 select-none">
      <TransactionImport />
      {/* Header matching Reference Image 2 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold font-editorial text-[#F5F5F0] tracking-tight">
            Transactions
          </h2>
          <p className="text-xs text-[#8E9A92] mt-0.5">
            Track your income and expenses.
          </p>
        </div>

        {/* Account and Date Selectors */}
        <div className="flex items-center gap-2.5">
          <select
            value={selectedAccount}
            onChange={(e) => setSelectedAccount(e.target.value)}
            className="px-3.5 py-1.5 rounded-full bg-[#141a17] border border-white/12 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#42D392] cursor-pointer"
          >
            <option value="all">All Accounts</option>
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.institution} ({acc.name})
              </option>
            ))}
          </select>

          <div className="hidden sm:block px-3.5 py-1.5 rounded-full bg-[#141a17] border border-white/12 text-xs text-[#8E9A92]">
            Last 30 Days
          </div>

          <GlassButton
            variant="secondary"
            size="sm"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={handleExportCSV}
          >
            Export
          </GlassButton>

          <GlassButton
            variant="primary"
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => {
              setEditingTransaction(null);
              setIsAddModalOpen(true);
            }}
          >
            Add Transaction
          </GlassButton>
        </div>
      </div>

      {/* Split Layout: Ledger (7 Cols) + Spending Overview (5 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Ledger */}
        <div className="lg:col-span-7 space-y-4">
          {/* Search Bar + Filter Pills */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8E9A92] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search transactions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl liquid-input text-xs text-[#F5F5F0] placeholder-[#8E9A92]/60 focus:outline-none"
              />
            </div>

            {/* Filter Pills matching Reference 1 & 2 */}
            <div className="flex items-center gap-1.5 p-1 liquid-track text-xs w-fit">
              <button
                onClick={() => setSelectedType('all')}
                className={`px-4 py-1.5 rounded-full font-medium transition-all duration-200 cursor-pointer ${
                  selectedType === 'all'
                    ? 'bg-[#10B981] text-[#0c100e] font-bold shadow-sm'
                    : 'text-[#8E9A92] hover:text-[#F5F5F0]'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setSelectedType('income')}
                className={`px-4 py-1.5 rounded-full font-medium transition-all duration-200 cursor-pointer ${
                  selectedType === 'income'
                    ? 'bg-[#10B981] text-[#0c100e] font-bold shadow-sm'
                    : 'text-[#8E9A92] hover:text-[#F5F5F0]'
                }`}
              >
                Income
              </button>
              <button
                onClick={() => setSelectedType('expense')}
                className={`px-4 py-1.5 rounded-full font-medium transition-all duration-200 cursor-pointer ${
                  selectedType === 'expense'
                    ? 'bg-[#10B981] text-[#0c100e] font-bold shadow-sm'
                    : 'text-[#8E9A92] hover:text-[#F5F5F0]'
                }`}
              >
                Expenses
              </button>
            </div>
          </div>

          {/* Transactions List */}
          <div className="space-y-2.5">
            {filteredTransactions.length === 0 ? (
              <div className="py-16 text-center text-xs text-[#8E9A92] rounded-3xl frosted-glass border border-white/8 space-y-2">
                <p>No transactions match your search or filters.</p>
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedType('all');
                    setSelectedAccount('all');
                  }}
                  className="text-xs text-[#42D392] hover:underline font-medium"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              filteredTransactions.map((tx) => {
                const isIncome = tx.type === 'income';
                const icon = getTransactionIcon(tx.merchant, tx.category, tx.type);

                return (
                  <div
                    key={tx.id}
                    className="rounded-2xl p-3.5 sm:p-4 frosted-glass border border-white/8 hover:border-white/16 transition-all duration-200 flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {icon}
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-[#F5F5F0] truncate group-hover:text-[#42D392] transition-colors">
                          {tx.merchant}
                        </div>
                        <div className="text-[11px] text-[#8E9A92] truncate">
                          {tx.category}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div
                          className={`text-xs sm:text-sm font-bold tabular-nums ${
                            isIncome ? 'text-[#10B981]' : 'text-[#F5F5F0]'
                          }`}
                        >
                          {isIncome ? '+ ' : '- '}
                          {formatCurrency(tx.amount, settings.currency, settings.privacyMode)}
                        </div>
                        <div className="text-[10px] text-[#8E9A92] mt-0.5">
                          {formatRelativeDate(tx.date)}
                        </div>
                      </div>

                      {/* Action buttons on hover */}
                      <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity pl-1">
                        <button
                          onClick={() => {
                            setEditingTransaction(tx);
                            setIsAddModalOpen(true);
                          }}
                          className="p-1 text-[#8E9A92] hover:text-[#42D392] transition-colors"
                          title="Edit transaction"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeletingId(tx.id)}
                          className="p-1 text-[#8E9A92] hover:text-[#F87171] transition-colors"
                          title="Delete transaction"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Side: Spending Overview Bar Chart */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl frosted-glass p-6 sm:p-7 border border-white/10 sticky top-24">
            <SpendingOverviewBarChart
              currency={settings.currency}
              privacyMode={settings.privacyMode}
              transactions={transactions}
            />
          </div>
        </div>
      </div>

      {/* Add / Edit Transaction Modal */}
      <AddTransactionModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingTransaction(null);
        }}
        editingTransaction={editingTransaction}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deletingId}
        onClose={() => setDeletingId(null)}
        onConfirm={() => {
          if (deletingId) {
            deleteTransaction(deletingId);
            setDeletingId(null);
          }
        }}
        title="Remove Transaction Entry"
        description="Are you sure you want to delete this transaction from the ledger? The associated account balance will be restored automatically."
        confirmLabel="Delete Entry"
        variant="danger"
      />
    </div>
  );
};
