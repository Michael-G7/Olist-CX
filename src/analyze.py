"""Export only non-identifying aggregates. Never write row-level scores."""

import json
import duckdb
import numpy as np
import pandas as pd
from scipy.stats import chi2_contingency
from statsmodels.stats.proportion import proportion_confint, proportion_effectsize
from statsmodels.stats.power import NormalIndPower
from sklearn.metrics import roc_auc_score, average_precision_score, brier_score_loss
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from lightgbm import LGBMClassifier
from build import DB, REPORTS


def compare(x):
    """Direct standardization within exact elapsed calendar days on common support."""
    out = []
    for name, sub in [("latest", x[x.score.notna()]), ("post", x[x.post.eq(True)])]:
        g = (
            sub.groupby(["elapsed_days", "late"])
            .low.agg(["size", "sum"])
            .unstack(fill_value=0)
        )
        g = g[g["size"].min(axis=1) >= 20]
        n = g["size"].to_numpy(float)
        p = g["sum"].to_numpy(float) / n
        weights = n.sum(axis=1) / n.sum()
        means = weights @ p
        se = np.sqrt(((weights[:, None] ** 2) * p * (1 - p) / n).sum())
        diff = means[1] - means[0]
        test = chi2_contingency(pd.crosstab(sub.late, sub.low))
        out.append(
            [
                name,
                len(g),
                int(n.sum()),
                *means,
                diff,
                diff - 1.96 * se,
                diff + 1.96 * se,
                test.pvalue,
            ]
        )
    return pd.DataFrame(
        out, columns="sample strata n ontime late gap lower upper raw_chi_p".split()
    )


def risk(db):
    # Score at midnight one calendar day before ETA. No future delivery features.
    a = db.execute("""
    with candidates as (
      select *,date_trunc('day',eta)-interval '1 day' as cutoff from mart_orders
    )
    select cutoff,epoch(cutoff-bought)/86400 as age_d,
      case when shipped between bought and cutoff then epoch(cutoff-shipped)/86400 else -1 end since_dispatch,
      (shipped between bought and cutoff) is true as dispatched,
      units,gmv,freight,origin,dest,category,lane,dayofweek(cutoff) dow,
      exists(select 1 from stg_reviews r where r.order_id=c.order_id and
        r.answered>=cutoff and r.answered<cutoff+interval '30 days' and r.score<=2) as target
    from candidates c where bought<cutoff and (arrived is null or arrived>=cutoff)
      and (first_answer is null or first_answer>=cutoff) and cutoff<'2018-09-01'
    order by cutoff,order_id
    """).df()
    train = a.cutoff < "2018-05-01"
    test = a.cutoff >= "2018-06-01"
    y = a.target.astype(int)
    cols = [
        "age_d",
        "since_dispatch",
        "dispatched",
        "units",
        "gmv",
        "freight",
        "origin",
        "dest",
        "category",
        "lane",
        "dow",
    ]

    def features(mask):
        return (
            pd.get_dummies(
                a.loc[mask, cols],
                columns=["origin", "dest", "category", "lane", "dow"],
                dtype=float,
            )
            .fillna(0)
            .astype(float)
        )

    xt = features(train)
    xv = features(test).reindex(columns=xt.columns, fill_value=0)
    original = xt.columns.tolist()
    xt.columns = xv.columns = [f"x{i}" for i in range(xt.shape[1])]
    pred = {"Prior": np.full(test.sum(), y[train].mean())}
    models = {
        "Logistic": make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000)),
        "LightGBM": LGBMClassifier(
            n_estimators=90,
            num_leaves=10,
            learning_rate=0.05,
            min_child_samples=45,
            random_state=42,
            n_jobs=1,
            verbosity=-1,
        ),
    }
    for name, model in models.items():
        model.fit(xt, y[train])
        pred[name] = model.predict_proba(xv)[:, 1]
    # LightGBM native TreeSHAP contributions in log odds, grouped per original feature.
    fitted = models["LightGBM"].booster_
    shap = fitted.predict(xv, pred_contrib=True)
    np.testing.assert_allclose(
        shap.sum(axis=1), fitted.predict(xv, raw_score=True), atol=1e-6
    )
    importance = []
    for field in cols:
        indices = [
            i
            for i, col in enumerate(original)
            if col == field or col.startswith(field + "_")
        ]
        importance.append([field, np.abs(shap[:, indices].sum(axis=1)).mean()])
    importance = pd.DataFrame(
        importance, columns=["feature", "mean_abs_shap"]
    ).sort_values("mean_abs_shap", ascending=False)
    actual = y[test].to_numpy()
    rows = []
    for name, score in pred.items():
        rows.append(
            [
                name,
                int(train.sum()),
                len(actual),
                int(actual.sum()),
                actual.mean(),
                roc_auc_score(actual, score),
                average_precision_score(actual, score),
                brier_score_loss(actual, score),
            ]
        )
    metrics = pd.DataFrame(
        rows, columns="model train test events prevalence auc ap brier".split()
    )
    # Pre-specified LightGBM queue. Use the realized event count only for retrospective planning.
    score = pred["LightGBM"]
    ranking = actual[np.argsort(-score, kind="stable")]
    queue = []
    for percent in range(5, 101, 5):
        k = int(np.ceil(len(actual) * percent / 100))
        hits = int(ranking[:k].sum())
        queue.append(
            [percent, k, hits, hits / k, hits / actual.sum(), hits / k / actual.mean()]
        )
    q = pd.DataFrame(queue, columns="pct contacts hits precision recall lift".split())
    precision = q.loc[q.pct.eq(20), "precision"].item()
    arm = NormalIndPower().solve_power(
        effect_size=proportion_effectsize(precision, 0.9 * precision),
        power=0.8,
        alpha=0.05,
        ratio=1,
        alternative="two-sided",
    )
    scenarios = []
    for effect in [0, 0.05, 0.10, 0.20]:
        row = q[q.pct.eq(20)].iloc[0]
        scenarios.append(
            [
                effect,
                row.contacts,
                row.hits,
                row.hits * effect,
                row.contacts * 0.5,
                row.hits * effect * 20 - row.contacts * 0.5,
                int(np.ceil(arm)),
            ]
        )
    return dict(
        importance=importance,
        model=metrics,
        queue=q,
        scenarios=pd.DataFrame(
            scenarios,
            columns="effect contacts hits avoided cost net sample_per_arm".split(),
        ),
    )


