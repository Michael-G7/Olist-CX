"""Generate eight 300 dpi figures plus a single vector briefing."""

from pathlib import Path
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.ticker import PercentFormatter
import pandas as pd
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets/figures"
INK, GREEN, BLUE, ORANGE, GREY = "#13283e", "#008673", "#3566b8", "#cc5528", "#53697b"
plt.rcParams.update(
    {
        "text.parse_math": False,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "axes.spines.left": False,
        "axes.edgecolor": "#d5dfea",
        "xtick.color": GREY,
        "ytick.color": GREY,
        "text.color": INK,
        "axes.labelcolor": GREY,
        "font.size": 11,
        "legend.frameon": False,
        "axes.axisbelow": True,
    }
)


def read(name):
    return pd.read_csv(ROOT / "reports" / (name + ".csv"))


def canvas(title, subtitle):
    f, a = plt.subplots(figsize=(11.7, 6.4))
    f.subplots_adjust(left=0.105, right=0.94, top=0.74, bottom=0.19)
    f.text(
        0.06,
        0.92,
        "OLIST   /   CUSTOMER EXPERIENCE                                      BRAZIL     •     HISTORICAL ANALYSIS",
        weight="bold",
        color=GREEN,
        fontsize=10,
    )
    f.text(0.06, 0.83, title, fontsize=22, weight="bold")
    f.text(0.06, 0.775, subtitle, color=GREY, fontsize=12)
    a.grid(axis="y", color="#e5ebf1")
    a.tick_params(length=0, pad=8)
    return f, a


def save(f, pdf, name, note):
    f.text(0.06, 0.075, note, fontsize=10, color=GREY)
    f.text(
        0.06,
        0.032,
        "Source: Olist Brazilian E-Commerce Public Dataset   /   Adapted aggregates   /   CC BY-NC-SA 4.0",
        fontsize=9,
        color=GREY,
    )
    f.savefig(OUT / (name + ".png"), dpi=300)
    pdf.savefig(f)
    plt.close(f)


def monthly(pdf):
    d = read("monthly").query("'2017-01' <= ym <= '2018-08'").reset_index(drop=True)
    f, a = canvas(
        "The busiest month was not the least reliable",
        "November 2017 led order volume. On-time delivery bottomed out in March 2018 at 81.0%.",
    )
    a.bar(d.index, d.n, color="#b5dcd5", label="Delivered orders")
    a.set_xticks(d.index[::3], d.ym[::3])
    a.set_ylim(0, 9000)
    b = a.twinx()
    b.plot(d.index, d.otd, color=BLUE, lw=2.5, marker="o", ms=5, label="On time")
    b.set_ylim(0.78, 1.0)
    b.yaxis.set_major_formatter(PercentFormatter(1, 0))
    i = d.otd.idxmin()
    b.annotate(
        "81.0%",
        (i, d.otd[i]),
        xytext=(12, 6),
        textcoords="offset points",
        color=BLUE,
        weight="bold",
    )
    f.legend(ncol=2, loc="upper left", bbox_to_anchor=(0.10, 0.75))
    save(
        f,
        pdf,
        "01_performance",
        "Order month, not arrival month. Excludes sparse 2016 data and months with no eligible deliveries.",
    )


def timing(pdf):
    d = read("bands")
    f, a = canvas(
        "Who is still rating after delivery?",
        "For orders over a week late, only 76 of 2,781 final ratings came at or after arrival.",
    )
    for shift, y, c, t in [
        (-0.18, d.bad / d.rated, GREEN, "All final ratings"),
        (0.18, d.post_bad / d.post_n, BLUE, "At or after delivery"),
    ]:
        bars = a.bar(d.band + shift, y, width=0.34, color=c, label=t)
        a.bar_label(bars, labels=[f"{v:.1%}" for v in y], padding=5)
    a.set_xticks(d.band, ["On time", "1–2 days late", "3–7 days late", "8+ days late"])
    a.yaxis.set_major_formatter(PercentFormatter(1, 0))
    a.set_ylim(0, 0.95)
    a.legend(loc="upper left")
    save(
        f,
        pdf,
        "02_timing",
        "Low ratings = 1–2 stars. Differences between samples include selection effects. The two groups overlap.",
    )


def contrast(pdf):
    d = read("standardized")
    f, a = canvas(
        "The rating gap depends on the review window",
        "After standardizing for elapsed calendar days, the late vs. on-time gap is 26.0 pp overall and 4.3 pp after arrival.",
    )
    f.subplots_adjust(left=0.24)
    for i, r in d.iterrows():
        a.plot([r.lower * 100, r.upper * 100], [1 - i] * 2, color=BLUE, lw=3)
        a.scatter(r.gap * 100, 1 - i, s=120, color=GREEN, zorder=5)
        a.text(
            r.gap * 100, 1 - i + 0.18, f"{r.gap*100:.1f} pp", ha="center", weight="bold"
        )
    a.set_yticks([0, 1], ["After arrival\nn = 74,270", "All ratings\nn = 77,601"])
    a.set_ylim(-0.5, 1.55)
    a.axvline(0, ls="--", color=GREY)
    a.set_xlim(-1, 32)
    a.set_xlabel("Low-rating rate difference (percentage points)")
    save(
        f,
        pdf,
        "03_gap",
        "95% approximate intervals within common support. Different strata qualify for each estimate. No causal interpretation.",
    )


