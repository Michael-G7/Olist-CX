# Olist CX · 配送与买家评价

[交互看板](https://olist-cx-mg7.qigao983789.chatgpt.site/#zh) · [八页简报](reports/Briefing.pdf) · [指标与方法](docs/METRICS.zh-CN.md) · [完整复现](README.md#reproduce)

Olist 订单量最高的月份是 2017 年 11 月，但晚到订单最多的是 2018 年 3 月。那个月的 7,003 笔订单里，有 1,328 笔晚到。

我把买家提交评价的时间和签收时间对了一遍，发现一个很容易被忽略的问题。**在 6,381 笔有评分的晚到订单里，4,473 笔的最终评分在签收前就已经提交。** 如果只统计收货后评价，就看不到这批买家在等待期间的反馈。

## 只看签收后的评价，结果会差多少？

拿晚到至少 8 天的订单来说，低分率从 79.3% 降到 30.3%，但样本也从 2,781 笔缩到了 76 笔。仅凭这两个数字，无法判断买家收到货后是否改变了看法。

把配送天数相同的订单放在一起比较，晚到组的低分率比准时组高 26.0 个百分点。只看签收后评价，差距是 4.3 个百分点。两次比较纳入的订单不同，详见[分层结果](reports/standardized.csv)。

## 先查跨州线路，再试客服通知

跨州与同州订单在交运前的中位耗时仅差约 0.1 天。交运之后，跨州运输的 P90 是 21.8 天，同州是 9.3 天。建议从跨州线路的预计送达日查起。这里只能用卖家登记州近似发货地。

在 2018 年 6–8 月的测试样本中，风险排名前 20% 的 457 笔订单覆盖了 758 次低分事件中的 271 次。若每次联系花费 0.5 雷亚尔，这批订单的联系成本是 228.5 雷亚尔。通知能减少多少低分，还需要随机试验验证。

## 样本与评分

数据来自 [Olist 巴西电商公开数据集](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce)。汇总结果按 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 共享，原始记录不随仓库分发。

99,441 笔订单中有 96,478 笔已送达。排除 8 笔缺失签收时间的订单，保留长尾，共 96,470 笔。按预计日期当日结束前送达为准时，准时率为 89,936 / 96,470 = 93.23%。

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

[字段字典](docs/DATA_DICTIONARY.zh-CN.md) · [原始文件指纹与样本](reports/scope.json) · [表粒度](reports/tables.csv) · [字段统计](reports/fields.csv)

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
