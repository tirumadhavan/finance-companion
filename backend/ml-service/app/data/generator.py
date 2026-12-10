"""
Synthetic Indian Personal Finance Generator
Generates realistic financial activities across 6 archetypes using integer paise.
"""

import random
from datetime import datetime, date, timedelta
from typing import List, Dict, Any, Tuple
from faker import Faker
import pandas as pd
import numpy as np

fake = Faker('en_IN')

# Finance Companion Taxonomy
TRANSACTION_TYPES = ['income', 'expense', 'transfer']
CATEGORIES = [
    'Salary & Earnings',
    'Investments & Returns',
    'Housing & Rent',
    'Food & Dining',
    'Transportation',
    'Tech, Cloud & Tools',
    'Utilities & Services',
    'Shopping & Lifestyle',
    'Entertainment',
    'Health & Fitness',
    'Education & Books',
    'Savings & Transfers',
    'Other'
]

PROFILES = [
    'salaried_employee',
    'college_student',
    'freelancer',
    'high_spender',
    'disciplined_saver',
    'financially_stressed'
]

INDIAN_MERCHANTS = {
    'Food & Dining': [
        'Swiggy Online Food', 'Zomato Delivery', 'Blinkit Quick Commerce',
        'Zepto Groceries', 'Nature Basket', 'Starbucks Coffee', 'Third Wave Coffee',
        'Toit Brewpub', 'Chai Point', 'Haldiram Sweets & Snacks', 'Empire Restaurant'
    ],
    'Housing & Rent': [
        'House Owner Rent Transfer', 'Nobroker Society Maintenance', 'Apartment Association Dues'
    ],
    'Transportation': [
        'Uber Rides India', 'Ola Cabs Bengaluru', 'Namma Metro Smart Card Recharge',
        'Indian Oil Petrol Bunk', 'Shell Fuel Station', 'Fastag Toll Recharge'
    ],
    'Tech, Cloud & Tools': [
        'GitHub Copilot Enterprise', 'AWS Cloud Infrastructure', 'Cursor AI Tooling',
        'Google One Storage', 'DigitalOcean Droplets', 'JetBrains IDE License'
    ],
    'Utilities & Services': [
        'Bescom Electricity Online', 'Airtel Broadband Fiber', 'Jio Postpaid Mobile',
        'Adani Electricity Mumbai', 'BWSSB Water Supply', 'Indane Gas Booking'
    ],
    'Shopping & Lifestyle': [
        'Amazon India Marketplace', 'Flipkart Internet Private Ltd', 'Myntra Fashion',
        'Zara Koramangala Store', 'H&M Phoenix Marketcity', 'Decathlon Sports'
    ],
    'Entertainment': [
        'Netflix India Streaming', 'Spotify Premium Individual', 'BookMyShow Movies',
        'Disney+ Hotstar Annual', 'SonyLIV Entertainment', 'Apple Music Family'
    ],
    'Health & Fitness': [
        'Cult.fit Gym & Fitness', 'Apollo Pharmacy Medicines', '1mg Healthcare Online',
        'Practo Consultation', 'Dr Lal PathLabs', 'Fast&Up Nutrition'
    ],
    'Education & Books': [
        'Coursera Specialization', 'Udemy Course Purchase', 'Sapna Book House',
        'Kindle E-Books', 'Pluralsight Skills Subscription'
    ],
    'Investments & Returns': [
        'Zerodha Broking SIP', 'Groww Mutual Funds NACH', 'Kuvera Direct Fund',
        'Smallcase Technologies', 'Wipro Quarterly Dividend', 'Infosys Dividend Credit'
    ],
    'Savings & Transfers': [
        'HDFC to ICICI Savings Transfer', 'Self Vault Deposit', 'Liquid Emergency Fund Top-up'
    ],
    'Other': [
        'Local Kirana Store UPI', 'Neighborhood Drycleaners', 'Society Barber Shop', 'Pet Supplies Store'
    ]
}


