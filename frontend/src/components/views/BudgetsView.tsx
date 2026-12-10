import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { GlassCard } from '../ui/GlassCard';
import { GlassButton } from '../ui/GlassButton';
import { AddBudgetModal } from '../modals/AddBudgetModal';
import { AtmosphericEditorialCard } from '../ui/AtmosphericEditorialCard';
import { formatCurrency } from '../../utils/formatters';
import { Budget } from '../../types/finance';
import {
  Plus,
  Utensils,
  Car,
  ShoppingBag,
  Zap,
  Film,
  Building,
  CheckCircle2,
  ChevronDown,
  X,
  Edit2,
  Filter,
} from 'lucide-react';

export const BudgetsView: React.FC = () => {
  const { budgets, transactions, settings } = useFinance();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsCategoryDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Compute spend per category from actual transactions
  const categorySpends = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of transactions) {
      if (tx.type === 'expense') {
        map[tx.category] = (map[tx.category] || 0) + tx.amount;
      }
    }
    return map;
  }, [transactions]);

  // Unique categories from configured budgets
  const availableCategories = useMemo(() => {
    const cats = Array.from(new Set(budgets.map((b) => b.category)));
    return cats;
  }, [budgets]);

  // Filtered budgets list
  const displayedBudgets = useMemo(() => {
    if (selectedCategory === 'all') return budgets;
    return budgets.filter((b) => b.category === selectedCategory);
  }, [budgets, selectedCategory]);

  // Dynamic calculations based on active category filter
  const activeBudgetLimit = useMemo(() => {
    if (selectedCategory === 'all') {
      return budgets.reduce((sum, b) => sum + b.monthlyLimit, 0);
    }
    const matching = budgets.find((b) => b.category === selectedCategory);
    return matching ? matching.monthlyLimit : 0;
  }, [budgets, selectedCategory]);

  const activeBudgetSpent = useMemo(() => {
    if (selectedCategory === 'all') {
      return budgets.reduce(
        (sum, b) => sum + (categorySpends[b.category] || 0),
        0
      );
    }
    return categorySpends[selectedCategory] || 0;
  }, [budgets, categorySpends, selectedCategory]);

  const activePercentage = activeBudgetLimit > 0
    ? Math.min(100, Math.round((activeBudgetSpent / activeBudgetLimit) * 100))
    : 0;

  // Category icons mapping
  const getCategoryIcon = (category: string) => {
    if (category.includes('Food')) return <Utensils className="w-4 h-4 text-[#EF4444]" />;
    if (category.includes('Transport')) return <Car className="w-4 h-4 text-[#06B6D4]" />;
    if (category.includes('Shopping')) return <ShoppingBag className="w-4 h-4 text-[#EC4899]" />;
    if (category.includes('Utilities') || category.includes('Bills'))
      return <Zap className="w-4 h-4 text-[#F59E0B]" />;
    if (category.includes('Entertainment')) return <Film className="w-4 h-4 text-[#A855F7]" />;
    return <Building className="w-4 h-4 text-[#10B981]" />;
  };

  const getCategoryColor = (category: string) => {
    if (category.includes('Food')) return '#EF4444';
    if (category.includes('Transport')) return '#06B6D4';
    if (category.includes('Shopping')) return '#EC4899';
    if (category.includes('Utilities') || category.includes('Bills')) return '#F59E0B';
    if (category.includes('Entertainment')) return '#A855F7';
    return '#10B981';
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20 select-none">
      {/* Header matching Reference Image 2 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold font-editorial text-[#F5F5F0] tracking-tight">
            Budgets
          </h2>
          <p className="text-xs text-[#8E9A92] mt-0.5">
            Stay on track with your financial targets.
          </p>
        </div>

        <GlassButton
          variant="primary"
          size="sm"
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={() => {
            setEditingBudget(null);
            setIsModalOpen(true);
          }}
        >
          Create Budget
        </GlassButton>
      </div>

      {/* Top Filter Buttons */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#141a17] border border-white/12 text-xs font-medium text-[#F5F5F0]">
          <span>This Month</span>
        </div>

        {/* Category Filter Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsCategoryDropdownOpen(!isCategoryDropdownOpen)}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-medium transition-all duration-200 cursor-pointer ${
              selectedCategory !== 'all'
                ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#42D392] shadow-sm'
                : 'bg-[#141a17] border-white/12 text-[#F5F5F0] hover:border-white/25'
            }`}
          >
            <Filter className="w-3 h-3 text-[#8E9A92]" />
            <span>{selectedCategory === 'all' ? 'All Categories' : selectedCategory}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#8E9A92]" />
          </button>

          {isCategoryDropdownOpen && (
            <div className="absolute top-full left-0 mt-2 w-56 rounded-2xl bg-[#141a17] border border-white/15 p-2 shadow-2xl z-30 space-y-1">
              <button
                onClick={() => {
                  setSelectedCategory('all');
                  setIsCategoryDropdownOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                  selectedCategory === 'all'
                    ? 'bg-[#10B981] text-[#0c100e] font-bold'
                    : 'text-[#F5F5F0] hover:bg-white/6'
                }`}
              >
                All Categories ({budgets.length})
              </button>
              {availableCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => {
                    setSelectedCategory(cat);
                    setIsCategoryDropdownOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors flex items-center justify-between ${
                    selectedCategory === cat
                      ? 'bg-[#10B981] text-[#0c100e] font-bold'
                      : 'text-[#F5F5F0] hover:bg-white/6'
                  }`}
                >
                  <span className="truncate">{cat}</span>
                  <span className="text-[10px] opacity-70">
                    {formatCurrency(categorySpends[cat] || 0, settings.currency, settings.privacyMode)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Reset Filter Button */}
        {selectedCategory !== 'all' && (
          <button
            onClick={() => setSelectedCategory('all')}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] text-[#8E9A92] hover:text-[#F5F5F0] hover:border-white/20 transition-all cursor-pointer"
          >
            <X className="w-3 h-3" />
            <span>Clear filter</span>
          </button>
        )}
      </div>

      {/* Top Hero Row: Monthly Budget (left) + Total Spending Radial Ring Gauge (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Monthly Budget Card + Category Capsules (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-3xl frosted-glass-elevated p-6 sm:p-7 border border-white/12 shadow-[0_16px_40px_rgba(0,0,0,0.5)]">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase font-semibold tracking-wider text-[#8E9A92] block">
                {selectedCategory === 'all' ? 'Total Monthly Budget' : `${selectedCategory} Budget`}
              </span>
              {selectedCategory !== 'all' && (
                <span className="text-[10px] text-[#06B6D4] bg-[#06B6D4]/10 border border-[#06B6D4]/20 px-2 py-0.5 rounded-full font-medium">
                  Filtered view
                </span>
              )}
            </div>
            
            <div className="text-3xl sm:text-4xl font-extrabold font-editorial text-[#F5F5F0] tracking-tight tabular-nums mt-1">
              {formatCurrency(activeBudgetLimit, settings.currency, settings.privacyMode)}
            </div>

            {/* Progress track */}
            <div className="mt-5 space-y-1.5">
              <div className="w-full h-2 rounded-full bg-white/6 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#10B981] transition-all duration-700"
                  style={{ width: `${activePercentage}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#8E9A92]">
                <span>{activePercentage}% used</span>
                <span>{100 - activePercentage}% remaining</span>
              </div>
            </div>
          </div>

          {/* Categories Quick Grid — Acts as interactive selectors */}
          <div className="rounded-3xl frosted-glass p-5 border border-white/10">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#8E9A92]">
                Categories (Click to Filter)
              </h4>
              <span className="text-[10px] text-[#8E9A92]">
                {selectedCategory === 'all' ? 'Showing all' : `Filtered: ${selectedCategory}`}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {budgets.map((b) => {
                const isSelected = selectedCategory === b.category;
                return (
                  <div
                    key={b.id}
                    onClick={() => {
                      setSelectedCategory(isSelected ? 'all' : b.category);
                    }}
                    className={`flex items-center justify-between p-2.5 rounded-2xl transition-all duration-200 cursor-pointer border group ${
                      isSelected
                        ? 'bg-[#10B981]/15 border-[#10B981]/50 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                        : 'bg-white/4 border-white/6 hover:bg-white/8 hover:border-white/15'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-white/6 flex items-center justify-center shrink-0">
                        {getCategoryIcon(b.category)}
                      </div>
                      <span className={`text-xs truncate font-medium ${
                        isSelected ? 'text-[#10B981] font-bold' : 'text-[#F5F5F0]'
                      }`}>
                        {b.category}
                      </span>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingBudget(b);
                        setIsModalOpen(true);
                      }}
                      title="Edit budget limit"
                      className="opacity-0 group-hover:opacity-100 p-1 text-[#8E9A92] hover:text-[#42D392] transition-opacity cursor-pointer shrink-0"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Side: Total Spending Circular Ring Gauge (5 Cols) */}
        <div className="lg:col-span-5 rounded-3xl frosted-glass p-6 sm:p-7 border border-white/10 flex flex-col items-center justify-center text-center">
          {/* Radial Ring Gauge */}
          <div className="relative w-48 h-48 flex items-center justify-center">
            <svg width="192" height="192" viewBox="0 0 192 192" className="transform -rotate-90">
              <circle
                cx="96"
                cy="96"
                r="76"
                stroke="rgba(255, 255, 255, 0.06)"
                strokeWidth="12"
                fill="transparent"
              />
              <circle
                cx="96"
                cy="96"
                r="76"
                stroke="#06B6D4"
                strokeWidth="12"
                strokeDasharray={`${(activePercentage / 100) * 477.5} 477.5`}
                strokeLinecap="round"
                fill="transparent"
                className="transition-all duration-700"
                style={{ filter: 'drop-shadow(0 0 8px rgba(6, 182, 212, 0.5))' }}
              />
            </svg>

            {/* Inner Content Stack */}
            <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
              <span className="text-[11px] font-bold text-[#06B6D4] bg-[#06B6D4]/10 px-2 py-0.5 rounded-full border border-[#06B6D4]/25 mb-1">
                {activePercentage}%
              </span>
              <span className="text-xs text-[#8E9A92] font-medium">
                {selectedCategory === 'all' ? 'Total Spending' : `${selectedCategory} Spent`}
              </span>
              <span className="text-lg sm:text-xl font-bold font-editorial text-[#F5F5F0] tabular-nums mt-0.5">
                {formatCurrency(activeBudgetSpent, settings.currency, settings.privacyMode)}
              </span>
              <span className="text-[10px] text-[#8E9A92] mt-0.5">
                of {formatCurrency(activeBudgetLimit, settings.currency, settings.privacyMode)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Category Budgets List (7 Cols) + Mountain Panel (5 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Category Budgets List */}
        <div className="lg:col-span-7 rounded-3xl frosted-glass p-6 sm:p-7 border border-white/10 space-y-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold text-[#F5F5F0] tracking-tight">
              {selectedCategory === 'all' ? 'Category Budgets' : `${selectedCategory} Budget`}
            </h3>
            {selectedCategory !== 'all' ? (
              <button
                onClick={() => setSelectedCategory('all')}
                className="text-xs text-[#06B6D4] hover:text-[#42D392] transition-colors font-medium cursor-pointer inline-flex items-center gap-1"
              >
                <span>Show all</span>
                <span>→</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  setEditingBudget(null);
                  setIsModalOpen(true);
                }}
                className="text-xs text-[#06B6D4] hover:text-[#42D392] transition-colors font-medium cursor-pointer inline-flex items-center gap-1"
              >
                <span>Add new</span>
                <span>+</span>
              </button>
            )}
          </div>

          <div className="space-y-4">
            {displayedBudgets.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#8E9A92] space-y-3">
                <CheckCircle2 className="w-8 h-8 mx-auto text-[#10B981]/50" />
                <p>
                  {selectedCategory === 'all'
                    ? 'No budgets created yet.'
                    : `No budget configured for "${selectedCategory}".`}
                </p>
                <GlassButton
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setEditingBudget(null);
                    setIsModalOpen(true);
                  }}
                >
                  Create Budget
                </GlassButton>
              </div>
            ) : (
              displayedBudgets.map((b) => {
                const spent = categorySpends[b.category] ?? 0;
                const percent = Math.min(100, Math.round((spent / b.monthlyLimit) * 100));
                const color = getCategoryColor(b.category);

                return (
                  <div
                    key={b.id}
                    onClick={() => {
                      setEditingBudget(b);
                      setIsModalOpen(true);
                    }}
                    className="space-y-2 p-3.5 rounded-2xl hover:bg-white/4 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-white/6 flex items-center justify-center shrink-0">
                          {getCategoryIcon(b.category)}
                        </div>
                        <span className="text-xs sm:text-sm font-semibold text-[#F5F5F0]">
                          {b.category}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 tabular-nums">
                        <span className="text-xs font-semibold text-[#F5F5F0]">
                          {formatCurrency(spent, settings.currency, settings.privacyMode)} /{' '}
                          <span className="text-[#8E9A92]">{formatCurrency(b.monthlyLimit, settings.currency, settings.privacyMode)}</span>
                        </span>
                        <span className="text-xs font-bold text-[#8E9A92] group-hover:text-[#42D392] transition-colors w-10 text-right">
                          {percent}%
                        </span>
                      </div>
                    </div>

                    {/* Liquid progress track */}
                    <div className="w-full h-2 rounded-full bg-white/6 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${percent}%`,
                          backgroundColor: color,
                          boxShadow: `0 0 10px ${color}60`,
                        }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Motivational Mountain Panel */}
        <div className="lg:col-span-5">
          <AtmosphericEditorialCard
            quote={`Spend wisely.\nLive freely.`}
            subtext="Controlled boundaries afford unrestricted discretionary freedom."
            heightClass="h-full min-h-[220px]"
          />
        </div>
      </div>

      <AddBudgetModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingBudget(null);
        }}
        editingBudget={editingBudget}
      />
    </div>
  );
};