def analyze():
    db = duckdb.connect(str(DB), read_only=True)

    def query(sql):
        return db.execute(sql).df()

    x = query("select *,delay>0 late from mart_delivery")
    tables = risk(db)
    tables["standardized"] = compare(x)
    tables["cube"] = query("""
     select ym, dest, band,count(*) n,round(sum(gmv),2) gmv,count(score) rated,
       count(*) filter (where low) bad,count(*) filter (where post) after_n,count(*) filter (where post and low) after_bad,
       count(*) filter (where low and has_text) written,count(*) filter (where low and has_text and delivery_term) mentions
     from mart_delivery group by all order by 1,2,3""")
    tables["rfm"] = query("""
     select case when frequency>1 then 'Repeat' else 'One purchase' end segment,
        case when recency<=90 then 'Recent' else 'Older' end recency_band,
        spend_quartile,count(*) buyers,sum(frequency) orders,round(sum(monetary),2) gmv
     from mart_buyers group by all order by 1,2,3""")
    tables["sellers"] = query("""
      with s as (select seller,origin,count(*) n,count(score) rated,count(*) filter (where low) bad,
          count(*) filter (where delay>0) late,median(handling_d) handling,median(shipping_d) shipping
          from mart_delivery where seller is not null group by seller,origin having count(*)>=100)
      select row_number() over(order by n desc,seller) as seller_rank,* exclude(seller)
      from s order by bad desc,n desc,seller_rank""")
    s = tables["sellers"]
    s["lower"], s["upper"] = proportion_confint(s.bad, s.rated, method="wilson")
    tables["categories"] = query(
        """select category,count(*) n,count(score) rated,count(*) filter (where low) bad,
       count(*) filter (where delay>0) late, sum(gmv) gmv from mart_delivery group by 1 having count(*)>=100 order by bad desc,category"""
    )
    tables["stages"] = query(
        """select lane,count(*) n,avg((delay<=0)::int) otd,
      quantile_cont(handling_d,.5) prep50, quantile_cont(handling_d,.9) prep90,
      quantile_cont(shipping_d,.5) ship50,quantile_cont(shipping_d,.9) ship90,
      median(total_d) p50,quantile_cont(total_d,.9) p90,quantile_cont(total_d,.95) p95,
      median(freight) freight from mart_delivery where handoff_ok group by lane order by n desc"""
    )
    tables["locations"] = query(
        """select dest,count(*) n,count(*) filter (where delay>0) late,median(lat) lat,median(lon) lon,
                  median(total_d) p50,quantile_cont(total_d,.95) p95 from mart_delivery group by dest order by n desc"""
    )
    tables["cohort"] = query("select * from mart_cohort order by cohort,age")
    tables["monthly"] = query("select * from mart_monthly order by ym")
    tables["bands"] = query(
        """select band,count(*) n,count(score) rated,count(*) filter (where low) bad,
       count(*) filter (where post) post_n,count(*) filter (where post and low) post_bad,
       count(*) filter (where low and has_text) written,count(*) filter (where low and has_text and delivery_term) mentions
       from mart_delivery group by band order by band"""
    )
    for key, df in tables.items():
        df.to_csv(REPORTS / (key + ".csv"), index=False, float_format="%.9g")
    for k in ["standardized", "model", "scenarios", "stages", "bands"]:
        print(tables[k].to_string(index=False))
    db.close()


if __name__ == "__main__":
    analyze()
