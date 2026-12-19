"""Profile the original Olist ZIP locally. Only aggregate counts leave memory."""

from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile
import json

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
REPORTS = ROOT / "reports"
DAYS = ("within_eta", "late_1_2", "late_3_7", "late_8_plus")
KEYS = {
    "orders": ["order_id"],
    "customers": ["customer_id"],
    "products": ["product_id"],
    "sellers": ["seller_id"],
    "order_items": ["order_id", "order_item_id"],
    "order_payments": ["order_id", "payment_sequential"],
    "order_reviews": ["order_id", "review_id"],
    "product_category_name_translation": ["product_category_name"],
    "geolocation": [],
}


def load(z, name):
    file = (
        f"olist_{name}_dataset.csv"
        if name != "product_category_name_translation"
        else f"{name}.csv"
    )
    return pd.read_csv(
        z.open(file),
        dtype="str",
        encoding="utf-8-sig",
        keep_default_na=False,
        na_values=[""],
    )


def inventory(z):
    tables, fields = [], []
    for name, key in KEYS.items():
        df = load(z, name)
        tables.append(
            dict(
                table=name,
                rows=len(df),
                columns=len(df.columns),
                candidate_key="+".join(key),
                key_null_rows=df[key].isna().any(axis=1).sum() if key else None,
                duplicate_key_excess=df.duplicated(key).sum() if key else None,
            )
        )
        for col in df:
            fields.append(
                dict(
                    table=name,
                    field=col,
                    missing=df[col].isna().sum(),
                    distinct=df[col].nunique(),
                )
            )
    pd.DataFrame(tables).to_csv(
        REPORTS / "tables.csv", index=False, float_format="%.0f"
    )
    pd.DataFrame(fields).to_csv(REPORTS / "fields.csv", index=False)


def cohorts(orders, reviews):
    if orders.order_id.isna().any() or not orders.order_id.is_unique:
        raise ValueError("Expected one row per order.")
    ts = pd.to_datetime(orders.order_purchase_timestamp, errors="coerce")
    end = pd.to_datetime(orders.order_delivered_customer_date, errors="coerce")
    eta = pd.to_datetime(orders.order_estimated_delivery_date, errors="coerce")
    delivered = orders.order_status.eq("delivered")
    valid = delivered & end.ge(ts) & eta.notna()
    x = orders.loc[valid, ["order_id"]].copy()
    x["arrival"] = end[valid]
    x["elapsed_days"] = (end.dt.normalize() - ts.dt.normalize()).dt.days[valid]
    x["delay"] = (end.dt.normalize() - eta.dt.normalize()).dt.days[valid]
    x["band"] = pd.cut(x.delay, [-float("inf"), 0, 2, 7, float("inf")], labels=DAYS)
    r = reviews[
        ["order_id", "review_id", "review_score", "review_answer_timestamp"]
    ].copy()
    r["score"] = pd.to_numeric(r.review_score, errors="coerce")
    r["answered"] = pd.to_datetime(r.review_answer_timestamp, errors="coerce")
    r = r[r.score.isin([1, 2, 3, 4, 5]) & r.answered.notna()].copy()
    r["multiple"] = r.order_id.duplicated(keep=False)
    r = r.sort_values(["answered", "review_id"]).drop_duplicates(
        "order_id", keep="last"
    )
    x = x.merge(r, on="order_id", how="left", validate="1:1")
    x["low"] = x.score.le(2)
    x["reviewed"] = x.score.notna()
    x["after"] = x.answered.ge(x.arrival)
    audit = dict(
        orders=len(orders),
        delivered=int(delivered.sum()),
        eligible=len(x),
        on_time=int(x.delay.le(0).sum()),
        multiple_reviews=int(x.multiple.sum()),
        reviewed=int(x.reviewed.sum()),
        answered_before_delivery=int((x.reviewed & ~x.after).sum()),
        first_purchase=str(ts.min()),
        last_purchase=str(ts.max()),
    )
    return x, audit


def summary(x, group):
    rows = []
    for label, b in x.groupby(group, observed=True):
        reviewed = b[b.reviewed]
        for method, s in [
            ("latest", reviewed),
            ("single_only", reviewed[reviewed.multiple.eq(False)]),
            ("post_delivery", reviewed[reviewed.after]),
        ]:
            rows.append(
                dict(
                    group=label,
                    rule=method,
                    eligible=len(b),
                    scored=len(s),
                    coverage=len(s) / len(b),
                    low=int(s.low.sum()),
                    low_rate=s.low.mean() if len(s) else None,
                )
            )
    return pd.DataFrame(rows)


def run(path):
    REPORTS.mkdir(exist_ok=True)
    with ZipFile(path) as z:
        inventory(z)
        x, audit = cohorts(load(z, "orders"), load(z, "order_reviews"))
    audit["sha256"] = sha256(path.read_bytes()).hexdigest()
    x["timing"] = x.delay.gt(0).map({True: "late", False: "within_eta"})
    for name, frame, col in [
        ("delay_bands", x, "band"),
        ("timing", x, "timing"),
        ("day_14", x[x.elapsed_days.eq(14)], "timing"),
    ]:
        stats = summary(frame, col)
        stats.to_csv(REPORTS / (name + ".csv"), index=False, float_format="%.6f")
        print(name, stats.to_string(index=False), sep="\n")
    by_day = []
    for day, frame in x.groupby("elapsed_days"):
        block = summary(frame, "timing")
        block.insert(0, "elapsed_days", day)
        by_day.append(block)
    pd.concat(by_day).to_csv(REPORTS / "by_day.csv", index=False, float_format="%.6f")
    print(audit)
    (REPORTS / "scope.json").write_text(
        json.dumps(audit, indent=2) + "\n", encoding="utf-8"
    )


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--zip", type=Path, default=ROOT / "data/raw/olist.zip")
    run(parser.parse_args().zip)
