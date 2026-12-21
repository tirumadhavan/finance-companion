"""Small, deterministic baselines using only observations available at inference time."""

from collections import defaultdict
from datetime import date
from statistics import median
from typing import Literal

from pydantic import BaseModel, Field


class Transaction(BaseModel):
    date: date
    amount_paise: int = Field(gt=0, le=9_007_199_254_740_991, strict=True)
    type: Literal["income", "expense"]
    category: str = Field(max_length=150)
    merchant: str | None = Field(default=None, max_length=150)


class ForecastRequest(BaseModel):
    as_of: date
    transactions: list[Transaction] = Field(max_length=20000)


def month_key(day):
    return day.year * 12 + day.month - 1


def next_month_estimate(values):
    return round(sum(values[-3:]) / 3)


def unusual_threshold(values):
    if len(values) < 8:
        return None
    center = median(values)
    deviation = median(abs(value - center) for value in values)
    return center, max(2 * center, center + 5 * deviation)


def estimate(history, spent, remaining_history):
    expected = next_month_estimate(history)
    return {
        "month_end_paise": spent + next_month_estimate(remaining_history),
        "month_end_range_paise": [
            spent + min(remaining_history),
            spent + max(remaining_history),
        ],
        "next_month_paise": expected,
        "next_month_range_paise": [min(history), max(history)],
    }


def infer(request):
    current = month_key(request.as_of)
    months = defaultdict(lambda: defaultdict(int))
    by_category = defaultdict(list)
    alerts = []
    remaining_expenses = defaultdict(lambda: defaultdict(int))
    remaining_income = defaultdict(int)
    merchants = defaultdict(lambda: defaultdict(int))
    for tx in sorted(request.transactions, key=lambda tx: tx.date):
        if tx.date > request.as_of:
            continue
        month = month_key(tx.date)
        bucket = months[month]
        if tx.type != "expense":
            if tx.date.day > request.as_of.day:
                remaining_income[month] += tx.amount_paise
            continue
        if tx.date.day > request.as_of.day:
            remaining_expenses[month][tx.category] += tx.amount_paise
        if tx.merchant:
            merchants[tx.merchant][month] += tx.amount_paise
        bucket[tx.category] += tx.amount_paise
        past = by_category[tx.category]
        if month == current:
            comparison = unusual_threshold(past)
            if comparison and tx.amount_paise > comparison[1]:
                alerts.append({
                    "date": tx.date.isoformat(),
                    "category": tx.category,
                    "amount_paise": tx.amount_paise,
                    "historical_median_paise": comparison[0],
                    "prior_observations": len(past),
                })
        else:
            past.append(tx.amount_paise)

    recent = [months.get(month) for month in range(current - 3, current)]
    result = {"method": "three_month_mean", "forecast": None, "categories": {},
              "unusual_spending": sorted(alerts, key=lambda item: -item["amount_paise"])[:10],
              "reason": None, "remaining_income_paise": None, "recurring_merchants": [],
              "category_changes": []}
    if any(bucket is None for bucket in recent):
        result["reason"] = "Forecasting requires recorded activity in each of the last three complete months."
        return result

    actual = months.get(current, {})
    history_months = range(current - 3, current)
    still_to_spend = [sum(remaining_expenses[month].values()) for month in history_months]
    result["forecast"] = estimate([sum(bucket.values()) for bucket in recent], sum(actual.values()), still_to_spend)
    result["remaining_expense_paise"] = next_month_estimate(still_to_spend)
    result["remaining_income_paise"] = next_month_estimate([remaining_income[month] for month in history_months])
    result["recurring_merchants"] = sorted((
        {"merchant": merchant, "typical_month_paise": round(median([monthly[month] for month in history_months]))}
        for merchant, monthly in merchants.items()
        if all(month in monthly for month in history_months)
    ), key=lambda item: (-item["typical_month_paise"], item["merchant"]))[:5]
    result["category_changes"] = sorted((
        {"category": category, "change_paise": recent[-1].get(category, 0) - recent[-2].get(category, 0)}
        for category in recent[-1].keys() | recent[-2].keys()
        if recent[-1].get(category, 0) != recent[-2].get(category, 0)
    ), key=lambda item: (-abs(item["change_paise"]), item["category"]))[:5]
    for category in set.intersection(*(set(bucket) for bucket in recent)):
        result["categories"][category] = estimate(
            [bucket[category] for bucket in recent], actual.get(category, 0),
            [remaining_expenses[month][category] for month in history_months]
        )
    return result
