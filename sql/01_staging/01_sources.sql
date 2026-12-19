-- Source timestamps are local, without offsets. Never invent UTC conversions.
create or replace table stg_orders as
with parsed as (
 select order_id,customer_id,order_status,
    try_cast(order_purchase_timestamp as timestamp) as bought,
    try_cast(order_approved_at as timestamp) as approved,
    try_cast(order_delivered_carrier_date as timestamp) as shipped,
    try_cast(order_delivered_customer_date as timestamp) as arrived,
    try_cast(order_estimated_delivery_date as timestamp) as eta
 from raw_orders
), checked as (
 select *,
   case when bought is null then 'missing_purchase'
        when eta is null then 'missing_eta'
        when order_status='delivered' and arrived is null then 'missing_arrival'
        when arrived<bought then 'negative_duration'
        when eta<bought then 'invalid_eta'
        when order_status='delivered' and (shipped is null or shipped not between bought and arrived)
        then 'unusable_handoff' end anomaly_type
 from parsed
)
select *, anomaly_type is not null is_anomaly,
 order_status='delivered' and bought<=arrived and eta is not null as eligible,
 shipped between bought and arrived as handoff_ok
from checked;

create or replace table stg_reviews as
with r as (
 select order_id,review_id,try_cast(review_answer_timestamp as timestamp) answered,
        try_cast(review_score as integer) score,
        nullif(trim(review_comment_message),'') is not null has_text,
        regexp_matches(strip_accents(lower(coalesce(review_comment_message,''))),
            'atras|entreg|prazo|demor|frete|receb|transporte') delivery_term
 from raw_order_reviews
)
select *, row_number() over(partition by order_id order by answered desc,review_id desc) rn,
 min(answered) over(partition by order_id) first_answer
from r where score between 1 and 5 and answered is not null;

create or replace table stg_lines as
select i.order_id,i.seller_id,s.seller_state,
 coalesce(t.product_category_name_english,p.product_category_name,'unknown') category,
 cast(i.price as decimal(16,2)) price,cast(i.freight_value as decimal(16,2)) freight
from raw_order_items i
left join raw_sellers s using(seller_id)
left join raw_products p using(product_id)
left join raw_product_category_name_translation t using(product_category_name);

-- One centroid per prefix prevents many-to-many geographic joins.
create or replace table stg_geo as
select geolocation_zip_code_prefix zip,median(lat) lat,median(lon) lon
from (select geolocation_zip_code_prefix,try_cast(geolocation_lat as double) lat,
      try_cast(geolocation_lng as double) lon from raw_geolocation)
where lat between -90 and 90 and lon between -180 and 180 group by 1;