def routes(pdf):
    d = read("stages").iloc[:2]
    f, a = canvas(
        "The largest transit gap comes after handoff",
        "At P90, interstate transit takes 21.8 days vs. 9.3 days for same-state shipments.",
    )
    for i, r in d.iterrows():
        bars = a.bar(
            np.arange(4) + (i - 0.5) * 0.36,
            [r.prep50, r.prep90, r.ship50, r.ship90],
            0.35,
            color=[BLUE, GREEN][i],
            label=["Interstate", "Same state"][i],
        )
        a.bar_label(bars, fmt="%.1f", padding=4)
    a.set_xticks(
        range(4),
        ["To handoff · P50", "To handoff · P90", "Transit · P50", "Transit · P90"],
    )
    a.set_ylabel("Days")
    a.set_ylim(0, 25)
    a.legend()
    save(
        f,
        pdf,
        "04_routes",
        "Valid event order only. Seller state proxies shipment origin. Stage percentiles cannot be added to obtain total P90.",
    )


def retention(pdf):
    d = (
        read("cohort")
        .query("cohort>='2017-01'")
        .pivot(index="cohort", columns="age", values="retention")
    )
    f, a = canvas(
        "Repeat buying is uncommon",
        "Only 2,801 of 93,350 observed buyers placed more than one fulfilled order in the sample.",
    )
    a.grid(False)
    im = a.imshow(d.T * 100, aspect="auto", cmap="BuGn", vmin=0, vmax=1.2)
    a.set_xticks(range(0, len(d), 2), d.index[::2], rotation=20)
    a.set_yticks(range(6), ["M+" + str(i) for i in range(1, 7)])
    f.colorbar(im, ax=a, format="%.1f%%")
    save(
        f,
        pdf,
        "05_retention",
        "First observed purchase cohorts. White cells fall beyond August 2018. Light green includes measured zero activity.",
    )


def sellers(pdf):
    d = read("sellers").head(8)
    f, a = canvas(
        "Review volume and review risk rank sellers differently",
        "Seller #11 had fewer low ratings than #2 but a higher low-rating rate. Check handoff times first.",
    )
    for i, r in d.iterrows():
        a.hlines(7 - i, r.lower, r.upper, color=BLUE, lw=3)
        a.scatter(r.bad / r.rated, 7 - i, color=GREEN, s=62, zorder=3)
        a.text(r.upper + 0.006, 7 - i, f"{int(r.bad)} low", va="center", fontsize=10)
    a.set_yticks(range(7, -1, -1), ["#" + str(int(v)) for v in d.seller_rank])
    a.set_xlim(0, d.upper.max() + 0.065)
    a.xaxis.set_major_formatter(PercentFormatter(1, 0))
    save(
        f,
        pdf,
        "06_sellers",
        "Top eight by low-rating count among sellers with ≥100 single-seller orders. Wilson 95% intervals. IDs are volume ranks.",
    )


def targeting(pdf):
    d = read("queue")
    f, a = canvas(
        "A limited outreach budget can prioritize risk",
        "The top 20% captured 271 of 758 future low-rating events in the held-out sample.",
    )
    a.plot([0, 100], [0, 1], ls="--", color=GREY, label="Random selection")
    a.plot(d.pct, d.recall, color=GREEN, marker="o", label="LightGBM ranking")
    a.annotate(
        "35.8% of events",
        (20, 0.358),
        xytext=(7, 0.65),
        arrowprops={"arrowstyle": "->", "color": INK},
    )
    a.set_xlabel("Share of queue contacted")
    a.set_ylabel("Share of low-rating events covered")
    a.xaxis.set_major_formatter(PercentFormatter(100, 0))
    a.yaxis.set_major_formatter(PercentFormatter(1, 0))
    a.legend(loc="lower right")
    save(
        f,
        pdf,
        "07_targeting",
        "June–August 2018. Pooled retrospective ranking, not a simulation of a daily contact limit.",
    )


def economics(pdf):
    d = read("scenarios")
    f, a = canvas(
        "What reduction would cover outreach costs?",
        "With 457 contacts at R$0.50 each and R$20 per avoided event, break-even is a 4.22% relative reduction.",
    )
    bars = a.bar(range(4), d.net, color=[ORANGE, GREEN, GREEN, GREEN], width=0.56)
    a.bar_label(bars, fmt="%.2f", padding=5)
    a.set_xticks(range(4), [f"{e:.0%} reduction" for e in d.effect])
    a.set_ylabel("Illustrative net value (BRL)")
    a.axhline(0, color=GREY, lw=1)
    a.set_ylim(-370, 1050)
    save(
        f,
        pdf,
        "08_scenarios",
        "All intervention effects, costs and benefits are assumptions. No outreach outcomes are observed in Olist.",
    )


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True, parents=True)
    with PdfPages(ROOT / "reports/Briefing.pdf") as pdf:
        for fn in [
            monthly,
            timing,
            contrast,
            routes,
            retention,
            sellers,
            targeting,
            economics,
        ]:
            fn(pdf)
