# Olist data dictionary

[Field profiles](../reports/fields.csv) · [Key checks](../reports/tables.csv) · [中文](DATA_DICTIONARY.zh-CN.md)

The importer reads strings first to preserve leading zeros. Types below describe analytical use. Source timestamps have no UTC offset. Dates follow the recorded calendar. Column names retain the original spelling.

| Table | Field | Type | Definition |
|---|---|---|---|
|orders / order_items / order_payments / order_reviews|order_id|string|Order key, unique in orders|
|orders / customers|customer_id|string|Order-specific customer key. Use customer_unique_id for repeat purchases.|
|orders|order_status|enum|delivered, shipped, canceled, unavailable, invoiced, processing, created, approved|
|orders|order_purchase_timestamp|timestamp|Order placement time|
|orders|order_approved_at|timestamp|Payment approval time, nullable|
|orders|order_delivered_carrier_date|timestamp|Carrier handoff time, nullable|
|orders|order_delivered_customer_date|timestamp|Recorded delivery time, nullable|
|orders|order_estimated_delivery_date|timestamp|Estimated delivery date, including the full calendar day|
|customers|customer_unique_id|string|Buyer identifier across purchases|
|customers|customer_zip_code_prefix|string|First five digits of the buyer postal code|
|customers|customer_city|string|Buyer city|
|customers|customer_state|string|Two-letter buyer state code|
|sellers / order_items|seller_id|string|Seller key, unique in sellers|
|sellers|seller_zip_code_prefix|string|First five digits of the seller postal code|
|sellers|seller_city|string|Registered seller city. Actual dispatch location is unknown.|
|sellers|seller_state|string|Two-letter seller state code|
|order_items|order_item_id|integer|Line number within the order, starting at 1|
|order_items / products|product_id|string|Product identifier|
|order_items|shipping_limit_date|timestamp|Deadline for seller handoff to the carrier|
|order_items|price|decimal|Nonnegative item amount in BRL|
|order_items|freight_value|decimal|Nonnegative freight charge in BRL. Carrier cost is unknown.|
|products / translation|product_category_name|string|Portuguese category name. Missing names and translations are allowed.|
|product_category_name_translation|product_category_name_english|string|English category name|
|products|product_name_lenght, product_description_lenght|integer|Character counts for the name and description, nonnegative or missing|
|products|product_photos_qty|integer|Photo count, nonnegative or missing|
|products|product_weight_g|numeric|Weight in grams, nonnegative or missing|
|products|product_length_cm, product_height_cm, product_width_cm|numeric|Dimensions in centimeters, nonnegative or missing|
|order_payments|payment_sequential|integer|Payment sequence within the order, starting at 1|
|order_payments|payment_type|enum|credit_card, debit_card, boleto, voucher, not_defined|
|order_payments|payment_installments|integer|Number of installments. Check zero values separately.|
|order_payments|payment_value|decimal|Nonnegative amount of this payment in BRL|
|order_reviews|review_id|string|Review key, unique in combination with order_id|
|order_reviews|review_score|integer|Integer from 1 to 5. Scores of 1 or 2 count as low.|
|order_reviews|review_comment_title, review_comment_message|string|Optional review title and body, processed locally|
|order_reviews|review_creation_date|timestamp|Time the review survey was created|
|order_reviews|review_answer_timestamp|timestamp|Submission time used to pick the final rating|
|geolocation|geolocation_zip_code_prefix|string|Postal prefix, five digits and nonunique|
|geolocation|geolocation_lat, geolocation_lng|numeric|Latitude within ±90 degrees and longitude within ±180 degrees|
|geolocation|geolocation_city, geolocation_state|string|City and state for the geographic observation|

## Relationships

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

The diagram abbreviates product_category_name_translation as translation. Aggregate coordinates to one median point per postal prefix before joining to buyers. Aggregate lines and payments separately and select one rating per order before joining. These steps preserve the order count.
