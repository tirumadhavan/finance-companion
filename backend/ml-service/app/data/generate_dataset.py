"""
Execution script to generate and export the synthetic financial dataset.
"""

import os
import argparse
from app.data.generator import SyntheticDataGenerator
from app.data.validator import DatasetValidator

OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "datasets")

def main():
    parser = argparse.ArgumentParser(description="Generate Synthetic Indian Personal Finance Dataset")
    parser.add_argument("--users", type=int, default=100, help="Number of users (default: 100)")
    parser.add_argument("--months", type=int, default=18, help="Number of history months (default: 18)")
    parser.add_argument("--seed", type=int, default=42, help="Random seed for reproducibility (default: 42)")
    parser.add_argument("--anomaly-rate", type=float, default=0.03, help="Anomaly rate (default: 0.03)")
    args = parser.parse_args()

    print(f"Generating dataset for {args.users} users across {args.months} months (Seed: {args.seed})...")
    generator = SyntheticDataGenerator(
        num_users=args.users,
        num_months=args.months,
        seed=args.seed,
        anomaly_rate=args.anomaly_rate
    )

    df_txs, df_users, df_monthly_agg, df_anomalies = generator.generate()

    print("Validating dataset integrity...")
    val_report = DatasetValidator.validate_transactions(df_txs)
    DatasetValidator.validate_monthly_aggregations(df_txs, df_monthly_agg)

    os.makedirs(OUTPUT_DIR, exist_ok=True)
    
    tx_path = os.path.join(OUTPUT_DIR, "transactions_raw.csv")
    users_path = os.path.join(OUTPUT_DIR, "users_metadata.csv")
    monthly_path = os.path.join(OUTPUT_DIR, "monthly_aggregated.csv")
    anomalies_path = os.path.join(OUTPUT_DIR, "anomalies_ground_truth.csv")

    df_txs.to_csv(tx_path, index=False)
    df_users.to_csv(users_path, index=False)
    df_monthly_agg.to_csv(monthly_path, index=False)
    df_anomalies.to_csv(anomalies_path, index=False)

    print("\nGeneration and validation SUCCESSFUL!")
    print(f"  • Total Transactions : {val_report['metrics']['total_transactions']:,}")
    print(f"  • Unique Users        : {val_report['metrics']['unique_users']}")
    print(f"  • Ground-Truth Flags  : {val_report['metrics']['anomalies_count']} ({val_report['metrics']['anomaly_percentage']}%)")
    print(f"  • Files Saved To      : {os.path.abspath(OUTPUT_DIR)}")

if __name__ == "__main__":
    main()

