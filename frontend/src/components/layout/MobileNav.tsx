import React from 'react';
import {
  LayoutDashboard,
  ArrowLeftRight,
  PieChart,
  Target,
  MoreHorizontal,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';

interface MobileNavProps {
  onOpenMore: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({ onOpenMore }) => {
  const { activeTab, setActiveTab } = useFinance();

  const tabs = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
    { id: 'budgets', label: 'Budgets', icon: PieChart },
    { id: 'goals', label: 'Goals', icon: Target },
  ];

  return (
    <div className="lg:hidden fixed bottom-3 left-3 right-3 z-30">
      <nav className="flex items-center justify-around py-2.5 px-3 rounded-full frosted-glass-elevated border border-white/18 shadow-2xl">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-full transition-all duration-200 select-none ${
                isActive ? 'text-[#42D392] font-semibold' : 'text-[#8E9A92] hover:text-[#F5F5F0]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] tracking-tight">{tab.label}</span>
            </button>
          );
        })}

        <button
          onClick={onOpenMore}
          className="flex flex-col items-center gap-1 py-1 px-3 rounded-full text-[#8E9A92] hover:text-[#F5F5F0] transition-colors"
        >
          <MoreHorizontal className="w-4 h-4" />
          <span className="text-[10px] tracking-tight">More</span>
        </button>
      </nav>
    </div>
  );
};
