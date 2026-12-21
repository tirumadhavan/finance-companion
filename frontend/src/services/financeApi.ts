import {
  Account,
  Budget,
  CategorySpendSummary,
  FinancialSummary,
  SavingsGoal,
  Transaction,
  UpcomingBill,
  UserSettings
} from '../types/finance';
import {
  INITIAL_ACCOUNTS,
  INITIAL_BUDGETS,
  INITIAL_SAVINGS_GOALS,
  INITIAL_TRANSACTIONS,
  INITIAL_UPCOMING_BILLS,
  INITIAL_SETTINGS,
  HISTORICAL_NET_WORTH,
  MONTHLY_CASH_FLOWS
} from '../data/seedData';

const STORAGE_KEYS = {
  ACCOUNTS: 'fc_accounts_v1',
  TRANSACTIONS: 'fc_transactions_v1',
  BUDGETS: 'fc_budgets_v1',
  GOALS: 'fc_goals_v1',
  BILLS: 'fc_bills_v1',
  SETTINGS: 'fc_settings_v1',
};

// Configurable API base URL, defaults to backend on port 5000
const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string) || 'http://localhost:5000/api';

export interface RecordedSummary {
  total_balance_paise: string;
  liquid_paise: string;
  investment_paise: string;
  liability_paise: string;
  monthly_income_paise: string;
  monthly_expenses_paise: string;
  net_savings_paise: string;
  savings_rate: number | null;
  has_current_month_history: boolean;
  category_spending: { category: string; total_paise: string }[];
  monthly_trends: { month: string; income_paise: number; expense_paise: number }[];
}

class FinanceApiService {
  async askFinanceChat(body: {
    question: string;
    previous: unknown;
    lastQuestion?: string;
    hidden: boolean;
  }, token: string, signal: AbortSignal): Promise<{ answer: string; plan: unknown }> {
    const response = await fetch(`${API_BASE_URL}/insights/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      signal,
      cache: 'no-store',
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message ?? 'Local AI chat is unavailable.');
    return result;
  }

  async importCsv(account: string, csv: string, token: string): Promise<{ imported: number; duplicates: number }> {
    const response = await fetch(`${API_BASE_URL}/imports/csv`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ account_id: account, csv }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message ?? 'Unable to import this file.');
    return result;
  }

  async getInsights<T>(path: 'summary' | 'predictions' | 'balance-history', token: string, signal?: AbortSignal): Promise<T> {
    const response = await fetch(`${API_BASE_URL}/insights/${path}`, {
      method: path === 'balance-history' ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${token}` },
      signal,
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('Financial insights could not be loaded.');
    return response.json();
  }
  private authToken: string | null = null;
  private isDemoMode: boolean = false;

  setAuthToken(token: string | null): void {
    this.authToken = token;
  }

  getAuthToken(): string | null {
    return this.authToken;
  }

  setDemoMode(isDemo: boolean): void {
    this.isDemoMode = isDemo;
  }

  getDemoMode(): boolean {
    return this.isDemoMode;
  }

