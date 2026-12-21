import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import {
  Account,
  Budget,
  FinancialSummary,
  SavingsGoal,
  Transaction,
  UpcomingBill,
  UserSettings,
} from '../types/finance';
import { financeApi, type RecordedSummary } from '../services/financeApi';
import { useAuth } from './AuthContext';
import {
  INITIAL_ACCOUNTS,
  INITIAL_BUDGETS,
  INITIAL_SAVINGS_GOALS,
  INITIAL_SETTINGS,
  INITIAL_TRANSACTIONS,
  INITIAL_UPCOMING_BILLS,
} from '../data/seedData';

interface FinanceContextType {
  accounts: Account[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  bills: UpcomingBill[];
  settings: UserSettings;
  summary: FinancialSummary;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  isAddTxModalOpen: boolean;
  setIsAddTxModalOpen: (open: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  isLoadingData: boolean;
  dataError: string | null;
  refreshData: () => Promise<void>;

  // Actions
  addTransaction: (tx: Omit<Transaction, 'id'>) => Promise<void>;
  updateTransaction: (id: string, updates: Partial<Transaction>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  addAccount: (account: Omit<Account, 'id'>) => Promise<void>;
  updateAccount: (id: string, updates: Partial<Account>) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
  transferFunds: (fromAccountId: string, toAccountId: string, amount: number, desc?: string) => Promise<void>;
  addBudget: (budget: Omit<Budget, 'id'>) => Promise<void>;
  updateBudget: (id: string, updates: Partial<Budget>) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  addGoal: (goal: Omit<SavingsGoal, 'id'>) => Promise<void>;
  updateGoal: (id: string, updates: Partial<SavingsGoal>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  contributeToGoal: (goalId: string, amount: number, sourceAccountId: string) => Promise<void>;
  markBillPaid: (billId: string, accountId?: string) => Promise<void>;
  addBill: (bill: Omit<UpcomingBill, 'id' | 'isPaidThisPeriod'>) => Promise<void>;
  deleteBill: (id: string) => Promise<void>;
  updateSettings: (updates: Partial<UserSettings>) => Promise<void>;
  exportTransactionsCsv: () => Promise<void>;
  resetToDemo: () => Promise<void>;
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, isAuthenticated, isDemoMode, user } = useAuth();

  // Dynamically resolve real user identity in authenticated mode
  const resolvedProfile = useMemo(() => {
    if (user) {
      const fullName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        (user.email ? user.email.split('@')[0] : 'User');
      return {
        name: fullName,
        role: user.user_metadata?.role || 'Personal Account',
        location: user.user_metadata?.location || 'India',
        email: user.email || '',
      };
    }
    if (isDemoMode) {
      return INITIAL_SETTINGS.userProfile;
    }
    return {
      name: 'Guest User',
      role: 'Local Session',
      location: 'India',
      email: '',
    };
  }, [user, isDemoMode]);

  // In authenticated mode, start strictly with empty arrays so seed demo
  // data NEVER flashes or leaks into the user's real account.
  // Explicit demo mode alone receives the seed dataset.
  const [accounts, setAccounts] = useState<Account[]>(isDemoMode ? INITIAL_ACCOUNTS : []);
  const [transactions, setTransactions] = useState<Transaction[]>(isDemoMode ? INITIAL_TRANSACTIONS : []);
  const [budgets, setBudgets] = useState<Budget[]>(isDemoMode ? INITIAL_BUDGETS : []);
  const [goals, setGoals] = useState<SavingsGoal[]>(isDemoMode ? INITIAL_SAVINGS_GOALS : []);
  const [bills, setBills] = useState<UpcomingBill[]>(isDemoMode ? INITIAL_UPCOMING_BILLS : []);
  const [settings, setSettings] = useState<UserSettings>(() => ({
    ...(isDemoMode ? INITIAL_SETTINGS : {
      currency: 'INR',
      locale: 'en-IN',
      dateFormat: 'DD/MM/YYYY',
      privacyMode: false,
      showEditorialHero: true,
      cinematicMode: false,
      monthlyIncomeBaseline: 0,
      userProfile: resolvedProfile,
    }),
    userProfile: resolvedProfile,
  }));

  // Update profile when user changes
  useEffect(() => {
    setSettings((prev) => ({
      ...prev,
      userProfile: resolvedProfile,
    }));
  }, [resolvedProfile]);

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isAddTxModalOpen, setIsAddTxModalOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  // Sync token and mode into financeApi
  useEffect(() => {
    financeApi.setAuthToken(token);
    financeApi.setDemoMode(isDemoMode);
  }, [token, isDemoMode]);

  // Load data function
  const refreshData = useCallback(async () => {
    setIsLoadingData(true);
    setDataError(null);
    try {
      // Ensure API service has active token and mode before requests
      financeApi.setAuthToken(token);
      financeApi.setDemoMode(isDemoMode);

      const [accs, txs, bdgs, gls, bls, stgs] = await Promise.all([
        financeApi.getAccounts(),
        financeApi.getTransactions(),
        financeApi.getBudgets(),
        financeApi.getSavingsGoals(),
        financeApi.getUpcomingBills(),
        financeApi.getSettings(),
      ]);

      setAccounts(accs);
      setTransactions(txs);
      setBudgets(bdgs);
      setGoals(gls);
      setBills(bls);
      setSettings({
        ...stgs,
        userProfile: resolvedProfile,
      });
    } catch (err) {
      console.error('Failed to load financial data:', err);
      const msg = err instanceof Error ? err.message : 'Failed to load financial data.';
      setDataError(msg);
      // Clear stale data if real authenticated session fails
      if (token) {
        setAccounts([]);
        setTransactions([]);
        setBudgets([]);
        setGoals([]);
        setBills([]);
      }
    } finally {
      setIsLoadingData(false);
    }
  }, [token, isDemoMode, resolvedProfile]);

  // Fetch when auth changes
  useEffect(() => {
    refreshData();
  }, [refreshData, token, isAuthenticated]);

  const [recorded, setRecorded] = useState<{ token: string; summary: RecordedSummary } | null>(null);
  useEffect(() => {
    if (!token || isDemoMode) return;
    const controller = new AbortController();
    financeApi.getInsights<{ summary: RecordedSummary }>('summary', token, controller.signal)
      .then(({ summary }) => setRecorded({ token, summary }))
      .catch(() => {
        if (!controller.signal.aborted) setRecorded(null);
      });
    return () => controller.abort();
  }, [token, isDemoMode, transactions, accounts, budgets]);

  // Compute dynamic financial summary
  const summary = useMemo(() => {
    return financeApi.computeFinancialSummary(accounts, transactions, budgets, isDemoMode, recorded?.token === token ? recorded.summary : null);
  }, [accounts, transactions, budgets, isDemoMode, recorded, token]);

  // ==========================================
  // --- ACTIONS ---
  // ==========================================
  const addTransaction = async (txData: Omit<Transaction, 'id'>) => {
    try {
      const newTx = await financeApi.createTransaction(txData);
      setTransactions((prev) => [newTx, ...prev]);

      // Re-fetch accounts or update locally
      const updatedAccounts = await financeApi.getAccounts();
      setAccounts(updatedAccounts);

      showToast(`Transaction recorded: ${newTx.merchant}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to record transaction';
      showToast(`Error: ${msg}`);
    }
  };

  const updateTransaction = async (id: string, updates: Partial<Transaction>) => {
    try {
      await financeApi.updateTransaction(id, updates);
      setTransactions((prev) =>
        prev.map((tx) => (tx.id === id ? { ...tx, ...updates } : tx))
      );
      const updatedAccounts = await financeApi.getAccounts();
      setAccounts(updatedAccounts);
      showToast('Transaction updated');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update transaction';
      showToast(`Error: ${msg}`);
    }
  };

  const deleteTransaction = async (id: string) => {
    try {
      await financeApi.deleteTransaction(id);
      setTransactions((prev) => prev.filter((tx) => tx.id !== id));
      const updatedAccounts = await financeApi.getAccounts();
      setAccounts(updatedAccounts);
      showToast('Transaction removed');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete transaction';
      showToast(`Error: ${msg}`);
    }
  };

  const addAccount = async (accountData: Omit<Account, 'id'>) => {
    try {
      const newAccount = await financeApi.createAccount(accountData);
      setAccounts((prev) => [...prev, newAccount]);
      showToast(`Account created: ${newAccount.name}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to add account';
      showToast(`Error: ${msg}`);
    }
  };

  const updateAccount = async (id: string, updates: Partial<Account>) => {
    try {
      await financeApi.updateAccount(id, updates);
      setAccounts((prev) =>
        prev.map((a) => (a.id === id ? { ...a, ...updates } : a))
      );
      showToast('Account updated');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update account';
      showToast(`Error: ${msg}`);
    }
  };

  const deleteAccount = async (id: string) => {
    try {
      await financeApi.deleteAccount(id);
      setAccounts((prev) => prev.filter((a) => a.id !== id));
      showToast('Account removed');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete account';
      showToast(`Error: ${msg}`);
    }
  };

  const transferFunds = async (
    fromAccountId: string,
    toAccountId: string,
    amount: number,
    desc?: string
  ) => {
    try {
      await financeApi.transferBetweenAccounts(fromAccountId, toAccountId, amount, desc);
      await refreshData();
      showToast('Transfer completed successfully');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Transfer failed';
      showToast(`Error: ${msg}`);
      throw err;
    }
  };

  const addBudget = async (budgetData: Omit<Budget, 'id'>) => {
    try {
      const newBudget = await financeApi.createBudget(budgetData);
      setBudgets((prev) => [...prev, newBudget]);
      showToast(`Budget set for ${newBudget.category}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to set budget';
      showToast(`Error: ${msg}`);
    }
  };

  const updateBudget = async (id: string, updates: Partial<Budget>) => {
    try {
      await financeApi.updateBudget(id, updates);
      setBudgets((prev) =>
        prev.map((b) => (b.id === id ? { ...b, ...updates } : b))
      );
      showToast('Budget updated');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update budget';
      showToast(`Error: ${msg}`);
    }
  };

  const deleteBudget = async (id: string) => {
    try {
      await financeApi.deleteBudget(id);
      setBudgets((prev) => prev.filter((b) => b.id !== id));
      showToast('Budget deleted');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete budget';
      showToast(`Error: ${msg}`);
    }
  };

  const addGoal = async (goalData: Omit<SavingsGoal, 'id'>) => {
    try {
      const newGoal = await financeApi.createGoal(goalData);
      setGoals((prev) => [...prev, newGoal]);
      showToast(`Goal created: ${newGoal.title}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create goal';
      showToast(`Error: ${msg}`);
    }
  };

  const updateGoal = async (id: string, updates: Partial<SavingsGoal>) => {
    try {
      await financeApi.updateGoal(id, updates);
      setGoals((prev) =>
        prev.map((g) => (g.id === id ? { ...g, ...updates } : g))
      );
      showToast('Savings goal updated');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update goal';
      showToast(`Error: ${msg}`);
    }
  };

  const deleteGoal = async (id: string) => {
    try {
      await financeApi.deleteGoal(id);
      setGoals((prev) => prev.filter((g) => g.id !== id));
      showToast('Goal removed');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete goal';
      showToast(`Error: ${msg}`);
    }
  };

  const contributeToGoal = async (
    goalId: string,
    amount: number,
    sourceAccountId: string
  ) => {
    try {
      await financeApi.contributeToGoal(goalId, sourceAccountId, amount);
      await refreshData();
      showToast('Contribution completed successfully');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Contribution failed';
      showToast(`Error: ${msg}`);
      throw err;
    }
  };

  const markBillPaid = async (billId: string, accountId?: string) => {
    try {
      const targetAccId = accountId || bills.find((b) => b.id === billId)?.linkedAccountId || accounts[0]?.id;
      if (!targetAccId) {
        showToast('Please select an account to pay from');
        return;
      }
      await financeApi.payBill(billId, targetAccId);
      await refreshData();
      showToast('Bill settled and expense logged');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to settle bill';
      showToast(`Error: ${msg}`);
    }
  };

  const addBill = async (billData: Omit<UpcomingBill, 'id' | 'isPaidThisPeriod'>) => {
    try {
      const newBill = await financeApi.createBill({
        ...billData,
        isPaidThisPeriod: false,
      });
      setBills((prev) => [...prev, newBill]);
      showToast(`Upcoming bill added: ${newBill.title}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to add bill';
      showToast(`Error: ${msg}`);
    }
  };

  const deleteBill = async (id: string) => {
    try {
      await financeApi.deleteBill(id);
      setBills((prev) => prev.filter((b) => b.id !== id));
      showToast('Bill removed');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete bill';
      showToast(`Error: ${msg}`);
    }
  };

  const updateSettings = async (updates: Partial<UserSettings>) => {
    const updated = { ...settings, ...updates };
    setSettings(updated);
    await financeApi.saveSettings(updated);
    showToast('Preferences updated');
  };

  const exportTransactionsCsv = async () => {
    try {
      await financeApi.exportCsv();
      showToast('CSV export downloaded');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'CSV export failed';
      showToast(`Error: ${msg}`);
    }
  };

  const resetToDemo = async () => {
    await financeApi.resetToDemoSeed();
    setAccounts(INITIAL_ACCOUNTS);
    setTransactions(INITIAL_TRANSACTIONS);
    setBudgets(INITIAL_BUDGETS);
    setGoals(INITIAL_SAVINGS_GOALS);
    setBills(INITIAL_UPCOMING_BILLS);
    setSettings(INITIAL_SETTINGS);
    showToast('Reset to simulated demo state');
  };

  const value: FinanceContextType = {
    accounts,
    transactions,
    budgets,
    goals,
    bills,
    settings,
    summary,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    isSearchOpen,
    setIsSearchOpen,
    isAddTxModalOpen,
    setIsAddTxModalOpen,
    toastMessage,
    showToast,
    isLoadingData,
    dataError,
    refreshData,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addAccount,
    updateAccount,
    deleteAccount,
    transferFunds,
    addBudget,
    updateBudget,
    deleteBudget,
    addGoal,
    updateGoal,
    deleteGoal,
    contributeToGoal,
    markBillPaid,
    addBill,
    deleteBill,
    updateSettings,
    exportTransactionsCsv,
    resetToDemo,
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
};

export const useFinance = (): FinanceContextType => {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error('useFinance must be used within a FinanceProvider');
  }
  return context;
};
