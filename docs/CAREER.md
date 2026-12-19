# Portfolio notes

## English résumé

- Built a DuckDB and Python pipeline across nine Olist tables, reconciling 99,441 orders and validating item and payment totals before reporting delivery KPIs.
- Identified that 70.1% of rated late orders received their final rating before arrival. Standardized by delivery duration and measured a 4.3 percentage point post-arrival gap in low ratings.
- Evaluated a LightGBM outreach queue on 2,283 held-out orders, capturing 35.8% of subsequent low-rating events in the highest-risk 20% and designing a randomized pilot.

## Interview prompts

**Why aggregate before joining?** Two items, two payments and three reviews can produce 12 joined rows. Aggregate each source separately and reconcile money and grain.

**Would faster delivery close the rating gap?** Not identifiable. Even at equal elapsed times, promise dates correlate with region and product. Conditioning on review timing also changes sample selection.

**Why not immediately deploy LightGBM?** The small AP gain over logistic regression requires further validation. Compare daily capacity, drift, contactability and incremental benefit before committing.

[中文简历](CAREER.zh-CN.md)
