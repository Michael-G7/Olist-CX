# Olist 原始字段字典

逻辑类型用于分析。原文件以字符串读取以保留邮编前导零。时间无时区，按来源日历日计算，不擅自转 UTC。金额单位 BRL。逐列缺失、去重计数见 [fields.csv](../reports/fields.csv)，候选键实测见 [tables.csv](../reports/tables.csv)。字段沿用原拼写。

|所属表|字段|逻辑类型|含义及约束|
|---|---|---|---|
|orders / items / payments / reviews|order_id|string|订单键，仅在 orders 唯一|
|orders / customers|customer_id|string|订单关联的客户键，不能用来识别复购|
|orders|order_status|enum|delivered, shipped, canceled, unavailable, invoiced, processing, created, approved|
|orders|order_purchase_timestamp|timestamp|下单时刻|
|orders|order_approved_at|timestamp|支付获批，可空|
|orders|order_delivered_carrier_date|timestamp|交给物流方，可空|
|orders|order_delivered_customer_date|timestamp|记录的客户收货时刻，可空|
|orders|order_estimated_delivery_date|timestamp|预计送达，使用日期部分，含当日|
|customers|customer_unique_id|string|跨订单买家标识|
|customers|customer_zip_code_prefix|string|买家邮编前五位|
|customers|customer_city|string|买家城市|
|customers|customer_state|string|买家所在州，双字母|
|sellers / items|seller_id|string|卖家键，仅在 sellers 唯一|
|sellers|seller_zip_code_prefix|string|卖家邮编前五位|
|sellers|seller_city|string|卖家城市，未必为实际发货点|
|sellers|seller_state|string|卖家所在州，双字母|
|order_items|order_item_id|integer|订单内行序号，从 1 开始|
|order_items / products|product_id|string|商品标识|
|order_items|shipping_limit_date|timestamp|卖家交运期限，非客户预计送达日|
|order_items|price|decimal|行商品价格，非负|
|order_items|freight_value|decimal|行运费，非负，不能推定为企业成本|
|products / translation|product_category_name|string|葡语品类，允许未分类或缺翻译|
|product_category_name_translation|product_category_name_english|string|英文品类|
|products|product_name_lenght, product_description_lenght|integer|名称、描述字符数，非负或空|
|products|product_photos_qty|integer|图片数，非负或空|
|products|product_weight_g|numeric|重量克，非负或空|
|products|product_length_cm, product_height_cm, product_width_cm|numeric|长高宽厘米，非负或空|
|order_payments|payment_sequential|integer|订单内支付序号，从 1 开始|
|order_payments|payment_type|enum|credit_card, debit_card, boleto, voucher, not_defined|
|order_payments|payment_installments|integer|支付分期数，0 需单独核查|
|order_payments|payment_value|decimal|本笔支付额，非负|
|order_reviews|review_id|string|评价标识，与订单键组合唯一|
|order_reviews|review_score|integer|1–5，低分定义为 1–2|
|order_reviews|review_comment_title, review_comment_message|string|评价标题、正文，可空，仅本地处理|
|order_reviews|review_creation_date|timestamp|问卷创建时间|
|order_reviews|review_answer_timestamp|timestamp|提交评价的时间，用于选择最新评分|
|geolocation|geolocation_zip_code_prefix|string|邮编前五位，不唯一|
|geolocation|geolocation_lat, geolocation_lng|numeric|纬度 ±90、经度 ±180|
|geolocation|geolocation_city, geolocation_state|string|地理点城市与州|