  private getHeaders(): HeadersInit {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }
    return headers;
  }

  // --- LOCAL STORAGE HELPERS (FOR DEMO MODE) ---
  private getStored<T>(key: string, defaultValue: T): T {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch {
      return defaultValue;
    }
  }

  private setStored<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn('Storage quota exceeded or unavailable', e);
    }
  }

  // ==========================================
  // --- ACCOUNTS ---
  // ==========================================
  async getAccounts(): Promise<Account[]> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/accounts`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error((errData as any).message || `Failed to load accounts (HTTP ${res.status})`);
      }
      const data = await res.json();
      if (data.success && Array.isArray(data.accounts)) {
        return data.accounts.map((r: any): Account => ({
          id: String(r.id),
          name: r.name,
          type: r.account_type,
          institution: r.institution || '',
          mask: r.mask || '\u2022\u2022\u2022\u2022',
          balance: Number(r.balance_paise) / 100,
          currency: r.currency || 'INR',
          creditLimit: r.credit_limit_paise ? Number(r.credit_limit_paise) / 100 : undefined,
          color: r.color || '#42D392',
          accentColor: r.color || '#42D392',
          isDemo: false,
        }));
      }
      return [];
    }
    // Only return demo data if in explicit demo mode
    if (this.isDemoMode) {
      return this.getStored<Account[]>(STORAGE_KEYS.ACCOUNTS, INITIAL_ACCOUNTS);
    }
    return [];
  }

  async createAccount(acc: Omit<Account, 'id'>): Promise<Account> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/accounts`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          name: acc.name,
          account_type: acc.type,
          institution: acc.institution,
          balance_paise: Math.round(acc.balance * 100),
          currency: acc.currency || 'INR',
          mask: acc.mask,
          color: acc.color,
          credit_limit_paise: acc.creditLimit ? Math.round(acc.creditLimit * 100) : 0,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Failed to create account (HTTP ${res.status})`);
      }
      const data = await res.json();
      const r = data.account;
      return {
        id: String(r.id),
        name: r.name,
        type: r.account_type,
        institution: r.institution || '',
        mask: r.mask || '••••',
        balance: Number(r.balance_paise) / 100,
        currency: r.currency || 'INR',
        creditLimit: r.credit_limit_paise ? Number(r.credit_limit_paise) / 100 : undefined,
        color: r.color || '#42D392',
        accentColor: r.color || '#42D392',
        isDemo: false,
      };
    }

    // Explicit demo/local mode only
    const accounts = await this.getAccounts();
    const newAccount: Account = {
      ...acc,
      id: `acc_${Date.now()}`,
      isDemo: true,
    };
    const updated = [newAccount, ...accounts];
    this.setStored(STORAGE_KEYS.ACCOUNTS, updated);
    return newAccount;
  }

  async updateAccount(id: string, updates: Partial<Account>): Promise<void> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/accounts/${id}`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify({
          name: updates.name,
          account_type: updates.type,
          institution: updates.institution,
          mask: updates.mask,
          color: updates.color,
          credit_limit_paise: updates.creditLimit !== undefined ? Math.round(updates.creditLimit * 100) : undefined,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Failed to update account (HTTP ${res.status})`);
      }
      return;
    }

    const accounts = await this.getAccounts();
    const updated = accounts.map((a) => (a.id === id ? { ...a, ...updates } : a));
    this.setStored(STORAGE_KEYS.ACCOUNTS, updated);
  }

  async deleteAccount(id: string): Promise<void> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/accounts/${id}`, {
        method: 'DELETE',
        headers: this.getHeaders(),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Failed to delete account (HTTP ${res.status})`);
      }
      return;
    }

    const accounts = await this.getAccounts();
    const updated = accounts.filter((a) => a.id !== id);
    this.setStored(STORAGE_KEYS.ACCOUNTS, updated);
  }

  async transferBetweenAccounts(
    fromAccountId: string,
    toAccountId: string,
    amountRupees: number,
    description?: string
  ): Promise<void> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/accounts/transfer`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          from_account_id: fromAccountId,
          to_account_id: toAccountId,
          amount_paise: Math.round(amountRupees * 100),
          description,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Transfer failed');
      }
      return;
    }

    // Local fallback
    const accounts = await this.getAccounts();
    const updated = accounts.map((a) => {
      if (a.id === fromAccountId) return { ...a, balance: a.balance - amountRupees };
      if (a.id === toAccountId) return { ...a, balance: a.balance + amountRupees };
      return a;
    });
    this.setStored(STORAGE_KEYS.ACCOUNTS, updated);
  }

  // ==========================================
  // --- TRANSACTIONS ---
  // ==========================================
  async getTransactions(): Promise<Transaction[]> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/transactions?limit=100`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || `Failed to load transactions (HTTP ${res.status})`);
      }
      const data = await res.json();
      if (data.success && Array.isArray(data.transactions)) {
        return data.transactions.map((r: any): Transaction => ({
          id: String(r.id),
          accountId: String(r.account_id),
          toAccountId: r.to_account_id ? String(r.to_account_id) : undefined,
          type: r.type,
          amount: Number(r.amount_paise) / 100,
          category: r.category,
          merchant: r.merchant || r.description || 'Unknown',
          date: typeof r.transaction_date === 'string' ? r.transaction_date.split('T')[0] : r.transaction_date,
          status: r.status || 'cleared',
          notes: r.notes || r.description || undefined,
        }));
      }
      return [];
    }
    // Only return demo data if in explicit demo mode
    if (this.isDemoMode) {
      return this.getStored<Transaction[]>(STORAGE_KEYS.TRANSACTIONS, INITIAL_TRANSACTIONS);
    }
    return [];
  }

  async createTransaction(tx: Omit<Transaction, 'id'>): Promise<Transaction> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/transactions`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          account_id: tx.accountId,
          type: tx.type,
          amount_paise: Math.round(tx.amount * 100),
          category: tx.category,
          description: tx.notes || tx.merchant,
          merchant: tx.merchant,
          notes: tx.notes,
          transaction_date: tx.date,
          status: tx.status,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Failed to create transaction (HTTP ${res.status})`);
      }
      const data = await res.json();
      const r = data.transaction;
      return {
        id: String(r.id),
        accountId: String(r.account_id),
        toAccountId: r.to_account_id ? String(r.to_account_id) : undefined,
        type: r.type,
        amount: Number(r.amount_paise) / 100,
        category: r.category,
        merchant: r.merchant || r.description,
        date: r.transaction_date,
        status: r.status,
        notes: r.notes,
      };
    }

    // Explicit demo/local mode only
    const transactions = await this.getTransactions();
    const newTx: Transaction = {
      ...tx,
      id: `tx_${Date.now()}`,
    };
    const updated = [newTx, ...transactions];
    this.setStored(STORAGE_KEYS.TRANSACTIONS, updated);
    return newTx;
  }

  async updateTransaction(id: string, updates: Partial<Transaction>): Promise<void> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/transactions/${id}`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify({
          account_id: updates.accountId,
          type: updates.type,
          amount_paise: updates.amount !== undefined ? Math.round(updates.amount * 100) : undefined,
          category: updates.category,
          description: updates.notes || updates.merchant,
          merchant: updates.merchant,
          notes: updates.notes,
          transaction_date: updates.date,
          status: updates.status,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Failed to update transaction (HTTP ${res.status})`);
      }
      return;
    }

    const transactions = await this.getTransactions();
    const updated = transactions.map((t) => (t.id === id ? { ...t, ...updates } : t));
    this.setStored(STORAGE_KEYS.TRANSACTIONS, updated);
  }

  async deleteTransaction(id: string): Promise<void> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/transactions/${id}`, {
        method: 'DELETE',
        headers: this.getHeaders(),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Failed to delete transaction (HTTP ${res.status})`);
      }
      return;
    }

    const transactions = await this.getTransactions();
    const updated = transactions.filter((t) => t.id !== id);
    this.setStored(STORAGE_KEYS.TRANSACTIONS, updated);
  }

  async exportCsv(): Promise<void> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/transactions/export`, {
        headers: this.getHeaders(),
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `transactions_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        return;
      }
    }

    // Local fallback CSV export
    const txs = await this.getTransactions();
    let csv = 'ID,Date,Merchant,Type,Category,Amount (INR),Status\r\n';
    for (const t of txs) {
      csv += `"${t.id}","${t.date}","${t.merchant}","${t.type}","${t.category}",${t.amount},"${t.status}"\r\n`;
    }
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'transactions_demo.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  // ==========================================
  // --- BUDGETS ---
  // ==========================================
  async getBudgets(): Promise<Budget[]> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/budgets`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || `Failed to load budgets (HTTP ${res.status})`);
      }
      const data = await res.json();
      if (data.success && Array.isArray(data.budgets)) {
        return data.budgets.map((r: any): Budget => ({
          id: String(r.id),
          category: r.category,
          monthlyLimit: Number(r.limit_paise) / 100,
          alertThreshold: Number(r.alert_threshold) || 0.8,
          notes: r.notes || undefined,
        }));
      }
      return [];
    }
    // Only return demo data if in explicit demo mode
    if (this.isDemoMode) {
      return this.getStored<Budget[]>(STORAGE_KEYS.BUDGETS, INITIAL_BUDGETS);
    }
    return [];
  }

  async createBudget(b: Omit<Budget, 'id'>): Promise<Budget> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/budgets`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          category: b.category,
          limit_paise: Math.round(b.monthlyLimit * 100),
          alert_threshold: b.alertThreshold || 0.8,
          notes: b.notes,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Failed to create budget (HTTP ${res.status})`);
      }
      const data = await res.json();
      const r = data.budget;
      return {
        id: String(r.id),
        category: r.category,
        monthlyLimit: Number(r.limit_paise) / 100,
        alertThreshold: Number(r.alert_threshold) || 0.8,
        notes: r.notes,
      };
    }

    // Explicit demo/local mode only
    const budgets = await this.getBudgets();
    const newB: Budget = { ...b, id: `b_${Date.now()}` };
    const updated = [newB, ...budgets];
    this.setStored(STORAGE_KEYS.BUDGETS, updated);
    return newB;
  }

  async updateBudget(id: string, updates: Partial<Budget>): Promise<void> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/budgets/${id}`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify({
          category: updates.category,
          limit_paise: updates.monthlyLimit !== undefined ? Math.round(updates.monthlyLimit * 100) : undefined,
          alert_threshold: updates.alertThreshold,
          notes: updates.notes,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Failed to update budget (HTTP ${res.status})`);
      }
      return;
    }

    const budgets = await this.getBudgets();
    const updated = budgets.map((b) => (b.id === id ? { ...b, ...updates } : b));
    this.setStored(STORAGE_KEYS.BUDGETS, updated);
  }

  async deleteBudget(id: string): Promise<void> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/budgets/${id}`, {
        method: 'DELETE',
        headers: this.getHeaders(),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Failed to delete budget (HTTP ${res.status})`);
      }
      return;
    }

    const budgets = await this.getBudgets();
    const updated = budgets.filter((b) => b.id !== id);
    this.setStored(STORAGE_KEYS.BUDGETS, updated);
  }

  // ==========================================
  // --- SAVINGS GOALS ---
  // ==========================================
  async getSavingsGoals(): Promise<SavingsGoal[]> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/goals`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || `Failed to load goals (HTTP ${res.status})`);
      }
      const data = await res.json();
      if (data.success && Array.isArray(data.goals)) {
        return data.goals.map((r: any): SavingsGoal => ({
          id: String(r.id),
          title: r.name,
          targetAmount: Number(r.target_paise) / 100,
          currentAmount: Number(r.saved_paise || 0) / 100,
          monthlyContribution: r.monthly_contribution_paise == null ? undefined : Number(r.monthly_contribution_paise) / 100,
          targetDate: r.target_date || '',
          category: r.category || 'General',
          color: r.color || '#42D392',
          iconName: r.icon_name || 'Target',
          notes: r.notes || undefined,
        }));
      }
      return [];
    }
    // Only return demo data if in explicit demo mode
    if (this.isDemoMode) {
      return this.getStored<SavingsGoal[]>(STORAGE_KEYS.GOALS, INITIAL_SAVINGS_GOALS);
    }
    return [];
  }

  async createGoal(g: Omit<SavingsGoal, 'id'>): Promise<SavingsGoal> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/goals`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          name: g.title,
          target_paise: Math.round(g.targetAmount * 100),
          saved_paise: Math.round(g.currentAmount * 100),
          target_date: g.targetDate,
          category: g.category,
          color: g.color,
          icon_name: g.iconName,
          notes: g.notes,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Failed to create goal (HTTP ${res.status})`);
      }
      const data = await res.json();
      const r = data.goal;
      return {
        id: String(r.id),
        title: r.name,
        targetAmount: Number(r.target_paise) / 100,
        currentAmount: Number(r.saved_paise || 0) / 100,
        targetDate: r.target_date,
        category: r.category,
        color: r.color,
        iconName: r.icon_name,
        notes: r.notes,
      };
    }

    const goals = await this.getSavingsGoals();
    const newG: SavingsGoal = { ...g, id: `g_${Date.now()}` };
    const updated = [newG, ...goals];
    this.setStored(STORAGE_KEYS.GOALS, updated);
    return newG;
  }

  async updateGoal(id: string, updates: Partial<SavingsGoal>): Promise<void> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/goals/${id}`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify({
          name: updates.title,
          target_paise: updates.targetAmount !== undefined ? Math.round(updates.targetAmount * 100) : undefined,
          saved_paise: updates.currentAmount !== undefined ? Math.round(updates.currentAmount * 100) : undefined,
          target_date: updates.targetDate,
          category: updates.category,
          color: updates.color,
          icon_name: updates.iconName,
          notes: updates.notes,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Failed to update goal (HTTP ${res.status})`);
      }
      return;
    }

    const goals = await this.getSavingsGoals();
    const updated = goals.map((g) => (g.id === id ? { ...g, ...updates } : g));
    this.setStored(STORAGE_KEYS.GOALS, updated);
  }

  async deleteGoal(id: string): Promise<void> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/goals/${id}`, {
        method: 'DELETE',
        headers: this.getHeaders(),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Failed to delete goal (HTTP ${res.status})`);
      }
      return;
    }

    const goals = await this.getSavingsGoals();
    const updated = goals.filter((g) => g.id !== id);
    this.setStored(STORAGE_KEYS.GOALS, updated);
  }

  async contributeToGoal(
    goalId: string,
    accountId: string,
    amountRupees: number
  ): Promise<void> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/goals/${goalId}/contribute`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          account_id: accountId,
          amount_paise: Math.round(amountRupees * 100),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || `Contribution failed (HTTP ${res.status})`);
      }
      return;
    }

    // Local fallback
    const goals = await this.getSavingsGoals();
    const updated = goals.map((g) =>
      g.id === goalId ? { ...g, currentAmount: g.currentAmount + amountRupees } : g
    );
    this.setStored(STORAGE_KEYS.GOALS, updated);
  }

  // ==========================================
  // --- UPCOMING BILLS ---
  // ==========================================
  async getUpcomingBills(): Promise<UpcomingBill[]> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/bills`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || `Failed to load bills (HTTP ${res.status})`);
      }
      const data = await res.json();
      if (data.success && Array.isArray(data.bills)) {
        return data.bills.map((r: any): UpcomingBill => ({
          id: String(r.id),
          title: r.name,
          merchant: r.merchant || r.name,
          amount: Number(r.amount_paise) / 100,
          dueDate: typeof r.due_date === 'string' ? r.due_date.split('T')[0] : r.due_date,
          cadence: r.cadence || 'monthly',
          category: r.category || 'Utilities & Services',
          autoPay: Boolean(r.auto_pay),
          isPaidThisPeriod: r.status === 'paid',
          paidDate: r.paid_date || undefined,
          linkedAccountId: String(r.account_id || ''),
        }));
      }
      return [];
    }
    // Only return demo data if in explicit demo mode
    if (this.isDemoMode) {
      return this.getStored<UpcomingBill[]>(STORAGE_KEYS.BILLS, INITIAL_UPCOMING_BILLS);
    }
    return [];
  }

  async createBill(b: Omit<UpcomingBill, 'id'>): Promise<UpcomingBill> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/bills`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          name: b.title,
          amount_paise: Math.round(b.amount * 100),
          due_date: b.dueDate,
          is_recurring: b.cadence !== 'one-time',
          status: b.isPaidThisPeriod ? 'paid' : 'upcoming',
          account_id: b.linkedAccountId || null,
          merchant: b.merchant,
          category: b.category,
          cadence: b.cadence,
          auto_pay: b.autoPay,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Failed to create bill (HTTP ${res.status})`);
      }
      const data = await res.json();
      const r = data.bill;
      return {
        id: String(r.id),
        title: r.name,
        merchant: r.merchant || r.name,
        amount: Number(r.amount_paise) / 100,
        dueDate: r.due_date,
        cadence: r.cadence,
        category: r.category,
        autoPay: r.auto_pay,
        isPaidThisPeriod: r.status === 'paid',
        linkedAccountId: String(r.account_id || ''),
      };
    }

    const bills = await this.getUpcomingBills();
    const newBill: UpcomingBill = { ...b, id: `bill_${Date.now()}` };
    const updated = [newBill, ...bills];
    this.setStored(STORAGE_KEYS.BILLS, updated);
    return newBill;
  }

  async updateBill(id: string, updates: Partial<UpcomingBill>): Promise<void> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/bills/${id}`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify({
          name: updates.title,
          amount_paise: updates.amount !== undefined ? Math.round(updates.amount * 100) : undefined,
          due_date: updates.dueDate,
          status: updates.isPaidThisPeriod !== undefined ? (updates.isPaidThisPeriod ? 'paid' : 'upcoming') : undefined,
          account_id: updates.linkedAccountId || null,
          merchant: updates.merchant,
          category: updates.category,
          cadence: updates.cadence,
          auto_pay: updates.autoPay,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Failed to update bill (HTTP ${res.status})`);
      }
      return;
    }

    const bills = await this.getUpcomingBills();
    const updated = bills.map((b) => (b.id === id ? { ...b, ...updates } : b));
    this.setStored(STORAGE_KEYS.BILLS, updated);
  }

  async deleteBill(id: string): Promise<void> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/bills/${id}`, {
        method: 'DELETE',
        headers: this.getHeaders(),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Failed to delete bill (HTTP ${res.status})`);
      }
      return;
    }

    const bills = await this.getUpcomingBills();
    const updated = bills.filter((b) => b.id !== id);
    this.setStored(STORAGE_KEYS.BILLS, updated);
  }

  async payBill(id: string, accountId: string): Promise<void> {
    if (this.authToken) {
      const res = await fetch(`${API_BASE_URL}/bills/${id}/pay`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          account_id: accountId,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Bill settlement failed');
      }
      return;
    }

    // Local fallback
    const bills = await this.getUpcomingBills();
    const updated = bills.map((b) =>
      b.id === id ? { ...b, isPaidThisPeriod: true, paidDate: new Date().toISOString().split('T')[0] } : b
    );
    this.setStored(STORAGE_KEYS.BILLS, updated);
  }

  // ==========================================
  // --- USER SETTINGS ---
  // ==========================================
  async getSettings(): Promise<UserSettings> {
    if (this.isDemoMode) {
      return this.getStored<UserSettings>(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS);
    }
    const cleanDefaultSettings: UserSettings = {
      currency: 'INR',
      locale: 'en-IN',
      dateFormat: 'DD/MM/YYYY',
      privacyMode: false,
      showEditorialHero: true,
      cinematicMode: false,
      monthlyIncomeBaseline: 0,
      userProfile: {
        name: '',
        role: '',
        location: '',
        email: '',
      },
    };
    return this.getStored<UserSettings>(STORAGE_KEYS.SETTINGS, cleanDefaultSettings);
  }

  async saveSettings(settings: UserSettings): Promise<void> {
    this.setStored(STORAGE_KEYS.SETTINGS, settings);
  }

  // ==========================================
  // --- DYNAMIC SUMMARY CALCULATION ---
  // ==========================================
  computeFinancialSummary(
    accounts: Account[],
    transactions: Transaction[],
    budgets: Budget[],
    demoMode: boolean,
    recorded?: RecordedSummary | null
  ): FinancialSummary {
    let totalLiquidCash = 0;
    let totalInvestments = 0;
    let totalLiabilities = 0;

    for (const acc of accounts) {
      if (acc.type === 'checking' || acc.type === 'savings' || acc.type === 'wallet') {
        if (acc.balance >= 0) totalLiquidCash += acc.balance;
        else totalLiabilities += Math.abs(acc.balance);
      } else if (acc.type === 'investment') {
        totalInvestments += acc.balance;
      } else if (acc.type === 'credit') {
        totalLiabilities += Math.abs(acc.balance);
      }
    }

    if (recorded) {
      totalLiquidCash = Number(recorded.liquid_paise) / 100;
      totalInvestments = Number(recorded.investment_paise) / 100;
      totalLiabilities = Number(recorded.liability_paise) / 100;
    }
    const totalNetWorth = recorded ? Number(recorded.total_balance_paise) / 100 : totalLiquidCash + totalInvestments - totalLiabilities;

    // Filter transactions for current month
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    let monthlyIncome = 0;
    let monthlyExpenses = 0;
    let hasDemoMonthActivity = false;
    const categorySpendMap: Record<string, number> = {};

    for (const tx of transactions) {
      const txDate = new Date(tx.date);
      const isCurrentMonth =
        txDate.getFullYear() === currentYear && txDate.getMonth() === currentMonth;

      if (isCurrentMonth && tx.type !== 'transfer') {
        hasDemoMonthActivity = true;
        if (tx.type === 'income') {
          monthlyIncome += tx.amount;
        } else if (tx.type === 'expense') {
          monthlyExpenses += tx.amount;
          categorySpendMap[tx.category] = (categorySpendMap[tx.category] || 0) + tx.amount;
        }
      }
    }

    if (!demoMode) {
      monthlyIncome = Number(recorded?.monthly_income_paise ?? 0) / 100;
      monthlyExpenses = Number(recorded?.monthly_expenses_paise ?? 0) / 100;
      for (const category of Object.keys(categorySpendMap)) delete categorySpendMap[category];
      for (const entry of recorded?.category_spending ?? []) {
        categorySpendMap[entry.category || 'Other'] = Number(entry.total_paise) / 100;
      }
    }
    const netMonthlyCashFlow = recorded ? Number(recorded.net_savings_paise) / 100 : monthlyIncome - monthlyExpenses;
    const savingsRate = recorded ? recorded.savings_rate : monthlyIncome > 0 ? (netMonthlyCashFlow / monthlyIncome) * 100 : null;

    const categoryColors: Record<string, string> = {
      'Housing & Rent': '#42D392',
      'Food & Dining': '#60A5FA',
      'Tech, Cloud & Tools': '#A78BFA',
      'Shopping & Lifestyle': '#F472B6',
      'Transportation': '#E5A84B',
      'Utilities & Services': '#34D399',
      'Health & Fitness': '#F87171',
      'Investments & Returns': '#38BDF8',
      'Other': '#94A3B8',
    };

    const categoryBreakdown: CategorySpendSummary[] = Object.entries(categorySpendMap)
      .map(([cat, amount]) => {
        const budgetItem = budgets.find((b) => b.category === cat);
        return {
          category: cat as any,
          amount,
          percentage: monthlyExpenses > 0 ? (amount / monthlyExpenses) * 100 : 0,
          budgetLimit: budgetItem?.monthlyLimit,
          color: categoryColors[cat] || '#818CF8',
        };
      })
      .sort((a, b) => b.amount - a.amount);

    const monthlyBudgetTotal = budgets.reduce((sum, b) => sum + b.monthlyLimit, 0);
    const monthlyBudgetSpent = categoryBreakdown.reduce((total, entry) => total + (entry.budgetLimit ? entry.amount : 0), 0);
    const budgetUtilizationPercent =
      monthlyBudgetTotal > 0 ? (monthlyBudgetSpent / monthlyBudgetTotal) * 100 : 0;

    return {
      totalNetWorth,
      totalLiquidCash,
      totalInvestments,
      totalLiabilities,
      monthlyIncome,
      monthlyExpenses,
      netMonthlyCashFlow,
      savingsRate,
      hasMonthlyHistory: recorded?.has_current_month_history ?? (demoMode && hasDemoMonthActivity),
      monthlyBudgetTotal,
      monthlyBudgetSpent,
      budgetUtilizationPercent,
      historicalNetWorth: demoMode ? HISTORICAL_NET_WORTH : [],
      monthlyCashFlows: demoMode ? MONTHLY_CASH_FLOWS : (recorded?.monthly_trends ?? []).map(row => {
        const date = new Date(row.month + '-01T00:00:00Z');
        return {
          month: date.toLocaleString('en-IN', { month: 'short', timeZone: 'UTC' }),
          year: date.getUTCFullYear(),
          income: row.income_paise / 100,
          expenses: row.expense_paise / 100,
          netSavings: (row.income_paise - row.expense_paise) / 100,
          savingsRate: row.income_paise > 0 ? 100 * (row.income_paise - row.expense_paise) / row.income_paise : null,
        };
      }),
      categoryBreakdown,
    };
  }

  async resetToDemoSeed(): Promise<void> {
    this.setStored(STORAGE_KEYS.ACCOUNTS, INITIAL_ACCOUNTS);
    this.setStored(STORAGE_KEYS.TRANSACTIONS, INITIAL_TRANSACTIONS);
    this.setStored(STORAGE_KEYS.BUDGETS, INITIAL_BUDGETS);
    this.setStored(STORAGE_KEYS.GOALS, INITIAL_SAVINGS_GOALS);
    this.setStored(STORAGE_KEYS.BILLS, INITIAL_UPCOMING_BILLS);
    this.setStored(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS);
  }
}

export const financeApi = new FinanceApiService();