class SyntheticDataGenerator:
    def __init__(self, num_users: int = 100, num_months: int = 18, seed: int = 42, anomaly_rate: float = 0.03):
        self.num_users = num_users
        self.num_months = num_months
        self.seed = seed
        self.anomaly_rate = anomaly_rate
        random.seed(seed)
        np.random.seed(seed)
        Faker.seed(seed)
        
        # Calculate date range (ending at current month - 1 or fixed end date)
        # End date: 2026-10-31
        self.end_date = date(2026, 10, 31)
        # Start date: approximately num_months ago
        total_days = int(num_months * 30.4)
        self.start_date = self.end_date - timedelta(days=total_days)

    def _generate_user_profiles(self) -> List[Dict[str, Any]]:
        users = []
        archetype_cycle = list(PROFILES)
        
        for i in range(self.num_users):
            user_id = f"usr_{i+1:04d}"
            profile_type = archetype_cycle[i % len(archetype_cycle)]
            name = fake.name()
            city = random.choice(['Bengaluru', 'Mumbai', 'Delhi NCR', 'Hyderabad', 'Pune', 'Chennai'])
            
            # Profile parameters in Paise (₹1 = 100 paise)
            if profile_type == 'salaried_employee':
                income_base = random.randint(70_000_00, 250_000_00)  # ₹70k - ₹2.5L
                expense_ratio = random.uniform(0.45, 0.65)
                savings_intent = 'high'
            elif profile_type == 'college_student':
                income_base = random.randint(10_000_00, 30_000_00)   # ₹10k - ₹30k pocket money/stipend
                expense_ratio = random.uniform(0.85, 1.05)
                savings_intent = 'low'
            elif profile_type == 'freelancer':
                income_base = random.randint(40_000_00, 350_000_00)  # Volatile
                expense_ratio = random.uniform(0.40, 0.70)
                savings_intent = 'medium'
            elif profile_type == 'high_spender':
                income_base = random.randint(200_000_00, 600_000_00) # ₹2L - ₹6L
                expense_ratio = random.uniform(0.80, 1.15)            # Often burns full income
                savings_intent = 'low'
            elif profile_type == 'disciplined_saver':
                income_base = random.randint(80_000_00, 300_000_00)  # ₹80k - ₹3L
                expense_ratio = random.uniform(0.25, 0.45)            # High savings rate 55-75%
                savings_intent = 'very_high'
            else:  # financially_stressed
                income_base = random.randint(30_000_00, 80_000_00)   # ₹30k - ₹80k
                expense_ratio = random.uniform(0.95, 1.40)            # Chronic negative cash flow
                savings_intent = 'zero'

            users.append({
                'user_id': user_id,
                'name': name,
                'email': f"{user_id}@{fake.free_email_domain()}",
                'city': city,
                'profile_type': profile_type,
                'monthly_income_base_paise': income_base,
                'expense_ratio': round(expense_ratio, 2),
                'savings_intent': savings_intent
            })
        return users

    def generate(self) -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, pd.DataFrame]:
        """
        Executes full synthetic dataset generation.
        Returns:
            (df_transactions, df_users, df_monthly_agg, df_anomalies)
        """
        user_profiles = self._generate_user_profiles()
        all_transactions = []
        all_anomalies = []
        
        tx_counter = 1

        for user in user_profiles:
            u_id = user['user_id']
            p_type = user['profile_type']
            base_income = user['monthly_income_base_paise']
            
            # Primary accounts: Bank checking + Savings/Credit
            acc_primary = f"acc_{u_id}_01"
            acc_secondary = f"acc_{u_id}_02"
            
            # Generate calendar months
            current_date = self.start_date
            while current_date <= self.end_date:
                year = current_date.year
                month = current_date.month
                
                # Days in month
                if month in [1, 3, 5, 7, 8, 10, 12]:
                    days_in_month = 31
                elif month in [4, 6, 9, 11]:
                    days_in_month = 30
                else:
                    days_in_month = 29 if (year % 4 == 0 and year % 100 != 0) or (year % 400 == 0) else 28

                # 1. Income Generation
                if p_type == 'salaried_employee' or p_type == 'disciplined_saver' or p_type == 'high_spender':
                    # Single monthly paycheck on 1st or last day
                    pay_day = min(1, days_in_month)
                    pay_date = date(year, month, pay_day).isoformat()
                    # Add tiny random variance (bonus or deduction)
                    salary_amount = int(base_income * random.uniform(0.98, 1.02))
                    tx_id = f"tx_{tx_counter:07d}"
                    tx_counter += 1
                    all_transactions.append({
                        'transaction_id': tx_id,
                        'user_id': u_id,
                        'account_id': acc_primary,
                        'to_account_id': None,
                        'type': 'income',
                        'amount_paise': salary_amount,
                        'category': 'Salary & Earnings',
                        'merchant': 'Corporate Employer Salary Credit',
                        'description': 'Monthly salary payroll credit',
                        'transaction_date': pay_date,
                        'status': 'cleared',
                        'is_anomaly': False,
                        'anomaly_reason': None
                    })
                elif p_type == 'college_student':
                    # 1-2 pocket money/allowance transfers
                    for _ in range(random.choice([1, 2])):
                        p_day = random.randint(1, min(10, days_in_month))
                        amt = int(base_income * random.uniform(0.4, 0.7))
                        tx_id = f"tx_{tx_counter:07d}"
                        tx_counter += 1
                        all_transactions.append({
                            'transaction_id': tx_id,
                            'user_id': u_id,
                            'account_id': acc_primary,
                            'to_account_id': None,
                            'type': 'income',
                            'amount_paise': amt,
                            'category': 'Salary & Earnings',
                            'merchant': 'Parents UPI Transfer',
                            'description': 'Monthly educational support & allowance',
                            'transaction_date': date(year, month, p_day).isoformat(),
                            'status': 'cleared',
                            'is_anomaly': False,
                            'anomaly_reason': None
                        })
                elif p_type == 'freelancer':
                    # 2-5 irregular client milestone payments
                    num_invoices = random.randint(2, 5)
                    for _ in range(num_invoices):
                        p_day = random.randint(1, days_in_month)
                        amt = int((base_income / num_invoices) * random.uniform(0.6, 1.5))
                        tx_id = f"tx_{tx_counter:07d}"
                        tx_counter += 1
                        all_transactions.append({
                            'transaction_id': tx_id,
                            'user_id': u_id,
                            'account_id': acc_primary,
                            'to_account_id': None,
                            'type': 'income',
                            'amount_paise': amt,
                            'category': 'Salary & Earnings',
                            'merchant': random.choice(['Upwork Escrow Inc', 'Razorpay Client Settlement', 'International Wire Credit']),
                            'description': 'Client contract milestone payment',
                            'transaction_date': date(year, month, p_day).isoformat(),
                            'status': 'cleared',
                            'is_anomaly': False,
                            'anomaly_reason': None
                        })
                else: # financially_stressed
                    p_day = min(1, days_in_month)
                    salary_amount = int(base_income * random.uniform(0.95, 1.05))
                    tx_id = f"tx_{tx_counter:07d}"
                    tx_counter += 1
                    all_transactions.append({
                        'transaction_id': tx_id,
                        'user_id': u_id,
                        'account_id': acc_primary,
                        'to_account_id': None,
                        'type': 'income',
                        'amount_paise': salary_amount,
                        'category': 'Salary & Earnings',
                        'merchant': 'Retail / Logistics Monthly Salary',
                        'description': 'Monthly wage deposit',
                        'transaction_date': date(year, month, p_day).isoformat(),
                        'status': 'cleared',
                        'is_anomaly': False,
                        'anomaly_reason': None
                    })

                # 2. Fixed Recurring Expenses (Rent, Utilities, Internet)
                if p_type != 'college_student':
                    # Rent on 3rd or 4th
                    rent_amt = int(base_income * random.uniform(0.20, 0.35))
                    tx_id = f"tx_{tx_counter:07d}"
                    tx_counter += 1
                    all_transactions.append({
                        'transaction_id': tx_id,
                        'user_id': u_id,
                        'account_id': acc_primary,
                        'to_account_id': None,
                        'type': 'expense',
                        'amount_paise': rent_amt,
                        'category': 'Housing & Rent',
                        'merchant': random.choice(INDIAN_MERCHANTS['Housing & Rent']),
                        'description': f"Apartment rent for {date(year, month, 1).strftime('%B %Y')}",
                        'transaction_date': date(year, month, min(4, days_in_month)).isoformat(),
                        'status': 'cleared',
                        'is_anomaly': False,
                        'anomaly_reason': None
                    })

                # Utility Bills (Electricity & Internet)
                tx_id = f"tx_{tx_counter:07d}"
                tx_counter += 1
                all_transactions.append({
                    'transaction_id': tx_id,
                    'user_id': u_id,
                    'account_id': acc_primary,
                    'to_account_id': None,
                    'type': 'expense',
                    'amount_paise': random.randint(1_200_00, 3_500_00),
                    'category': 'Utilities & Services',
                    'merchant': random.choice(INDIAN_MERCHANTS['Utilities & Services']),
                    'description': 'Monthly utility electricity payment',
                    'transaction_date': date(year, month, min(10, days_in_month)).isoformat(),
                    'status': 'cleared',
                    'is_anomaly': False,
                    'anomaly_reason': None
                })

                # 3. Disciplined Saver / Salaried: Regular Automated SIP Transfer
                if p_type in ['disciplined_saver', 'salaried_employee']:
                    sip_amt = int(base_income * (0.35 if p_type == 'disciplined_saver' else 0.15))
                    tx_id = f"tx_{tx_counter:07d}"
                    tx_counter += 1
                    all_transactions.append({
                        'transaction_id': tx_id,
                        'user_id': u_id,
                        'account_id': acc_primary,
                        'to_account_id': None,
                        'type': 'expense',
                        'amount_paise': sip_amt,
                        'category': 'Investments & Returns',
                        'merchant': random.choice(INDIAN_MERCHANTS['Investments & Returns'][:3]),
                        'description': 'Automated monthly mutual fund SIP deduction',
                        'transaction_date': date(year, month, min(5, days_in_month)).isoformat(),
                        'status': 'cleared',
                        'is_anomaly': False,
                        'anomaly_reason': None
                    })

                # 4. Inter-Account Transfers (Vault / Emergency Fund)
                if random.random() < 0.40:
                    transfer_amt = random.randint(5_000_00, 25_000_00)
                    t_day = random.randint(1, days_in_month)
                    tx_id = f"tx_{tx_counter:07d}"
                    tx_counter += 1
                    all_transactions.append({
                        'transaction_id': tx_id,
                        'user_id': u_id,
                        'account_id': acc_primary,
                        'to_account_id': acc_secondary,
                        'type': 'transfer',
                        'amount_paise': transfer_amt,
                        'category': 'Savings & Transfers',
                        'merchant': 'Internal Bank Transfer',
                        'description': 'Transfer to high-yield emergency vault',
                        'transaction_date': date(year, month, t_day).isoformat(),
                        'status': 'cleared',
                        'is_anomaly': False,
                        'anomaly_reason': None
                    })

                # 5. Daily Variable Discretionary Micro-transactions (UPI, Dining, Shopping)
                num_variable_txs = random.randint(18, 45)
                for _ in range(num_variable_txs):
                    tx_day = random.randint(1, days_in_month)
                    tx_d = date(year, month, tx_day)
                    
                    # Choose category based on profile
                    if p_type == 'high_spender':
                        cat = random.choices(
                            ['Food & Dining', 'Shopping & Lifestyle', 'Entertainment', 'Transportation', 'Tech, Cloud & Tools'],
                            weights=[0.35, 0.30, 0.15, 0.15, 0.05]
                        )[0]
                        amt = random.randint(800_00, 18_000_00)
                    elif p_type == 'college_student':
                        cat = random.choices(
                            ['Food & Dining', 'Transportation', 'Entertainment', 'Education & Books', 'Other'],
                            weights=[0.50, 0.20, 0.15, 0.10, 0.05]
                        )[0]
                        amt = random.randint(40_00, 800_00)
                    elif p_type == 'disciplined_saver':
                        cat = random.choices(
                            ['Food & Dining', 'Transportation', 'Utilities & Services', 'Health & Fitness', 'Other'],
                            weights=[0.35, 0.25, 0.15, 0.15, 0.10]
                        )[0]
                        amt = random.randint(60_00, 1_500_00)
                    else:
                        cat = random.choices(
                            ['Food & Dining', 'Shopping & Lifestyle', 'Transportation', 'Utilities & Services', 'Other'],
                            weights=[0.40, 0.25, 0.15, 0.10, 0.10]
                        )[0]
                        amt = random.randint(100_00, 4_500_00)

                    # Indian Festive Season Spending Spikes (October / November - Diwali)
                    if month in [10, 11] and cat == 'Shopping & Lifestyle':
                        amt = int(amt * random.uniform(1.8, 3.2))

                    merchant = random.choice(INDIAN_MERCHANTS.get(cat, INDIAN_MERCHANTS['Other']))
                    tx_id = f"tx_{tx_counter:07d}"
                    tx_counter += 1
                    
                    all_transactions.append({
                        'transaction_id': tx_id,
                        'user_id': u_id,
                        'account_id': acc_primary,
                        'to_account_id': None,
                        'type': 'expense',
                        'amount_paise': amt,
                        'category': cat,
                        'merchant': merchant,
                        'description': f"Debit card / UPI transaction at {merchant}",
                        'transaction_date': tx_d.isoformat(),
                        'status': 'cleared',
                        'is_anomaly': False,
                        'anomaly_reason': None
                    })

                # Move to next month
                if month == 12:
                    current_date = date(year + 1, 1, 1)
                else:
                    current_date = date(year, month + 1, 1)

        # 6. Inject Controlled Ground-Truth Anomalies
        df_txs = pd.DataFrame(all_transactions)
        expense_indices = df_txs[df_txs['type'] == 'expense'].index.tolist()
        num_anomalies = int(len(expense_indices) * self.anomaly_rate)
        anomaly_indices = set(random.sample(expense_indices, num_anomalies))
        
        anomaly_records = []
        for idx in anomaly_indices:
            row = df_txs.loc[idx]
            original_amt = row['amount_paise']
            anomaly_type = random.choice([
                'extreme_spike',
                'category_deviation',
                'burst_surge'
            ])
            
            if anomaly_type == 'extreme_spike':
                # 8x to 15x normal spending in this category
                new_amt = int(original_amt * random.uniform(8.0, 15.0))
                reason = "Extreme 10x+ purchase spike atypical for user historical distribution"
            elif anomaly_type == 'category_deviation':
                # Out-of-profile large tech/jewelry luxury buy
                new_amt = int(original_amt * random.uniform(5.0, 9.0))
                reason = "Sudden high-velocity discretionary spending deviation"
            else:
                new_amt = int(original_amt * random.uniform(6.0, 12.0))
                reason = "Unusual transaction burst magnitude outside 99th percentile"

            df_txs.at[idx, 'amount_paise'] = new_amt
            df_txs.at[idx, 'is_anomaly'] = True
            df_txs.at[idx, 'anomaly_reason'] = reason

            anomaly_records.append({
                'transaction_id': df_txs.at[idx, 'transaction_id'],
                'user_id': df_txs.at[idx, 'user_id'],
                'category': df_txs.at[idx, 'category'],
                'original_paise': original_amt,
                'anomalous_paise': new_amt,
                'transaction_date': df_txs.at[idx, 'transaction_date'],
                'anomaly_reason': reason
            })

        df_users = pd.DataFrame(user_profiles)
        df_anomalies = pd.DataFrame(anomaly_records)

        # 7. Compute Monthly Aggregations
        df_txs['month_str'] = df_txs['transaction_date'].str.slice(0, 7)
        
        monthly_groups = []
        for (u_id, m_str), group in df_txs.groupby(['user_id', 'month_str']):
            income = group[group['type'] == 'income']['amount_paise'].sum()
            expenses = group[group['type'] == 'expense']['amount_paise'].sum()
            transfers = group[group['type'] == 'transfer']['amount_paise'].sum()
            net_cash_flow = income - expenses
            
            # True savings rate (unclamped for honest financial reporting)
            savings_rate = round((net_cash_flow / income) * 100, 2) if income > 0 else (0.0 if expenses == 0 else -100.0)
            
            # Category breakdowns
            cat_sums = group[group['type'] == 'expense'].groupby('category')['amount_paise'].sum().to_dict()
            
            rec = {
                'user_id': u_id,
                'month': m_str,
                'income_paise': int(income),
                'expenses_paise': int(expenses),
                'transfers_paise': int(transfers),
                'net_cash_flow_paise': int(net_cash_flow),
                'savings_rate_pct': savings_rate,
                'tx_count': len(group)
            }
            # Append individual category totals
            for c in CATEGORIES:
                rec[f"cat_{c.lower().replace(' ', '_').replace('&', 'and')}"] = int(cat_sums.get(c, 0))
            monthly_groups.append(rec)

        df_monthly_agg = pd.DataFrame(monthly_groups)
        df_txs = df_txs.drop(columns=['month_str'])

        return df_txs, df_users, df_monthly_agg, df_anomalies

