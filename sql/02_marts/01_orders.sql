-- Aggregate every one-to-many source independently before joining.
create or replace table mart_orders as
with items as (
 select order_id,sum(price) gmv,sum(freight) freight,count(*) units,
    case when count(distinct seller_id)=1 then min(seller_id) end seller,
    case when count(distinct seller_state)=1 then min(seller_state) else 'mixed' end origin,
    case when count(distinct category)=1 then min(category) else 'mixed' end category
 from stg_lines group by 1
), payments as (
 select order_id,sum(cast(payment_value as decimal(16,2))) paid
 from raw_order_payments group by 1
), base as (
 select o.*,c.customer_unique_id buyer,c.customer_state dest,g.lat,g.lon,
        i.* exclude(order_id),p.paid,r.score,r.first_answer,r.answered,r.has_text,r.delivery_term,
        strftime(bought,'%Y-%m') ym,
        date_diff('day',eta,arrived) delay,
        date_diff('day',bought,arrived) elapsed_days,
        epoch(arrived-bought)/86400 total_d,
        case when handoff_ok then epoch(shipped-bought)/86400 end handling_d,
        case when handoff_ok then epoch(arrived-shipped)/86400 end shipping_d
 from stg_orders o join raw_customers c using(customer_id)
 left join stg_geo g on g.zip=c.customer_zip_code_prefix
 left join items i using(order_id)
 left join payments p using(order_id)
 left join stg_reviews r on o.order_id=r.order_id and r.rn=1
)
select *,case when delay is null then null when delay<=0 then 0 when delay<=2 then 1
              when delay<=7 then 2 else 3 end band,
       score<=2 as low,answered>=arrived as post,
       case when origin='mixed' then 'Mixed' when origin=dest then 'Local' else 'Interstate' end lane
from base;

create or replace view mart_delivery as select * from mart_orders where eligible;
create or replace table mart_monthly as
with calendar as (
 select strftime(month_start,'%Y-%m') ym from generate_series(
 (select date_trunc('month',min(bought)) from mart_orders),
 (select date_trunc('month',max(bought)) from mart_orders),interval '1 month') t(month_start)
), m as (
 select ym,count(*) n,sum(gmv) sales,avg(gmv) aov,
        avg((delay<=0)::int) otd,avg(low::int) low_rate
 from mart_delivery group by ym
)
select ym,coalesce(n,0) n,coalesce(sales,0) sales,aov,otd,low_rate,
  coalesce(sales,0)/nullif(lag(coalesce(sales,0)) over(order by ym),0)-1 mom
from calendar left join m using(ym) order by ym;
