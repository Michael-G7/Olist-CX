# Portfolio notes

## English résumé

- Built a DuckDB and Python pipeline across nine Olist tables, reconciling 99,441 orders and validating item and payment totals before reporting delivery KPIs.
- Identified that 70.1% of rated late orders received their final rating before arrival. Standardized by delivery duration and measured a 4.3 percentage point post-arrival gap in low ratings.
- Evaluated a LightGBM outreach queue on 2,283 held-out orders, capturing 35.8% of subsequent low-rating events in the highest-risk 20% and designing a randomized pilot.

## 中文简历

- 使用 SQL 与 Python 整合 Olist 九张真实业务表，核对 99,441 笔订单的粒度、商品金额和支付总额，构建履约指标体系。
- 发现 70.1% 的有评分晚到订单在签收前完成最终评分，按实际配送天数分层后测得签收后低分率差距为 4.3 个百分点。
- 在 2,283 笔留出订单上验证 LightGBM 排序，前 20% 风险队列覆盖 35.8% 的后续低分事件，据此设计客服通知随机试验。

## Interview prompts

**Why aggregate before joining?** Two items, two payments and three reviews can produce 12 joined rows. Aggregate each source separately and reconcile money and grain.

**Would faster delivery close the rating gap?** Not identifiable. Even at equal elapsed times, promise dates correlate with region and product. Conditioning on review timing also changes sample selection.

**Why not immediately deploy LightGBM?** The small AP gain over logistic regression requires further validation. Compare daily capacity, drift, contactability and incremental benefit before committing.
