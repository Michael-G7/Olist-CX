import unittest
import pandas as pd
from src.profile_olist import cohorts, summary


class ProfileTest(unittest.TestCase):
    def setUp(self):
        self.orders = pd.DataFrame(
            {
                "order_id": list("abcdef"),
                "order_status": ["delivered"] * 5 + ["canceled"],
                "order_purchase_timestamp": ["2018-01-01"] * 6,
                "order_delivered_customer_date": [
                    "2018-01-03 22:00",
                    "2018-01-04 01:00",
                    "2018-01-11 00:00",
                    "2017-12-30 09:00",
                    "2018-01-06 12:00",
                    None,
                ],
                "order_estimated_delivery_date": ["2018-01-03"] * 6,
            }
        )
        self.reviews = pd.DataFrame(
            {
                "order_id": ["a", "b", "b", "c"],
                "review_id": list("1234"),
                "review_score": [3, 5, 2, 1],
                "review_answer_timestamp": [
                    "2018-01-04",
                    "2018-01-02",
                    "2018-01-03",
                    "2018-01-12",
                ],
            }
        )

    def test_grain_and_bands(self):
        x, meta = cohorts(self.orders, self.reviews)
        self.assertEqual(meta["eligible"], 4)
        self.assertEqual(meta["reviewed"], 3)
        self.assertEqual(
            x.band.tolist(), ["within_eta", "late_1_2", "late_8_plus", "late_3_7"]
        )
        self.assertEqual(meta["answered_before_delivery"], 1)
        s = summary(x, "band").set_index(["group", "rule"])
        self.assertEqual(s.loc[("late_1_2", "latest"), "low"], 1)
        for rule in ["single_only", "post_delivery"]:
            self.assertEqual(s.loc[("late_1_2", rule), "scored"], 0)
        self.assertTrue(pd.isna(s.loc[("late_3_7", "latest"), "low_rate"]))

    def test_duplicate_orders_rejected(self):
        with self.assertRaises(ValueError):
            cohorts(pd.concat([self.orders, self.orders]), self.reviews)


if __name__ == "__main__":
    unittest.main()
