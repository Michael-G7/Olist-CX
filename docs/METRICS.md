# Measurement notes

[Audit log](../reports/audit.json) · [Field dictionary](DATA_DICTIONARY.md) · [中文](METRICS.zh-CN.md)

## Which orders count?

Of 99,441 orders, 2,963 lacked delivered status and eight delivered orders lacked an arrival timestamp. The remaining 96,470 include 4,550 orders that took longer than 30 days. Only the analysis of individual delivery stages drops the 189 orders with missing or inconsistent handoff times.

Each order contributes at most one rating to the dashboard. Use the last valid submission, breaking timestamp ties by descending review ID. This removes 551 older submissions from the final-rating view. The prediction target uses all valid submissions. Quality flags can overlap.

| Measure | Calculation | Interpretation |
|---|---|---|
| GMV and average order value | Sum item prices in BRL, then divide by eligible orders for AOV | Excludes freight. Payment totals are reconciled separately. |
| Monthly change | Change in GMV divided by prior-month GMV | Undefined after a zero month. Avoid growth claims at sample boundaries. |
| On-time delivery | Deliveries by the end of the estimated day divided by eligible deliveries | Compare local calendar dates. |
| Rating coverage | Rated orders divided by eligible orders in the group | After-delivery ratings require submission at or after arrival. |
| Low rating share | Orders rated one or two stars divided by rated orders | Leave empty if no orders were rated. Pool counts before dividing. |
| Dispatch and transit | Purchase to handoff and handoff to arrival, in 24-hour days | Compute each percentile independently. |
| Interstate shipment | Registered seller state differs from buyer state | Multiple origin states form a separate group. |
| Repeat purchase | Buyers with at least two eligible orders divided by distinct buyers | Identify buyers by customer_unique_id. Follow-up varies. |
| Monthly retention | Buyers returning in month k divided by first observed purchase cohort size | Leave months after August 2018 blank. Measured inactivity is zero. |
| Recency, frequency, monetary value | Days since last purchase at sample end, order count and item spend | Split at 90 days, one vs. multiple purchases and spend quartiles. |
| Seller low ratings | Low ratings divided by rated single-seller orders | Require 100 eligible orders. Report Wilson 95% intervals. |
| Delivery terms | Written low reviews matching a keyword divided by written low reviews | Lowercase, strip accents and match atras, entreg, prazo, demor, frete, receb or transporte. A match can be neutral. |

## Comparing similar delivery times

Group orders by calendar days from purchase to arrival. Retain groups with at least 20 rated orders on each side of the promised date. Weight both groups by the pooled share of orders in each retained stratum. Subtract the weighted on-time rate of low ratings from the corresponding late rate.

| Review sample | Strata | Orders | Difference in percentage points | Approximate 95% interval |
|---|---:|---:|---:|---:|
| All final ratings | 35 | 77,601 | 25.97 | 22.64 to 29.29 |
| At or after arrival | 32 | 74,270 | 4.30 | 1.17 to 7.44 |

For each group and stratum, sum the variance contributions w²p(1−p)/n and use ±1.96 standard errors. The unadjusted contingency tests both yield p < 0.001. A reported zero reflects numerical underflow. The intervals assume independent observations and do not account for clustering by buyer or seller or multiple testing. The two samples differ. Region, product mix, season and review selection may explain part of the association.

## Predicting low ratings

Score at midnight one day before the estimated date. Include orders already placed with no earlier delivery or review. Cancellation timestamps are unavailable, so a live pilot must separately exclude canceled orders. A positive outcome means any low rating in the next 30 days. No review means no recorded event.

Features include order age, handoff status and elapsed time since handoff, units, price, freight, state pair, route, category and weekday. Use −1 for time since handoff if none has been recorded. Assume static attributes were available at scoring. Fit category columns on training data only.

Training ends in April 2018. May separates the label window from the June–August test period. Compare average precision, ROC AUC, Brier loss and recall at a fixed outreach budget. TreeSHAP contributions are summed across encoded columns for each original feature before averaging absolute log-odds contributions. They describe predictions, not treatment effects.

The top 457 of 2,283 orders covered 271 of 758 events, giving 59.30% precision and 35.75% recall. Ranking covers the full test period. Daily capacity limits would require a separate evaluation.

## Testing the outreach decision

Assume R$0.50 per contact and R$20 per avoided low rating. Net benefit equals observed events in the selected group times the assumed relative reduction times the assigned value, less total contact costs. Reductions of 0%, 5%, 10% and 20% yield −R$228.50, R$42.50, R$313.50 and R$855.50. Break-even is 4.22%. None of these amounts represents observed revenue.

For a pilot, recalibrate on recent orders and exclude prior contacts and cancellations. Randomize the first eligible order per buyer equally between normal service and a proactive update, stratifying by state and risk. Analyze buyers as assigned after 30 days. Monitor review coverage, complaints, opt-outs, repeat contacts, delivery performance and cost.

A decline from 59.30% to 53.37% requires about 1,097 buyers per arm at 80% power and a two-sided 5% level. The historical queue of 457 orders is too small for that comparison. Recalculate sample size if the review process or buyer mix changes.
