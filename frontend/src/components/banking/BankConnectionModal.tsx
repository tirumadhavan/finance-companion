import React, { useState } from 'react';
import {
  Landmark,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  X,
  ExternalLink,
  Lock,
  ArrowRight,
  Info
} from 'lucide-react';

interface BankConnectionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BankConnectionModal: React.FC<BankConnectionModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [consentGranted, setConsentGranted] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#080b09]/80 backdrop-blur-xl transition-opacity animate-in fade-in"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-lg bg-[#0e1411]/95 border border-white/12 rounded-3xl p-6 sm:p-8 shadow-2xl z-10 animate-in zoom-in-95 duration-200 text-[#F5F5F0] space-y-6">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-[#8E9A92] hover:text-[#F5F5F0] hover:bg-white/6"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#165a3d]/40 text-[#42D392] flex items-center justify-center border border-[#42D392]/30">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-editorial text-lg font-bold">
              Bank Connection & Data Consent
            </h3>
            <p className="text-xs text-[#8E9A92]">
              Account Aggregator (AA) Framework for Indian Banking
            </p>
          </div>
        </div>

        {/* Honest Provider Status */}
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <Info className="w-4 h-4 shrink-0" />
            <span>Bank Connection Not Configured Yet</span>
          </div>
          <p className="text-[11px] text-amber-200/80 leading-relaxed">
            Live synchronization with Indian banks requires certified Financial Information User (FIU) registration with an RBI-approved Account Aggregator provider (e.g. Setu, Finvu, or Anumati). No external bank provider is connected yet.
          </p>
        </div>

        {/* Consent Scope */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-[#F5F5F0]">
            Requested Consent Categories:
          </p>

          <div className="space-y-2 text-xs text-[#8E9A92]">
            <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/4 border border-white/6">
              <CheckCircle2 className="w-4 h-4 text-[#42D392] shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-[#F5F5F0]">Account Identification & Balance</p>
                <p className="text-[11px] text-[#8E9A92]">Masked account numbers, account type, and current balance.</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/4 border border-white/6">
              <CheckCircle2 className="w-4 h-4 text-[#42D392] shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-[#F5F5F0]">Historical & Live Transactions</p>
                <p className="text-[11px] text-[#8E9A92]">Deposits, withdrawals, and merchant categorization for insights.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Safety Guarantees */}
        <div className="p-3.5 rounded-2xl bg-white/4 border border-white/8 space-y-1.5 text-[11px] text-[#8E9A92]">
          <div className="flex items-center gap-1.5 text-[#F5F5F0] font-semibold">
            <Lock className="w-3.5 h-3.5 text-[#42D392]" />
            <span>Privacy & Security Guarantee</span>
          </div>
          <p>
            Finance Companion will <strong>never</strong> ask for your Net Banking password, debit card PIN, or UPI PIN. Consent can be revoked at any time.
          </p>
        </div>

        {/* Action Button */}
        <div className="pt-2">
          <button
            onClick={onClose}
            className="w-full py-3 px-4 rounded-2xl bg-[#42D392] hover:bg-[#34c783] text-[#080b09] font-bold text-xs tracking-wide transition-all cursor-pointer"
          >
            I Understand
          </button>
        </div>
      </div>
    </div>
  );
};
