import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { GlassButton } from '../ui/GlassButton';
import { useFinance } from '../../context/FinanceContext';
import { Budget, TransactionCategory } from '../../types/finance';

interface AddBudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingBudget?: Budget | null;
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
  'Investments & Returns',
  'Other',
];

export const AddBudgetModal: React.FC<AddBudgetModalProps> = ({
  isOpen,
  onClose,
  editingBudget,
}) => {
  const { addBudget, updateBudget, budgets } = useFinance();
  const [category, setCategory] = useState<TransactionCategory>('Food & Dining');
  const [monthlyLimit, setMonthlyLimit] = useState('');
  const [alertThreshold, setAlertThreshold] = useState('0.85');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (editingBudget) {
      setCategory(editingBudget.category);
      setMonthlyLimit(editingBudget.monthlyLimit.toString());
      setAlertThreshold(editingBudget.alertThreshold.toString());
      setNotes(editingBudget.notes || '');
    } else {
      setCategory('Food & Dining');
      setMonthlyLimit('');
      setAlertThreshold('0.85');
      setNotes('');
    }
  }, [editingBudget, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const limit = parseFloat(monthlyLimit);
    const threshold = parseFloat(alertThreshold);
    if (isNaN(limit) || limit <= 0) return;

    if (editingBudget) {
      await updateBudget(editingBudget.id, {
        monthlyLimit: limit,
        alertThreshold: threshold,
        notes: notes.trim(),
      });
    } else {
      await addBudget({
        category,
        monthlyLimit: limit,
        alertThreshold: threshold,
        notes: notes.trim(),
      });
    }

    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingBudget ? 'Adjust Budget Limit' : 'Set Category Budget'}
      subtitle="Monthly spending threshold & pacing"
      maxWidth="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#8E9A92] mb-1">
            Category
          </label>
          <select
            disabled={!!editingBudget}
            value={category}
            onChange={(e) => setCategory(e.target.value as TransactionCategory)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#171B19] border border-white/10 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#42D392]"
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
            Monthly Cap (₹)
          </label>
          <input
            type="number"
            step="1000"
            required
            placeholder="e.g. 35000"
            value={monthlyLimit}
            onChange={(e) => setMonthlyLimit(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-[#F5F5F0] font-mono tabular-nums focus:outline-none focus:border-[#42D392]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#8E9A92] mb-1">
            Early Alert Warning Threshold
          </label>
          <select
            value={alertThreshold}
            onChange={(e) => setAlertThreshold(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#171B19] border border-white/10 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#42D392]"
          >
            <option value="0.75">Warn at 75% utilized</option>
            <option value="0.85">Warn at 85% utilized (Recommended)</option>
            <option value="0.95">Warn at 95% utilized</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#8E9A92] mb-1">
            Notes / Guidance (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. Cap dining out on weekdays"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-[#F5F5F0] placeholder-[#8E9A92]/60 focus:outline-none focus:border-[#42D392]"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/8">
          <GlassButton variant="ghost" type="button" onClick={onClose}>
            Cancel
          </GlassButton>
          <GlassButton variant="primary" type="submit">
            {editingBudget ? 'Save Limit' : 'Create Budget'}
          </GlassButton>
        </div>
      </form>
    </Modal>
  );
};
