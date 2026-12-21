# Synthetic model evaluation

Seed 42 produced 100 fictional users over 18 months, 64,260 transactions and 1,826 labelled anomalies. The evaluation holds out 20 users and August–October 2026. Forecast models train on the earlier months of the other 80 users. Test-time features come only from each subject's earlier records. Forecast errors are in INR.

| Next-month predictor | MAE | RMSE |
|---|---:|---:|
| Last month | 65,183.07 | 102,603.09 |
| Three-month mean | 60,007.24 | 88,899.84 |
| Linear regression | 67,733.27 | 92,438.80 |
| Random forest | 55,978.21 | 91,305.57 |

The three-month mean stays in the app. The forest improves MAE on 60 test cases, while the mean has the lowest RMSE and avoids a trained artifact. A larger independent evaluation is needed to choose a model for real users.

| Day-15 month-end predictor | MAE | RMSE |
|---|---:|---:|
| Actual to date plus historical mean remainder | 30,478.90 | 56,862.50 |
| Current daily pace extrapolation | 76,767.41 | 116,496.33 |

The ranges shown in the app use the historical low and high, with the current month's observed amount added for month-end. They have no calibrated coverage. Three calendar months with recorded activity are a minimum evidence rule. Activity alone cannot establish that a month was recorded completely. The synthetic dataset is generated and complete, so this evaluation does not measure missing real bank data.

| Unusual-expense detector | Precision | Recall |
|---|---:|---:|
| Personal category median and MAD threshold | 0.4750 | 0.6552 |
| Per-category Isolation Forest | 1.0000 | 0.1552 |

The test contains 1,954 expenses and 58 positive labels. The median/MAD rule stays in the app because it finds more labelled expenses and exposes a direct comparison with the user's own prior spending. The results measure synthetic unusual spending, with no fraud labels.

The merchant lookup categorisation baseline achieved 100% accuracy and 1.0000 macro F1. The majority-category baseline achieved 36.54% accuracy and 0.0487 macro F1. All test merchants occurred in training. The generator uses fixed merchant families by category, so the lookup results mainly reflect generator structure. Product categorisation and learning from corrections remain future work pending suitable labelled data and an unseen-merchant test.

No trained model artifact is required. Reproduce all training and evaluation by generating the seed-42 dataset and running `python -m app.evaluate` from the ML service. Code and datasets stay local. Cash-flow and savings scenarios use explicit assumptions. Real forecast calibration, category-specific error, cash-flow outcome accuracy and goal completion rates remain unmeasured.
