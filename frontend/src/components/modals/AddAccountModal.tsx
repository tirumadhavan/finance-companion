import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { GlassButton } from '../ui/GlassButton';
import { Account, AccountType } from '../../types/finance';

interface AddAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddAccount: (acc: Omit<Account, 'id'>) => void;
}

export const AddAccountModal: React.FC<AddAccountModalProps> = ({
  isOpen,
  onClose,
  onAddAccount,
}) => {
  const [name, setName] = useState('');
  const [institution, setInstitution] = useState('');
  const [type, setType] = useState<AccountType>('savings');
  const [balance, setBalance] = useState('');
  const [mask, setMask] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedBalance = parseFloat(balance);
    if (!name.trim() || isNaN(parsedBalance)) return;

    onAddAccount({
      name: name.trim(),
      institution: institution.trim() || name.trim(),
      type,
      balance: parsedBalance,
      mask: mask.trim() || `${Math.floor(1000 + Math.random() * 9000)}`,
      currency: 'INR',
      color: '#42D392',
      accentColor: '#10B981',
      isDemo: true,
    });

    // Reset and close
    setName('');
    setInstitution('');
    setBalance('');
    setMask('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Connect / Add Bank Account"
      subtitle="Record a new checking, savings, or investment vault"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#8E9A92] mb-1.5">
            Account Name
          </label>
          <input
            type="text"
            required
            placeholder="e.g. HDFC Salary Account"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-2xl liquid-input text-xs text-[#F5F5F0] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1.5">
              Institution / Bank
            </label>
            <input
              type="text"
              required
              placeholder="e.g. HDFC Bank, SBI, ICICI"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl liquid-input text-xs text-[#F5F5F0] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1.5">
              Account Classification
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as AccountType)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#141a17] border border-white/12 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#42D392]"
            >
              <option value="savings">Savings Account</option>
              <option value="checking">Current / Checking Account</option>
              <option value="investment">Investment / Portfolio Vault</option>
              <option value="credit">Credit Facility</option>
              <option value="wallet">Digital Wallet</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1.5">
              Initial Ledger Balance (₹)
            </label>
            <input
              type="number"
              step="any"
              required
              placeholder="e.g. 50000"
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl liquid-input text-xs text-[#F5F5F0] font-mono tabular-nums focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1.5">
              Account Mask (Last 4 Digits)
            </label>
            <input
              type="text"
              maxLength={4}
              placeholder="e.g. 4821"
              value={mask}
              onChange={(e) => setMask(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl liquid-input text-xs text-[#F5F5F0] font-mono tabular-nums focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/8">
          <GlassButton variant="ghost" type="button" onClick={onClose}>
            Cancel
          </GlassButton>
          <GlassButton variant="primary" type="submit">
            Add Account
          </GlassButton>
        </div>
      </form>
    </Modal>
  );
};
