import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { GlassCard } from '../ui/GlassCard';
import { GlassButton } from '../ui/GlassButton';
import { AddBillModal } from '../modals/AddBillModal';
import { formatCurrency, formatRelativeDate } from '../../utils/formatters';
import {
  Zap,
  Wifi,
  Smartphone,
  Home,
  Film,
  Plus,
  CheckCircle2,
  Calendar,
  AlertCircle,
  Building,
} from 'lucide-react';

export const UpcomingBillsView: React.FC = () => {
  const { bills, accounts, markBillPaid, settings } = useFinance();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<'upcoming' | 'paid'>('upcoming');

  const unpaidBills = bills.filter((b) => !b.isPaidThisPeriod);
  const paidBills = bills.filter((b) => b.isPaidThisPeriod);
  const displayedBills = filterMode === 'upcoming' ? unpaidBills : paidBills;

  const totalUpcoming = unpaidBills.reduce((sum, b) => sum + b.amount, 0);
  const nextPayment = unpaidBills[0] || bills[0];

  const getBillIcon = (title: string, merchant: string) => {
    const text = (title + merchant).toLowerCase();
    if (text.includes('electricity') || text.includes('bescom') || text.includes('power')) {
      return (
        <div className="w-10 h-10 rounded-full bg-[#F59E0B]/15 border border-[#F59E0B]/30 flex items-center justify-center text-[#F59E0B] shrink-0">
          <Zap className="w-4 h-4" />
        </div>
      );
    }
    if (text.includes('internet') || text.includes('airtel') || text.includes('wifi') || text.includes('broadband')) {
      return (
        <div className="w-10 h-10 rounded-full bg-[#06B6D4]/15 border border-[#06B6D4]/30 flex items-center justify-center text-[#06B6D4] shrink-0">
          <Wifi className="w-4 h-4" />
        </div>
      );
    }
    if (text.includes('mobile') || text.includes('jio') || text.includes('phone')) {
      return (
        <div className="w-10 h-10 rounded-full bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#3B82F6] shrink-0">
          <Smartphone className="w-4 h-4" />
        </div>
      );
    }
    if (text.includes('rent') || text.includes('house')) {
      return (
        <div className="w-10 h-10 rounded-full bg-[#F97316]/15 border border-[#F97316]/30 flex items-center justify-center text-[#F97316] shrink-0">
          <Home className="w-4 h-4" />
        </div>
      );
    }
    if (text.includes('netflix') || text.includes('prime') || text.includes('stream')) {
      return (
        <div className="w-10 h-10 rounded-full bg-[#EF4444]/15 border border-[#EF4444]/30 flex items-center justify-center text-[#EF4444] shrink-0">
          <Film className="w-4 h-4" />
        </div>
      );
    }
    return (
      <div className="w-10 h-10 rounded-full bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center text-[#10B981] shrink-0">
        <Building className="w-4 h-4" />
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20 select-none">
      {/* Header matching Reference Image 2 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold font-editorial text-[#F5F5F0] tracking-tight">
            Bills
          </h2>
          <p className="text-xs text-[#8E9A92] mt-0.5">
            Never miss a payment.
          </p>
        </div>

        <GlassButton
          variant="primary"
          size="sm"
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={() => setIsAddModalOpen(true)}
        >
          Add Bill
        </GlassButton>
      </div>

      {/* Filter Tabs matching Reference Image 2 */}
      <div className="flex items-center gap-1.5 p-1 liquid-track text-xs w-fit">
        <button
          onClick={() => setFilterMode('upcoming')}
          className={`px-4 py-1.5 rounded-full font-medium transition-all duration-200 cursor-pointer ${
            filterMode === 'upcoming'
              ? 'bg-[#10B981] text-[#0c100e] font-bold shadow-sm'
              : 'text-[#8E9A92] hover:text-[#F5F5F0]'
          }`}
        >
          Upcoming ({unpaidBills.length})
        </button>
        <button
          onClick={() => setFilterMode('paid')}
          className={`px-4 py-1.5 rounded-full font-medium transition-all duration-200 cursor-pointer ${
            filterMode === 'paid'
              ? 'bg-[#10B981] text-[#0c100e] font-bold shadow-sm'
              : 'text-[#8E9A92] hover:text-[#F5F5F0]'
          }`}
        >
          Paid ({paidBills.length})
        </button>
      </div>

      {/* Split Grid: Left (7 Cols) + Right (5 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Bills List (7 Cols) */}
        <div className="lg:col-span-7 space-y-3">
          {displayedBills.length === 0 ? (
            <div className="py-16 text-center text-xs text-[#8E9A92] rounded-3xl frosted-glass border border-white/8 space-y-2">
              <CheckCircle2 className="w-8 h-8 mx-auto text-[#10B981]" />
              <p>No {filterMode} bills found.</p>
            </div>
          ) : (
            displayedBills.map((bill) => {
              const icon = getBillIcon(bill.title, bill.merchant);
              const isSettled = bill.isPaidThisPeriod;

              return (
                <div
                  key={bill.id}
                  className="rounded-2xl p-4 frosted-glass border border-white/8 hover:border-white/16 transition-all duration-200 flex items-center justify-between gap-4 group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {icon}
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#F5F5F0] truncate group-hover:text-[#42D392] transition-colors">
                        {bill.title}
                      </div>
                      <div className="text-xs text-[#8E9A92] truncate">
                        {bill.merchant}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <div className="text-sm sm:text-base font-bold font-editorial text-[#F5F5F0] tabular-nums">
                        {formatCurrency(bill.amount, settings.currency, settings.privacyMode)}
                      </div>
                      <div className="text-[11px] text-[#8E9A92] mt-0.5">
                        {isSettled ? 'Paid' : `Due in ${formatRelativeDate(bill.dueDate)}`}
                      </div>
                    </div>

                    {!isSettled ? (
                      <GlassButton
                        variant="secondary"
                        size="sm"
                        onClick={() => markBillPaid(bill.id)}
                      >
                        Settle
                      </GlassButton>
                    ) : (
                      <span className="text-xs text-[#10B981] font-semibold px-2.5 py-1 rounded-full bg-[#10B981]/10">
                        Paid
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Side: Monthly Bills Gauge + Next Payment Card (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Monthly Bills Radial Donut Card */}
          <div className="rounded-3xl frosted-glass p-6 sm:p-7 border border-white/10 flex flex-col items-center justify-center text-center">
            <h3 className="text-xs uppercase font-semibold tracking-wider text-[#8E9A92] mb-3 self-start">
              Monthly Bills
            </h3>

            {/* Circular Gauge — computed from real paid vs total */}
            {(() => {
              const totalBillAmount = bills.reduce((sum, b) => sum + b.amount, 0);
              const paidAmount = paidBills.reduce((sum, b) => sum + b.amount, 0);
              const gaugePercent = totalBillAmount > 0 ? Math.round((paidAmount / totalBillAmount) * 100) : 0;

              return (
                <div className="relative w-44 h-44 flex items-center justify-center my-2">
                  <svg width="176" height="176" viewBox="0 0 176 176" className="transform -rotate-90">
                    <circle
                      cx="88"
                      cy="88"
                      r="70"
                      stroke="rgba(255, 255, 255, 0.06)"
                      strokeWidth="12"
                      fill="transparent"
                    />
                    <circle
                      cx="88"
                      cy="88"
                      r="70"
                      stroke="#06B6D4"
                      strokeWidth="12"
                      strokeDasharray={`${(gaugePercent / 100) * 440} 440`}
                      strokeLinecap="round"
                      fill="transparent"
                      className="transition-all duration-700"
                      style={{ filter: 'drop-shadow(0 0 8px rgba(6, 182, 212, 0.5))' }}
                    />
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
                    <span className="text-lg sm:text-xl font-bold font-editorial text-[#F5F5F0] tabular-nums">
                      {formatCurrency(totalUpcoming, settings.currency, settings.privacyMode)}
                    </span>
                    <span className="text-[11px] text-[#06B6D4] font-semibold mt-1">
                      {gaugePercent}% paid
                    </span>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Next Payment Card matching Reference Image 2 */}
          {nextPayment && (
            <div className="rounded-3xl frosted-glass p-6 border border-white/10 space-y-4">
              <div className="flex items-center justify-between text-xs text-[#8E9A92]">
                <span className="uppercase font-semibold tracking-wider text-[#E5A84B] flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Next Payment</span>
                </span>
                <span>Due in {formatRelativeDate(nextPayment.dueDate)}</span>
              </div>

              <div>
                <h4 className="text-base font-bold text-[#F5F5F0]">
                  {nextPayment.title}
                </h4>
                <div className="text-2xl font-bold font-editorial text-[#F5F5F0] tabular-nums mt-1">
                  {formatCurrency(nextPayment.amount, settings.currency, settings.privacyMode)}
                </div>
              </div>

              <div className="pt-3 border-t border-white/8">
                <GlassButton
                  variant="primary"
                  size="sm"
                  className="w-full"
                  onClick={() => markBillPaid(nextPayment.id)}
                >
                  Pay Now
                </GlassButton>
              </div>
            </div>
          )}
        </div>
      </div>

      <AddBillModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />
    </div>
  );
};
