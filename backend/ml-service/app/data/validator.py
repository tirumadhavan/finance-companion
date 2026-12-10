"""
Automated Validation Suite for Synthetic Financial Data.
Validates structural integrity, accounting consistency, and domain constraints.
"""

from typing import List, Dict, Any
import pandas as pd
import numpy as np

REQUIRED_TX_COLUMNS = [
    'transaction_id', 'user_id', 'account_id', 'to_account_id',
    'type', 'amount_paise', 'category', 'merchant',
    'description', 'transaction_date', 'status', 'is_anomaly', 'anomaly_reason'
]

VALID_CATEGORIES = {
    'Salary & Earnings', 'Investments & Returns', 'Housing & Rent',
    'Food & Dining', 'Transportation', 'Tech, Cloud & Tools',
    'Utilities & Services', 'Shopping & Lifestyle', 'Entertainment',
    'Health & Fitness', 'Education & Books', 'Savings & Transfers', 'Other'
}

VALID_TYPES = {'income', 'expense', 'transfer'}

class DataValidationError(Exception):
    pass

class DatasetValidator:
    @staticmethod
    def validate_transactions(df: pd.DataFrame) -> Dict[str, Any]:
        report = {'errors': [], 'warnings': [], 'metrics': {}}
        
        # 1. Missing columns
        missing_cols = set(REQUIRED_TX_COLUMNS) - set(df.columns)
        if missing_cols:
            report['errors'].append(f"Missing required columns: {missing_cols}")

        # 2. Duplicate Transaction IDs
        duplicates = df['transaction_id'].duplicated().sum()
        if duplicates > 0:
            report['errors'].append(f"Found {duplicates} duplicate transaction_ids")

        # 3. Invalid Types
        invalid_types = set(df['type'].unique()) - VALID_TYPES
        if invalid_types:
            report['errors'].append(f"Invalid transaction types detected: {invalid_types}")

        # 4. Invalid Categories
        invalid_cats = set(df['category'].unique()) - VALID_CATEGORIES
        if invalid_cats:
            report['errors'].append(f"Invalid categories detected: {invalid_cats}")

        # 5. Non-positive amounts
        non_positive = (df['amount_paise'] <= 0).sum()
        if non_positive > 0:
            report['errors'].append(f"Found {non_positive} non-positive transaction amounts")

        # 6. Transfer Consistency
        transfers = df[df['type'] == 'transfer']
        invalid_transfers = transfers[transfers['to_account_id'].isna()]
        if len(invalid_transfers) > 0:
            report['errors'].append(f"Found {len(invalid_transfers)} transfers without destination to_account_id")

        # 7. Date formatting (YYYY-MM-DD)
        try:
            pd.to_datetime(df['transaction_date'], format='%Y-%m-%d', errors='raise')
        except Exception as e:
            report['errors'].append(f"Date formatting error: {str(e)}")

        report['metrics'] = {
            'total_transactions': len(df),
            'unique_users': df['user_id'].nunique(),
            'total_income_paise': int(df[df['type'] == 'income']['amount_paise'].sum()),
            'total_expense_paise': int(df[df['type'] == 'expense']['amount_paise'].sum()),
            'total_transfer_paise': int(df[df['type'] == 'transfer']['amount_paise'].sum()),
            'anomalies_count': int(df['is_anomaly'].sum()),
            'anomaly_percentage': round(float(df['is_anomaly'].mean() * 100), 2)
        }

        if report['errors']:
            raise DataValidationError(f"Validation failed with errors: {report['errors']}")

        return report

    @staticmethod
    def validate_monthly_aggregations(df_txs: pd.DataFrame, df_agg: pd.DataFrame) -> bool:
        """
        Validates that sum of monthly transactions equals aggregated income/expense figures.
        """
        df_txs_copy = df_txs.copy()
        df_txs_copy['month'] = df_txs_copy['transaction_date'].str.slice(0, 7)
        
        sample_group = df_agg.iloc[0]
        u_id = sample_group['user_id']
        m_str = sample_group['month']
        
        subset = df_txs_copy[(df_txs_copy['user_id'] == u_id) & (df_txs_copy['month'] == m_str)]
        actual_income = subset[subset['type'] == 'income']['amount_paise'].sum()
        actual_expense = subset[subset['type'] == 'expense']['amount_paise'].sum()
        actual_transfer = subset[subset['type'] == 'transfer']['amount_paise'].sum()

        if actual_income != sample_group['income_paise']:
            raise DataValidationError(f"Income mismatch for user {u_id} in {m_str}: {actual_income} vs {sample_group['income_paise']}")
        if actual_expense != sample_group['expenses_paise']:
            raise DataValidationError(f"Expense mismatch for user {u_id} in {m_str}: {actual_expense} vs {sample_group['expenses_paise']}")
        if actual_transfer != sample_group['transfers_paise']:
            raise DataValidationError(f"Transfer mismatch for user {u_id} in {m_str}: {actual_transfer} vs {sample_group['transfers_paise']}")

        return True

