"""Build with python src/build.py --zip path/to/olist.zip."""

from pathlib import Path
import argparse
import json
import duckdb
from profile_olist import ROOT, REPORTS, KEYS, ZipFile, load, run

DB = ROOT / "data/processed/olist.duckdb"


def build(path):
    run(path)
    db = duckdb.connect(str(DB))
    with ZipFile(path) as z:
        for name, key in KEYS.items():
            frame = load(z, name)
            if key and (frame.duplicated(key).any() or frame[key].isna().any().any()):
                raise ValueError(f"Key violation {name}: stop before fan-out")
            db.register("input_frame", frame)
            db.execute(
                f"create or replace temp table raw_{name} as select * from input_frame"
            )
            db.unregister("input_frame")
    for sql in sorted((ROOT / "sql").glob("*/*.sql")):
        db.execute(sql.read_text())
    checks = {
        "unique_orders": "select count(distinct order_id)=count(*) and count(*)=(select count(*) from raw_orders) from mart_orders",
        "item_total": "select sum(gmv)=(select sum(price) from stg_lines) from mart_orders",
        "payment_total": "select sum(paid)=(select sum(payment_value::decimal(16,2)) from raw_order_payments) from mart_orders",
        "duration": "select count(*)=0 from mart_delivery where abs(total_d-handling_d-shipping_d)>0.000001",
        "independent_python_sample": f"select count(*)={json.loads((REPORTS/'scope.json').read_text())['eligible']} from mart_delivery",
    }
    for name, sql in checks.items():
        if not db.execute(sql).fetchone()[0]:
            raise ValueError(name)
    audit = {
        "excluded_status": "order_status!='delivered'",
        "missing_arrival": "order_status='delivered' and arrived is null",
        "negative_elapsed": "arrived<bought",
        "exclude_stage_metrics_only": "eligible and not coalesce(handoff_ok,false)",
        "over_30d_retained": "eligible and total_d>30",
        "missing_rating": "eligible and score is null",
        "missing_items": "gmv is null",
        "missing_geo": "lat is null",
        "multiple_sellers": "eligible and seller is null and units>0",
        "missing_payment": "paid is null",
        "approval_before_purchase": "approved<bought",
        "excluded_eta": "eta is null or eta<bought",
    }
    results = {
        k: db.execute("select count(*) from mart_orders where " + v).fetchone()[0]
        for k, v in audit.items()
    }
    results["older_reviews_removed"] = db.execute(
        "select count(*) from stg_reviews where rn>1"
    ).fetchone()[0]
    print(results)
    (REPORTS / "audit.json").write_text(
        json.dumps(
            dict(counts=results, conditions=audit, passed=list(checks)), indent=2
        )
    )
    for name in ["monthly", "cohort"]:
        db.execute("select * from mart_" + name).df().to_csv(
            REPORTS / (name + ".csv"), index=False
        )
    db.close()


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--zip", type=Path, default=ROOT / "data/raw/olist.zip")
    build(p.parse_args().zip)
