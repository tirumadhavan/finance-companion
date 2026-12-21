export type AccountType = 'savings' | 'checking' | 'investment' | 'credit' | 'wallet';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  institution: string;
  mask: string;
  balance: number;
  currency: string;
  creditLimit?: number;
  interestRate?: number;
  color: string;
  accentColor: string;
  isDemo?: boolean;
}

export type TransactionType = 'income' | 'expense' | 'transfer';

export type TransactionCategory =
  | 'Salary & Earnings'
  | 'Investments & Returns'
  | 'Housing & Rent'
  | 'Food & Dining'
  | 'Transportation'
  | 'Tech, Cloud & Tools'
  | 'Utilities & Services'
  | 'Shopping & Lifestyle'
  | 'Entertainment'
  | 'Health & Fitness'
  | 'Education & Books'
  | 'Savings & Transfers'
  | 'Other';

export interface Transaction {
  id: string;
  accountId: string;
  toAccountId?: string; // For transfers
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  merchant: string;
  date: string; // ISO format YYYY-MM-DD
  status: 'cleared' | 'pending';
  notes?: string;
  referenceNumber?: string;
}

export interface Budget {
  id: string;
  category: TransactionCategory;
  monthlyLimit: number;
  alertThreshold: number; // e.g. 0.8 for 80%
  notes?: string;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  monthlyContribution?: number;
  targetDate: string; // YYYY-MM-DD
  category: string;
  color: string;
  iconName: string;
  notes?: string;
}

export interface UpcomingBill {
  id: string;
  title: string;
  merchant: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  cadence: 'monthly' | 'quarterly' | 'annual' | 'one-time';
  category: TransactionCategory;
  autoPay: boolean;
  isPaidThisPeriod: boolean;
  paidDate?: string;
  linkedAccountId: string;
}

export interface UserSettings {
  currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  locale: string;
  dateFormat: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
  privacyMode: boolean; // Hide balances with ••••
  showEditorialHero: boolean;
  cinematicMode: boolean; // Expandable altitude view
  monthlyIncomeBaseline: number;
  userProfile: {
    name: string;
    role: string;
    location: string;
    avatarUrl?: string;
    email: string;
  };
}

export interface HistoricalBalancePoint {
  date: string;
  displayDate: string;
  balance: number;
  inflow: number;
  outflow: number;
}

export interface MonthlyCashFlow {
  month: string;
  year: number;
  income: number;
  expenses: number;
  netSavings: number;
  savingsRate: number | null;
}

export interface CategorySpendSummary {
  category: TransactionCategory;
  amount: number;
  percentage: number;
  budgetLimit?: number;
  color: string;
}

export interface FinancialSummary {
  totalNetWorth: number;
  totalLiquidCash: number;
  totalInvestments: number;
  totalLiabilities: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  netMonthlyCashFlow: number;
  savingsRate: number | null;
  hasMonthlyHistory: boolean;
  monthlyBudgetTotal: number;
  monthlyBudgetSpent: number;
  budgetUtilizationPercent: number;
  historicalNetWorth: HistoricalBalancePoint[];
  monthlyCashFlows: MonthlyCashFlow[];
  categoryBreakdown: CategorySpendSummary[];
}
