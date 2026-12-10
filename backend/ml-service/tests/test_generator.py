"""
Pytest Test Suite for Synthetic Generator & Validator Integrity
"""

import pytest
import pandas as pd
from app.data.generator import SyntheticDataGenerator
from app.data.validator import DatasetValidator, DataValidationError

def test_reproducibility():
    """Verify that same configuration and seed produce identical datasets."""
    gen1 = SyntheticDataGenerator(num_users=10, num_months=3, seed=123)
    tx1, _, _, _ = gen1.generate()

    gen2 = SyntheticDataGenerator(num_users=10, num_months=3, seed=123)
    tx2, _, _, _ = gen2.generate()

    pd.testing.assert_frame_equal(tx1, tx2)

def test_data_integrity_and_validation():
    """Verify generated dataset passes all strict domain rules."""
    gen = SyntheticDataGenerator(num_users=15, num_months=4, seed=999)
    df_txs, df_users, df_monthly, df_anomalies = gen.generate()

    # Must pass validation without raising DataValidationError
    report = DatasetValidator.validate_transactions(df_txs)
    assert report['metrics']['total_transactions'] > 0
    assert report['metrics']['unique_users'] == 15
    assert report['metrics']['anomalies_count'] > 0

    # Monthly aggregation check
    assert DatasetValidator.validate_monthly_aggregations(df_txs, df_monthly) is True

def test_transfer_integrity():
    """Verify all transfers specify a destination account and are categorized as Savings & Transfers."""
    gen = SyntheticDataGenerator(num_users=10, num_months=3, seed=555)
    df_txs, _, _, _ = gen.generate()

    transfers = df_txs[df_txs['type'] == 'transfer']
    assert len(transfers) > 0
    assert transfers['to_account_id'].notna().all()
    assert (transfers['category'] == 'Savings & Transfers').all()

def test_non_positive_amount_detection():
    """Validator must catch non-positive amounts."""
    df_bad = pd.DataFrame([{
        'transaction_id': 'tx_01',
        'user_id': 'usr_01',
        'account_id': 'acc_01',
        'to_account_id': None,
        'type': 'expense',
        'amount_paise': 0,  # Invalid
        'category': 'Food & Dining',
        'merchant': 'Swiggy',
        'description': 'Test',
        'transaction_date': '2026-05-01',
        'status': 'cleared',
        'is_anomaly': False,
        'anomaly_reason': None
    }])

    with pytest.raises(DataValidationError):
        DatasetValidator.validate_transactions(df_bad)

