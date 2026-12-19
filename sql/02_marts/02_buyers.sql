create or replace table mart_buyers as
with b as (
 select buyer,min(bought) first_buy,max(bought) last_buy,count(*) frequency,sum(gmv) monetary
 from mart_delivery group by buyer
)
select *,date_diff('day',last_buy,(select max(bought) from mart_delivery)) recency,
 ntile(4) over(order by monetary,buyer) spend_quartile
from b;

create or replace table mart_cohort as
with activity as (
 select distinct buyer,strftime(first_buy,'%Y-%m') cohort,date_diff('month',first_buy,bought) age
 from mart_delivery join mart_buyers using(buyer)
 -- End on a complete observed purchase month.
 where bought < timestamp '2018-09-01'
), sizes as (select cohort,count(*) as n from activity where age=0 group by cohort)
select s.cohort,s.n,t.age,count(a.buyer) as active,count(a.buyer)/s.n as retention
from sizes s cross join range(1,7) t(age)
left join activity a on s.cohort=a.cohort and t.age=a.age
where strptime(s.cohort,'%Y-%m')+t.age*interval '1 month' < timestamp '2018-09-01'
group by 1,2,3 order by 1,3;
