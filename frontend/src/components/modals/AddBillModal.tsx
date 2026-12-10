import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { GlassButton } from '../ui/GlassButton';
import { useFinance } from '../../context/FinanceContext';
import { TransactionCategory } from '../../types/finance';

interface AddBillModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AddBillModal: React.FC<AddBillModalProps> = ({ isOpen, onClose }) => {
  const { addBill, accounts } = useFinance();
  const [title, setTitle] = useState('');
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [cadence, setCadence] = useState<'monthly' | 'quarterly' | 'annual'>('monthly');
  const [category, setCategory] = useState<TransactionCategory>('Utilities & Services');
  const [autoPay, setAutoPay] = useState(false);
  const [linkedAccountId, setLinkedAccountId] = useState(accounts[0]?.id || '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!title.trim() || isNaN(num) || num <= 0) return;

    await addBill({
      title: title.trim(),
      merchant: merchant.trim() || title.trim(),
      amount: num,
      dueDate,
      cadence,
      category,
      autoPay,
      linkedAccountId,
    });

    setTitle('');
    setMerchant('');
    setAmount('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Recurring Bill or SIP"
      subtitle="Track commitments and automated deductions"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1">
              Bill / Subscription Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Mutual Fund SIP, ACT Fiber"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-[#F5F5F0] placeholder-[#8E9A92]/60 focus:outline-none focus:border-[#42D392]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1">
              Provider / Merchant
            </label>
            <input
              type="text"
              placeholder="e.g. Zerodha, ACT, Bescom"
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-[#F5F5F0] placeholder-[#8E9A92]/60 focus:outline-none focus:border-[#42D392]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1">
              Amount (₹)
            </label>
            <input
              type="number"
              step="10"
              required
              placeholder="e.g. 5000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-[#F5F5F0] font-mono tabular-nums focus:outline-none focus:border-[#42D392]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1">
              Next Due Date
            </label>
            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#171B19] border border-white/10 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#42D392]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1">
              Frequency
            </label>
            <select
              value={cadence}
              onChange={(e) => setCadence(e.target.value as any)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#171B19] border border-white/10 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#42D392]"
            >
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="annual">Annual</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1">
              Payment Source
            </label>
            <select
              value={linkedAccountId}
              onChange={(e) => setLinkedAccountId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#171B19] border border-white/10 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#42D392]"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 rounded-xl bg-white/4 border border-white/6">
          <input
            type="checkbox"
            id="autopay"
            checked={autoPay}
            onChange={(e) => setAutoPay(e.target.checked)}
            className="w-4 h-4 rounded text-[#42D392] focus:ring-0 bg-white/10 border-white/20"
          />
          <label htmlFor="autopay" className="text-xs text-[#F5F5F0] cursor-pointer">
            Auto-debit enabled (NACH / Mandate active)
          </label>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/8">
          <GlassButton variant="ghost" type="button" onClick={onClose}>
            Cancel
          </GlassButton>
          <GlassButton variant="primary" type="submit">
            Save Commitment
          </GlassButton>
        </div>
      </form>
    </Modal>
  );
};
