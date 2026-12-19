"""Standalone checks of the signed-off Olist archive snapshot."""

import unittest
from pathlib import Path
import pandas as pd
import json

ROOT = Path(__file__).resolve().parents[1]


def read(key):
    return pd.read_csv(ROOT / "reports" / (key + ".csv"))


class Contracts(unittest.TestCase):
    def test_delivery_reconciliation(self):
        cube = read("cube")
        self.assertEqual(cube.n.sum(), 96470)
        self.assertEqual(cube.loc[cube.band == 0, "n"].sum(), 89936)
        self.assertAlmostEqual(cube.gmv.sum(), read("monthly").sales.sum(), places=2)
        self.assertTrue((cube.rated <= cube.n).all())
        self.assertTrue((cube.after_bad <= cube.after_n).all())
        self.assertTrue((cube.after_n <= cube.rated).all())

    def test_independent_implementations(self):
        bands = read("bands")
        raw = read("delay_bands")
        for rule, n, k in [
            ("latest", "rated", "bad"),
            ("post_delivery", "post_n", "post_bad"),
        ]:
            subset = raw[raw.rule == rule]
            self.assertListEqual(subset.scored.tolist(), bands[n].tolist())
            self.assertListEqual(subset.low.tolist(), bands[k].tolist())

    def test_buyers(self):
        self.assertEqual(read("rfm").orders.sum(), 96470)
        c = read("cohort")
        self.assertTrue((c.active <= c.n).all())
        self.assertTrue(
            (
                (pd.PeriodIndex(c.cohort, freq="M") + c.age.to_numpy())
                < pd.Period("2018-09")
            ).all()
        )

    def test_queue(self):
        q = read("queue")
        self.assertTrue(q.hits.is_monotonic_increasing)
        self.assertEqual(q.iloc[-1].recall, 1)
        self.assertEqual(q.iloc[-1].hits, read("model").events.iloc[0])
        self.assertAlmostEqual(read("scenarios").net.iloc[0], -228.5)

    def test_public_aggregates(self):
        for k in ["cube", "sellers", "locations", "queue", "categories", "rfm"]:
            self.assertFalse(
                set(read(k).columns)
                & {
                    "review_comment_message",
                    "seller_id",
                    "customer_id",
                    "order_id",
                    "buyer",
                }
            )
        site = (ROOT / "dashboards/index.html").read_text()
        self.assertNotIn("/*DATA*/", site)
        self.assertNotIn("review_comment_message", site)
        self.assertIn("CC BY-NC-SA 4.0", site)

    def test_audit(self):
        audit = json.loads((ROOT / "reports/audit.json").read_text())
        self.assertEqual(len(audit["passed"]), 5)
        self.assertEqual(
            read("stages").n.sum() + audit["counts"]["exclude_stage_metrics_only"],
            96470,
        )


if __name__ == "__main__":
    unittest.main()
