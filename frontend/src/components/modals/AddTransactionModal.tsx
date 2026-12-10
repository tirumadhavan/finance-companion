import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { GlassButton } from '../ui/GlassButton';
import { useFinance } from '../../context/FinanceContext';
import { Transaction, TransactionCategory, TransactionType } from '../../types/finance';

interface AddTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingTransaction?: Transaction | null;
}

const CATEGORIES: TransactionCategory[] = [
  'Housing & Rent',
  'Food & Dining',
  'Tech, Cloud & Tools',
  'Shopping & Lifestyle',
  'Transportation',
  'Utilities & Services',
  'Health & Fitness',
  'Education & Books',
  'Salary & Earnings',
  'Investments & Returns',
  'Savings & Transfers',
  'Other',
];

export const AddTransactionModal: React.FC<AddTransactionModalProps> = ({
  isOpen,
  onClose,
  editingTransaction,
}) => {
  const { accounts, addTransaction, updateTransaction } = useFinance();

  const [type, setType] = useState<TransactionType>('expense');
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<TransactionCategory>('Food & Dining');
  const [accountId, setAccountId] = useState(accounts[0]?.id || '');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (editingTransaction) {
      setType(editingTransaction.type);
      setMerchant(editingTransaction.merchant);
      setAmount(editingTransaction.amount.toString());
      setCategory(editingTransaction.category);
      setAccountId(editingTransaction.accountId);
      setDate(editingTransaction.date);
      setNotes(editingTransaction.notes || '');
    } else {
      setType('expense');
      setMerchant('');
      setAmount('');
      setCategory('Food & Dining');
      setAccountId(accounts[0]?.id || '');
      setDate(new Date().toISOString().split('T')[0]);
      setNotes('');
    }
    setError('');
  }, [editingTransaction, isOpen, accounts]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!merchant.trim()) {
      setError('Please provide a merchant or description.');
      return;
    }
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid positive monetary amount.');
      return;
    }
    if (!accountId) {
      setError('Please select an account.');
      return;
    }

    if (editingTransaction) {
      await updateTransaction(editingTransaction.id, {
        type,
        merchant: merchant.trim(),
        amount: numAmount,
        category,
        accountId,
        date,
        notes: notes.trim(),
      });
    } else {
      await addTransaction({
        type,
        merchant: merchant.trim(),
        amount: numAmount,
        category,
        accountId,
        date,
        status: 'cleared',
        notes: notes.trim(),
      });
    }

    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingTransaction ? 'Edit Transaction' : 'Record Transaction'}
      subtitle="Sample personal ledger record"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-[#F87171]/15 border border-[#F87171]/30 text-xs text-[#F87171]">
            {error}
          </div>
        )}

        {/* Type toggle */}
        <div className="flex p-1 rounded-xl bg-white/5 border border-white/8">
          {(['expense', 'income', 'transfer'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setType(t);
                if (t === 'income' && category === 'Food & Dining') {
                  setCategory('Salary & Earnings');
                }
              }}
              className={`flex-1 py-1.5 text-xs font-semibold capitalize rounded-lg transition-all ${
                type === t
                  ? t === 'income'
                    ? 'bg-[#42D392] text-[#101311] shadow-sm'
                    : t === 'expense'
                    ? 'bg-[#F87171] text-[#101311] shadow-sm'
                    : 'bg-[#60A5FA] text-[#101311] shadow-sm'
                  : 'text-[#8E9A92] hover:text-[#F5F5F0]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Merchant & Amount */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1">
              Description / Merchant
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Swiggy, AWS, Rent, Salary"
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-sm text-[#F5F5F0] placeholder-[#8E9A92]/60 focus:outline-none focus:border-[#42D392]/60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1">
              Amount (₹)
            </label>
            <input
              type="number"
              step="0.01"
              required
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-sm text-[#F5F5F0] font-mono tabular-nums focus:outline-none focus:border-[#42D392]/60"
            />
          </div>
        </div>

        {/* Category & Account */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TransactionCategory)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#171B19] border border-white/10 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#42D392]/60"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1">
              Account
            </label>
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#171B19] border border-white/10 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#42D392]/60"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({acc.institution})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date & Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#171B19] border border-white/10 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#42D392]/60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1">
              Notes (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Reference code, tax invoice"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-[#F5F5F0] placeholder-[#8E9A92]/60 focus:outline-none focus:border-[#42D392]/60"
            />
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/8">
          <GlassButton variant="ghost" type="button" onClick={onClose}>
            Cancel
          </GlassButton>
          <GlassButton variant="primary" type="submit">
            {editingTransaction ? 'Save Changes' : 'Record Transaction'}
          </GlassButton>
        </div>
      </form>
    </Modal>
  );
};
