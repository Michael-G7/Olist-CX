from pathlib import Path
import json
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
UI = ROOT / "dashboards"
keys = "cube sellers categories stages rfm cohort queue standardized model locations".split()
data = {
    k: json.loads(pd.read_csv(ROOT / "reports" / f"{k}.csv").to_json(orient="records"))
    for k in keys
}
data["audit"] = json.loads((ROOT / "reports/audit.json").read_text())["counts"]
data["scope"] = json.loads((ROOT / "reports/scope.json").read_text())
page = (
    (UI / "template.html")
    .read_text()
    .replace("/*STYLE*/", (UI / "style.css").read_text())
    .replace("/*SCRIPT*/", (UI / "app.js").read_text())
    .replace(
        "/*DATA*/", json.dumps(data, separators=(",", ":")).replace("<", r"\u003c")
    )
)
(UI / "index.html").write_text(page)
