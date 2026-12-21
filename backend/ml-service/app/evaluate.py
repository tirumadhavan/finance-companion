"""Evaluate synthetic baselines with chronological and disjoint-user splits."""

import json
from collections import Counter
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest, RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import accuracy_score, f1_score, mean_absolute_error, mean_squared_error, precision_score, recall_score

from app.intelligence import next_month_estimate, unusual_threshold

SEED = 42


def main():
    path = Path(__file__).resolve().parents[1] / "datasets" / "transactions_raw.csv"
    tx = pd.read_csv(path, parse_dates=["transaction_date"])
    tx["month"] = tx.transaction_date.dt.to_period("M")
    months = sorted(tx.month.unique())
    cutoff = months[-3]
    users = sorted(tx.user_id.unique())
    rng = np.random.default_rng(SEED)
    heldout = set(rng.choice(users, size=len(users) // 5, replace=False))

    expenses = tx[tx.type == "expense"].sort_values("transaction_date", kind="stable")
    monthly = expenses.groupby(["user_id", "month"]).amount_paise.sum()
    rows = []
    for user in users:
        for index in range(3, len(months)):
            history = [monthly.get((user, month), 0) for month in months[index - 3:index]]
            rows.append((user, months[index], history, monthly.get((user, months[index]), 0)))
    train = [row for row in rows if row[0] not in heldout and row[1] < cutoff]
    test = [row for row in rows if row[0] in heldout and row[1] >= cutoff]
    x_train, y_train = zip(*[(row[2], row[3]) for row in train])
    x_test, y_test = zip(*[(row[2], row[3]) for row in test])
    scores = {}
    models = {
        "last_month": [values[-1] for values in x_test],
        "three_month_mean": [next_month_estimate(values) for values in x_test],
        "linear_regression": LinearRegression().fit(x_train, y_train).predict(x_test),
        "random_forest": RandomForestRegressor(n_estimators=64, max_depth=6, random_state=SEED, n_jobs=1)
        .fit(x_train, y_train).predict(x_test),
    }
    for key, predicted in models.items():
        scores[key] = {
            "mae_inr": round(mean_absolute_error(y_test, predicted) / 100, 2),
            "rmse_inr": round(mean_squared_error(y_test, predicted) ** 0.5 / 100, 2),
        }

    actual, alerts, forest_alerts = [], [], []
    for _, group in expenses[expenses.user_id.isin(heldout)].groupby(["user_id", "category"]):
        monthly_history = {}
        for month, batch in group.groupby("month", sort=True):
            history = [value for prior, values in monthly_history.items()
                       if 1 <= month.ordinal - prior.ordinal <= 3 for value in values]
            if month >= cutoff:
                threshold = unusual_threshold(history)
                actual.extend(batch.is_anomaly.astype(bool))
                alerts.extend(bool(threshold and value > threshold[1]) for value in batch.amount_paise)
                if threshold and len(set(history)) > 1:
                    model = IsolationForest(n_estimators=24, contamination=0.05, random_state=SEED, n_jobs=1)
                    model.fit(np.log1p(np.array(history).reshape(-1, 1)))
                    abnormal = model.predict(np.log1p(batch[["amount_paise"]].to_numpy())) == -1
                    forest_alerts.extend(abnormal & (batch.amount_paise.to_numpy() > threshold[0]))
                else:
                    forest_alerts.extend([False] * len(batch))
            monthly_history[month] = batch.amount_paise.tolist()

    training_expenses = expenses[(~expenses.user_id.isin(heldout)) & (expenses.month < cutoff)]
    testing_expenses = expenses[expenses.user_id.isin(heldout) & (expenses.month >= cutoff)]
    merchant_labels = training_expenses.groupby("merchant").category.agg(lambda group: group.value_counts().idxmax())
    most_common = training_expenses.category.value_counts().idxmax()
    predicted_categories = testing_expenses.merchant.map(merchant_labels).fillna(most_common)
    labels = testing_expenses.category
    expense_by_day = expenses.groupby(["user_id", "month", expenses.transaction_date.dt.day]).amount_paise.sum()
    eom_actual, eom_mean, eom_pace = [], [], []
    for user, month, _, actual_total in test:
        def portion(period, start, stop):
            return sum(expense_by_day.get((user, period, day), 0) for day in range(start, stop))
        to_date = portion(month, 1, 16)
        eom_actual.append(actual_total)
        eom_mean.append(to_date + next_month_estimate([portion(month - lag, 16, 32) for lag in [3, 2, 1]]))
        eom_pace.append(to_date * month.days_in_month / 15)

    def regression_scores(actual_values, predictions):
        return {
            "mae_inr": round(mean_absolute_error(actual_values, predictions) / 100, 2),
            "rmse_inr": round(mean_squared_error(actual_values, predictions) ** 0.5 / 100, 2),
        }

    def classification_scores(predictions):
        return {"precision": round(precision_score(actual, predictions, zero_division=0), 4),
                "recall": round(recall_score(actual, predictions, zero_division=0), 4)}

    print(json.dumps({
        "seed": SEED, "test_first_month": str(cutoff), "held_out_users": len(heldout),
        "forecast_test_cases": len(y_test), "forecast": scores,
        "expense_anomalies": {"test_rows": len(actual), "label_counts": dict(Counter(actual)),
                              "median_mad": classification_scores(alerts),
                              "isolation_forest": classification_scores(forest_alerts)},
        "day_15_month_end": {"historical_remainder": regression_scores(eom_actual, eom_mean),
                             "current_pace": regression_scores(eom_actual, eom_pace)},
        "categorisation": {"merchant_coverage": round(testing_expenses.merchant.isin(merchant_labels.index).mean(), 4),
                           "merchant_accuracy": round(accuracy_score(labels, predicted_categories), 4),
                           "merchant_macro_f1": round(f1_score(labels, predicted_categories, average='macro', zero_division=0), 4),
                           "majority_accuracy": round((labels == most_common).mean(), 4),
                           "majority_macro_f1": round(f1_score(labels, [most_common] * len(labels), average='macro', zero_division=0), 4)},
    }, indent=2))


if __name__ == "__main__":
    main()
