# Olist | Delivery promises and customer reviews

**晚到和低评分的关系有多强？平台应该在哪个环节介入？**

[中英交互看板](https://olist-cx-mg7.qigao983789.chatgpt.site/#zh) · [八页简报](reports/Briefing.pdf) · [指标与方法](docs/METRICS.md) · [完整复现](README.md#reproduce)

使用 [Olist Brazilian E-Commerce Public Dataset](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce) 的原始 9 表，2016-09 至 2018-10（首尾月份不完整）。原数据及衍生汇总按 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 署名、非商业、相同方式共享。未附原始文件。数据变换见下文。

[DataCo](https://data.mendeley.com/datasets/8gx2fvg2k6/5) 可用于供应链流程研究。本项目选 Olist，因为可以按订单关联预计日期、实际送达和评分提交时间。原始订单不足 15 万，保留真实样本量。缺少仓库库存、拣货时间、客服触达和承运商标识，不补造字段或把卖家当作仓库。

## 建议与证据

建议先做小规模随机通知试验，避免直接扩大客服投入。6–8 月留出样本的 2,283 个候选订单中，模型排在前 20% 的 457 个覆盖 271 次低分事件，精确率 59.30%，随机基线 33.20%。目前只能证明有助于找出高风险订单。

按配送自然天数分层后，晚到组低分率比准时组高 25.97 个百分点。签收后样本差距为 4.30 个百分点。两组支持区间不同。跨州交运后 P90 为 21.78 天，同州为 9.34 天，优先核查干线路由和预估日期。

## 初查

99,441 笔订单中有 96,478 笔已送达。排除 8 笔无法计算下单至送达时长或预计日期缺失的订单，保留长尾，共 96,470 笔。按预计日期当日结束前送达为准时，准时率为 89,936 / 96,470 = 93.23%。

|送达情况|可衡量订单|有评分|低分订单|低分率|
|---|---:|---:|---:|---:|
|提前或当日|89,936|89,443|8,289|9.27%|
|晚 1–2 天|1,370|1,356|345|25.44%|
|晚 3–7 天|2,302|2,244|1,433|63.86%|
|晚 8 天及以上|2,862|2,781|2,205|79.29%|

低分率 = 1–2 星订单数 / 有效评分订单数。525 笔可衡量订单有多条有效评价，取最后提交的有效评分，同一时刻按 review_id 降序打破平局。只保留单条评价的敏感性结果见 [分组报告](reports/delay_bands.csv)。未评分不计作好评。

**评价时点影响结论。** 晚到订单中，4,473 / 6,381 笔的最终评分早于收货记录。晚到组所有评分的低分率为 62.42%，限定为收货时及以后提交后是 19.44%（371 / 1,908），后者仅覆盖全部晚到订单的 29.20%。两种口径覆盖不同人群，不能从差额推断干预收益。详情见 [时点对照](reports/timing.csv)。

**同样是下单后第 14 个自然日送达**，晚到组 26 / 71 低分，准时组 393 / 3,999 低分。仅保留收货后评分，两组分别为 4 / 44 和 393 / 3,991。晚到组较小，单日示例不宜外推。[全部天数](reports/by_day.csv) 可用于后续分层比较。卖家、品类、地区和月份尚未控制。低评分不等于物流投诉。

**待验证的业务选择**：对临近预计日且尚未签收的订单，测试主动更新物流信息。只用干预时可见的特征，排除已评价订单，随机对照并监测每千笔入组订单低分数、评分覆盖率及联系成本。历史数据无法验证通知效果。

## 单独复现数据探索

Python 3.14 验证通过。将原始 Kaggle ZIP 存为 data/raw/olist.zip 或通过 --zip 指定路径。只读取 CSV，输出汇总，不打印评论或用户 ID。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python src/profile_olist.py --zip data/raw/olist.zip
.venv/bin/python -m unittest discover -s tests
```

[字段字典](docs/DATA_DICTIONARY.md) · [原始文件指纹与样本](reports/scope.json) · [表粒度](reports/tables.csv) · [字段统计](reports/fields.csv)

## 数据关系

```mermaid
erDiagram
    customers ||--|| orders : places
    orders ||--o{ order_items : contains
    orders ||--o{ order_payments : pays
    orders ||--o{ order_reviews : receives
    sellers ||--o{ order_items : sells
    products ||--o{ order_items : identifies
    translation o|--o{ products : translates
    customers {
        string customer_id PK
        string customer_unique_id
        string customer_zip_code_prefix
    }
    orders {
        string order_id PK
        string customer_id FK
    }
    order_items {
        string order_id PK,FK
        int order_item_id PK
        string seller_id FK
        string product_id FK
    }
    order_payments {
        string order_id PK,FK
        int payment_sequential PK
    }
    order_reviews {
        string order_id PK,FK
        string review_id PK
    }
    products {
        string product_id PK
        string product_category_name FK
    }
    sellers {
        string seller_id PK
        string seller_zip_code_prefix
    }
    translation {
        string product_category_name PK
    }
    geolocation {
        string geolocation_zip_code_prefix
        float geolocation_lat
        float geolocation_lng
    }
```

translation 是 product_category_name_translation 的简称。geolocation 邮编前缀重复，须先聚合至每个前缀一行，本项目仅匹配买方。商品、支付、评价各自汇总至订单后才能联接，避免重复统计。

## 工程路线

```mermaid
flowchart LR
    A[Olist ZIP] --> B[Python 数据概览与样本核验]
    B --> C[DuckDB Staging 与质量审计]
    C --> D[订单与评价 Marts]
    D --> E[分层分析与时间外验证]
    E --> F[交互看板与实验设计]
```

建模结果仅作历史回测。网页只使用汇总表，无需数据库服务。

```text
data/raw/  data/processed/       本地数据
src/  tests/  reports/           探索脚本、单元测试、可复现汇总
docs/                            原始字段口径
sql/01_staging/  sql/02_marts/   阶段 2
notebooks/  assets/figures/      阶段 3
dashboards/                      阶段 4
```
