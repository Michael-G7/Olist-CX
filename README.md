# Olist CX · Delivery and customer reviews

[Dashboard](https://olist-cx-mg7.qigao983789.chatgpt.site/) · [PDF brief](reports/Briefing.pdf) · [Calculation notes](docs/METRICS.md)

In March 2018, 1,328 of 7,003 orders arrived late. That was the highest monthly count in the Olist sample, even though the busiest month was November 2017.

To see how buyers responded, I compared the time they submitted a rating with the time their order arrived. **4,473 of 6,381 rated late orders had their final rating before delivery.** A report limited to post-delivery feedback would miss most of those buyers.

![Low ratings by delay and timing](assets/figures/02_timing.png)

## What changes when you count only post-delivery ratings?

For orders at least eight days late, the low-rating rate drops from 79.3% to 30.3%. But the denominator also falls from 2,781 ratings to just 76. That makes the second number a poor summary of the whole experience.

I also compared orders that took the same number of calendar days to arrive. The gap in 1–2 star ratings between late and on-time orders was 26.0 percentage points using all ratings and 4.3 points using only those submitted after arrival. Different orders qualify for each comparison. The [underlying estimates](reports/standardized.csv) include sample sizes and confidence intervals.

## Where I would start

**Check the delivery estimates on interstate routes.** Median time before dispatch differed by only 0.1 days between interstate and same-state orders. After dispatch, the 90th percentile was 21.8 days across states and 9.3 days within a state. Seller registration is the best available proxy for the shipping origin. [Route breakdown](reports/stages.csv)

**Test an update before the promised date.** I ranked 2,283 orders from June through August 2018 using information available one day before the estimated delivery date. The highest-risk 457 orders accounted for 271 of 758 subsequent low-rating events.

The dataset contains no customer outreach records. At an assumed R$0.50 per message, contacting those 457 buyers would cost R$228.50. The [cost model](reports/scenarios.csv) shows how much the message would need to help to cover that cost.

![Cumulative coverage](assets/figures/07_targeting.png)

## Data flow

```mermaid
flowchart LR
    A[Olist ZIP] --> B[Python key and field audit]
    B --> C[DuckDB staging]
    C --> D[Order and buyer marts]
    D --> E[Stratification and time split]
    E --> F[Aggregate CSV]
    F --> G[Dashboard]
    F --> H[Figures and PDF]
```

[Entity relationships](docs/DATA_DICTIONARY.md#relationships) · [Field dictionary](docs/DATA_DICTIONARY.md) · [Quality checks](reports/audit.json) · [Notebooks](notebooks/) · [Interview notes](docs/CAREER.md)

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

[中文说明](README.zh-CN.md)

## Attribution and limitations

Independent portfolio study using [Brazilian E-Commerce Public Dataset by Olist](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce), licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Derived data, charts and dashboard use the same terms. Changes include filtering, aggregation, translation, statistical modeling and visualization. Original order records and comments are excluded. No Olist endorsement is implied.

Seller address is a proxy for shipment origin. No verified warehouse, carrier, cancellation timestamp, contact treatment, margin or cost data exist in this analysis. Estimated benefits are assumptions. No customer-level decisions should be made from this retrospective ranking.
