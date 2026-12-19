# Olist CX | Which orders need help before delivery?

[![Python](https://img.shields.io/badge/Python-3.14-275577)](requirements.txt) [![SQL](https://img.shields.io/badge/SQL-DuckDB-167767)](sql/) [![Data](https://img.shields.io/badge/Data-CC_BY--NC--SA_4.0-64479A)](https://creativecommons.org/licenses/by-nc-sa/4.0/)

**[Open the dashboard](https://olist-cx-mg7.qigao983789.chatgpt.site/) · [中文说明](README.zh-CN.md) · [8-page briefing](reports/Briefing.pdf) · [Methods](docs/METRICS.md)**

Of 6,381 rated late deliveries, **70.1%** received their final rating before arrival. After standardizing for elapsed calendar days, the low-rating gap between late and on-time orders was **26.0 percentage points** across all ratings and **4.3 points** among post-arrival ratings. A pre-delivery risk model captured **35.8% of subsequent low-rating events in the top 20%** of a held-out queue, motivating a randomized outreach pilot.

![Low ratings by delay and timing](assets/figures/02_timing.png)

## Try three decisions

- **Where to investigate?** Open Overview, select 2018 and click March. Only 81.04% of the 7,003 eligible orders arrived on time. Check interstate transit before changing seller handling targets.
- **Which metric to report?** Change All ratings to After delivery. For orders 8+ days late, the denominator drops from 2,781 to 76. Always show coverage alongside the score.
- **Is outreach worth testing?** In Strategy lab set the effect to 0%. The default 457 contacts cost R$228.50 even if no rating changes. Adjust both cost and assumed benefit.

## Evidence and actions

| Decision | Evidence | Operating response |
|---|---|---|
| Delivery promise | Interstate P90 transit took 21.8 days vs 9.3 within state. | Audit promised dates by route. Measure both delivery speed and on-time rate. |
| Seller review | Seller #11 had 240 low ratings out of 957 and median handoff time of 11.35 days. | Review dispatch practices and category mix before assigning blame. |
| Customer strategy | 2,801 of 93,350 buyers purchased at least twice. | Use cohort rates with equal observation windows. Avoid long-range lifetime-value claims. |
| Feedback | 1,124 of 1,523 written low ratings for orders 8+ days late matched delivery terms. | Validate the keyword sample manually before treating it as a complaint label. |
| Intervention | LightGBM AP 0.558 vs logistic regression 0.551. | Pilot a queue, benchmark a simpler score, and measure incremental impact. |

![Cumulative coverage](assets/figures/07_targeting.png)

## Data flow

```mermaid
flowchart LR
    A[Olist ZIP] --> B[Python key and field audit]
    B --> C[DuckDB staging]
    C --> D[Order and buyer marts]
    D --> E[Stratification and time split]
    E --> F[Aggregate CSV]
    F --> G[Bilingual dashboard]
    F --> H[Figures and PDF]
```

[Entity relationships](README.zh-CN.md#数据关系) · [Field dictionary](docs/DATA_DICTIONARY.md) · [Quality checks](reports/audit.json) · [Notebooks](notebooks/) · [Interview notes](docs/CAREER.md)

## Reproduce

**No setup** — open [the hosted dashboard](https://olist-cx-mg7.qigao983789.chatgpt.site/) or download the repository and open `dashboards/index.html` in any modern browser. No backend, external scripts or network needed for offline interaction. Overview filters stay on that page. Other tabs have their own populations.

**From the original data** — tested on macOS with Python 3.14, Node 25 and Make. LightGBM on macOS needs the OpenMP runtime. Download the [Olist ZIP](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce) and place it at `data/raw/olist.zip`. Keep the nine CSV filenames at the ZIP root.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
make all ZIP=data/raw/olist.zip
```

Run `make test` for the snapshot checks without the ZIP. CI validates the distributed aggregates, synthetic edge cases, JS syntax and offline page generation without personal data. The local full build additionally checks SQL grain, item GMV, payments, duration additivity and independent sample agreement. See [input fingerprint](reports/scope.json).

## Attribution and limitations

Independent portfolio study using [Brazilian E-Commerce Public Dataset by Olist](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce), licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Derived data, charts and dashboard use the same terms. Changes include filtering, aggregation, translation, statistical modeling and visualization. Original order records and comments are excluded. No Olist endorsement is implied.

Seller address is a proxy for shipment origin. No verified warehouse, carrier, cancellation timestamp, contact treatment, margin or cost data exist in this analysis. Estimated benefits are assumptions. No customer-level decisions should be made from this retrospective ranking.
