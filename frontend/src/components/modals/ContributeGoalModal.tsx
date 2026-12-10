import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { GlassButton } from '../ui/GlassButton';
import { useFinance } from '../../context/FinanceContext';
import { SavingsGoal } from '../../types/finance';
import { formatCurrency } from '../../utils/formatters';

interface ContributeGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  goal: SavingsGoal | null;
}

export const ContributeGoalModal: React.FC<ContributeGoalModalProps> = ({
  isOpen,
  onClose,
  goal,
}) => {
  const { accounts, contributeToGoal, settings } = useFinance();
  const [amount, setAmount] = useState('');
  const [sourceAccountId, setSourceAccountId] = useState(accounts[0]?.id || '');
  const [error, setError] = useState('');

  if (!goal) return null;

  const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (isNaN(num) || num <= 0) {
      setError('Please specify a positive contribution amount.');
      return;
    }

    const sourceAcc = accounts.find((a) => a.id === sourceAccountId);
    if (!sourceAcc) {
      setError('Please select a valid funding account.');
      return;
    }

    if (sourceAcc.balance < num) {
      setError(`Insufficient balance in ${sourceAcc.name} (${formatCurrency(sourceAcc.balance, settings.currency)} available).`);
      return;
    }

    await contributeToGoal(goal.id, num, sourceAccountId);
    setAmount('');
    setError('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Deposit to Goal"
      subtitle={`Funding ${goal.title}`}
      maxWidth="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-[#F87171]/15 border border-[#F87171]/30 text-xs text-[#F87171]">
            {error}
          </div>
        )}

        <div className="p-3.5 rounded-xl bg-white/4 border border-white/6 text-xs space-y-1.5">
          <div className="flex justify-between text-[#8E9A92]">
            <span>Current Progress:</span>
            <span className="font-semibold text-[#F5F5F0] tabular-nums">
              {formatCurrency(goal.currentAmount, settings.currency, settings.privacyMode)} of{' '}
              {formatCurrency(goal.targetAmount, settings.currency, settings.privacyMode)}
            </span>
          </div>
          <div className="flex justify-between text-[#8E9A92]">
            <span>Remaining Target:</span>
            <span className="font-semibold text-[#42D392] tabular-nums">
              {formatCurrency(remaining, settings.currency, settings.privacyMode)}
            </span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#8E9A92] mb-1">
            Deposit Amount (₹)
          </label>
          <input
            type="number"
            step="100"
            required
            placeholder="e.g. 25000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-[#F5F5F0] font-mono tabular-nums focus:outline-none focus:border-[#42D392]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#8E9A92] mb-1">
            Source Funding Account
          </label>
          <select
            value={sourceAccountId}
            onChange={(e) => setSourceAccountId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#171B19] border border-white/10 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#42D392]"
          >
            {accounts
              .filter((a) => a.type !== 'credit')
              .map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} — {formatCurrency(acc.balance, settings.currency, settings.privacyMode)}
                </option>
              ))}
          </select>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/8">
          <GlassButton variant="ghost" type="button" onClick={onClose}>
            Cancel
          </GlassButton>
          <GlassButton variant="primary" type="submit">
            Confirm Deposit
          </GlassButton>
        </div>
      </form>
    </Modal>
  );
};
