"use strict";
const $ = (s) => document.querySelector(s);
let zh = location.hash === "#zh",
  page = 0,
  year = "",
  state = "",
  post = false,
  metric = "n",
  sort = "bad",
  size = 100,
  cat = false;
const L = (en, cn) => (zh ? cn : en),
  num = (x) =>
    Number.isFinite(x)
      ? x.toLocaleString("en-US", { maximumFractionDigits: 0 })
      : "—",
  pct = (x, d = 1) => (Number.isFinite(x) ? (100 * x).toFixed(d) + "%" : "—"),
  money = (x) => "R$ " + num(x),
  sum = (a, k) => a.reduce((n, r) => n + (r[k] || 0), 0),
  short = (x) =>
    x >= 1e6
      ? (x / 1e6).toFixed(2) + "M"
      : x >= 1000
        ? (x / 1000).toFixed(1) + "k"
        : num(x);
const paths = [
  "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  "M2 5h13v12H8 M4 17H2 M15 9h4l3 4v4h-2 M15 17h1 M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M20 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  "M16 20v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M17 4q6 3 0 7 M18 14q4 1 4 6",
  "M4 10v11h16V10 M2 9l2-6h16l2 6q-2 5-7 0-3 5-6 0-4 5-7 0 M9 21v-6h6v6",
  "M9 3h6 M10 3v6L3 20q0 1 2 1h14q2 0 2-1L14 9V3 M7 14h10",
  "M3 4q5-2 9 1 4-3 9-1v16q-5-2-9 1-4-3-9-1z M12 5v16",
  "M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M8 5l9 5",
  "M3 5h18v14H3z M3 10h18 M7 15h4",
  "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2",
  "M3 4h18v13H9l-6 4z M7 9h10 M7 13h6",
  "M12 3v12m-5-5 5 5 5-5 M3 15v5h18v-5",
  "M21 13A9 9 0 1 1 11 3Q9 15 21 13Z",
  "M3 12a9 9 0 1 1 3 7M3 5v7h7",
];
const icon = (i) =>
  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="${paths[i]}"/></svg>`;
const titles = () =>
  zh
    ? [
        "经营总览",
        "履约与评价",
        "客户复购",
        "卖家与品类",
        "策略实验室",
        "数据与口径",
      ]
    : [
        "Overview",
        "Delivery & CX",
        "Customers",
        "Sellers",
        "Strategy lab",
        "Methodology",
      ];
const labels = () =>
  zh
    ? ["准时或提前", "晚 1–2 天", "晚 3–7 天", "晚 8 天及以上"]
    : ["On time or early", "1–2 days late", "3–7 days late", "8+ days late"];
const title = (a, b, tools = "") =>
    `<div class=head><div><h1>${a}</h1><div class=sub>${b}</div></div><div class=tools>${tools}</div></div>`,
  panel = (t, body, extra = "", wide = false) =>
    `<section class="panel ${wide ? "full" : ""}"><div class=split><h2>${t}</h2>${extra}</div>${body}</section>`,
  note = (s) => `<div class=notice>${s}</div>`,
  sub = (s) => `<div class=sub>${s}</div>`,
  grid = (a, b, eq = false) =>
    `<div class="grid ${eq ? "equal" : ""}">${a + b}</div>`,
  metricCard = (i, name, val, foot, svg = "") =>
    `<div class=metric><div class=label><i>${icon(i)}</i>${name}</div>${svg}<div class=value>${val}</div><small>${foot}</small></div>`,
  cards = (items) =>
    "<div class=metrics>" +
    items.map((x) => metricCard(...x)).join("") +
    "</div>",
  table = (headers, rows) =>
    `<div class=table><table><thead><tr>${headers.map((t) => "<th>" + t + "</th>").join("")}</tr></thead><tbody>${rows.map((r) => "<tr>" + r.map((v) => "<td>" + v + "</td>").join("") + "</tr>").join("")}</tbody></table></div>`,
  dot = (c) => `<i class=dot style="background:${c}"></i>`,
  select = (name, opts, key, fn) =>
    `<select aria-label="${name}" onchange="${fn};render()">${opts.map(([v, t]) => `<option value="${v}" ${v == key ? "selected" : ""}>${t}</option>`).join("")}</select>`;
function totals(a) {
  const n = sum(a, "n"),
    gmv = sum(a, "gmv"),
    rated = sum(a, post ? "after_n" : "rated"),
    bad = sum(a, post ? "after_bad" : "bad"),
    late = sum(
      a.filter((r) => r.band > 0),
      "n",
    );
  return {
    n,
    gmv,
    rated,
    bad,
    late,
    otd: 1 - late / n,
    rate: bad / rated,
    aov: gmv / n,
  };
}
const slice = () =>
  D.cube.filter((r) => r.ym.startsWith(year) && (!state || state == r.dest));
const split = (a, k) =>
  [...new Set(a.map((r) => r[k]))].map((key) => ({
    key,
    ...totals(a.filter((r) => r[k] == key)),
  }));
function spark(rows, k, color) {
  const values = rows.map((r) => r[k]).filter(Number.isFinite),
    lo = Math.min(...values),
    span = Math.max(...values) - lo || 1;
  if (values.length < 3) return "";
  const path = values
    .map(
      (v, i) =>
        `${i ? "L" : "M"}${(i * 80) / (values.length - 1)} ${25 - (22 * (v - lo)) / span}`,
    )
    .join(" ");
  return `<svg class=spark viewBox="0 0 80 30" aria-hidden="true"><path d="${path} V30 H0Z" fill="${color}" opacity=".09"/><path d="${path}" stroke="${color}" stroke-width="2" fill="none" stroke-linejoin="round"/></svg>`;
}
function trend(rows) {
  const w = innerWidth < 580 ? 350 : innerWidth < 1300 ? 480 : 620,
    h = 236,
    l = 48,
    r = 14,
    b = 30,
    t = 16,
    width = w - l - r,
    height = h - t - b;
  const v = rows.map((x) => x[metric]),
    max =
      Math.ceil(
        (Math.max(...v) * 1.045 || 1) /
          Math.pow(10, Math.floor(Math.log10(Math.max(...v) || 1))),
      ) * Math.pow(10, Math.floor(Math.log10(Math.max(...v) || 1)));
  const step = width / rows.length,
    X = (i) => l + step * (i + 0.5),
    Y = (v) => h - b - (height * v) / max;
  const path = v.map((v, i) => `${i ? "L" : "M"}${X(i)},${Y(v)}`).join(" ");
  const f = (x) => (metric == "gmv" ? money(x) : num(x));
  const peak = v.indexOf(Math.max(...v));
  let svg = `<svg class=chart viewBox="0 0 ${w} ${h}" aria-label="${L("Monthly trend", "按月趋势")}"><defs><linearGradient id="a" x1="0" x2="0" y1="0" y2="1"><stop stop-color="var(--a)" stop-opacity=".27"/><stop offset="1" stop-color="var(--a)" stop-opacity=".015"/></linearGradient></defs>`;
  for (let j = 0; j <= 4; j++) {
    let y = Y((max * j) / 4);
    svg += `<path d="M${l},${y}H${w - r}" stroke="var(--border)" stroke-dasharray="4 4"/><text x="${l - 8}" y="${y + 4}" text-anchor="end">${short((max * j) / 4)}</text>`;
  }
  svg += `<path d="${path}V${h - b}H${X(0)}Z" fill="url(#a)"/><path d="${path}" fill="none" stroke="var(--a)" stroke-width="3" stroke-linejoin="round"/>`;
  const stride = Math.ceil(rows.length / (w > 500 ? 7 : 4));
  rows.forEach((d, i) => {
    const tooltip = `${d.key} · ${num(d.n)} ${L("orders", "单")}&#10;GMV  ${money(d.gmv)}&#10;${L("On time", "准时率")}  ${pct(d.otd)}&#10;${L("Low ratings", "低分率")}  ${pct(d.rate)}`;
    svg += `<g role="button" tabindex="0" aria-label="${d.key}" onclick="drill('ym','${d.key}')" data-tip="${tooltip}"><circle cx="${X(i)}" cy="${Y(v[i])}" r="${i == peak ? 5 : 3.5}" fill="var(--card)" stroke="var(--a)" stroke-width="2.5"/><rect x="${X(i) - step / 2}" y="0" width="${step}" height="${h - b}" fill="transparent"/>${i % stride == 0 ? `<text text-anchor="middle" x="${X(i)}" y="${h - 5}">${d.key.slice(2).replace("-", "/")}</text>` : ""}</g>`;
  });
  return (
    svg +
    "</svg>" +
    sub(
      L("Peak", "最高") +
        " · " +
        rows[peak].key +
        " · " +
        f(v[peak]) +
        "　" +
        L("Select a month for details", "点击月份查看明细"),
    )
  );
}
function show(html) {
  $("#details").innerHTML = html;
  $("dialog").showModal();
}
function drill(k, key) {
  let a = slice().filter((x) => x[k] == key),
    s = totals(a);
  show(
    `<h2>${k == "band" ? labels()[+key] : key}</h2>` +
      sub(
        num(s.n) +
          " " +
          L("orders", "单") +
          " · " +
          (post ? L("After delivery", "签收后") : L("All ratings", "所有评分")),
      ) +
      table(
        [
          L("Segment", "分组"),
          L("Orders", "订单"),
          L("Rated", "评分"),
          L("Low", "低分"),
          L("Rate", "低分率"),
        ],
        split(a, k == "band" ? "dest" : "band")
          .sort((a, b) => b.bad - a.bad)
          .map((r) => [
            k == "band" ? r.key : labels()[r.key],
            num(r.n),
            num(r.rated),
            num(r.bad),
            pct(r.rate, 2),
          ]),
      ) +
      note(
        "GMV " +
          money(s.gmv) +
          " · AOV " +
          money(s.aov) +
          " · OTD " +
          pct(s.otd, 2),
      ),
  );
}
function bands(a) {
  return panel(
    L("Low ratings by delay", "延迟与低分率"),
    sub(L("1–2 stars among rated orders", "1–2 星订单占有效评分订单的比例")) +
      labels()
        .map((label, i) => {
          let s = totals(a.filter((d) => d.band == i));
          return `<button class=band onclick="drill('band',${i})" data-tip="${num(s.bad)} / ${num(s.rated)} · ${L("coverage", "覆盖率")} ${pct(s.rated / s.n)}"><span class=row>${label}<strong>${pct(s.rate, 2)}</strong></span><span class=track><span style="width:${100 * (s.rate || 0)}%;background:${["var(--a)", "#efb351", "#f48752", "#dc6148"][i]}"></span></span></button>`;
        })
        .join("") +
      sub(
        L("Select a bar for the state breakdown.", "点击条形图查看各州贡献。"),
      ),
  );
}
function filters() {
  return (
    select(
      "Year",
      [
        ["", L("All years", "所有年份")],
        ...["2016", "2017", "2018"].map((x) => [x, x]),
      ],
      year,
      "year=this.value",
    ) +
    select(
      "State",
      [
        ["", L("All states", "所有州")],
        ...D.locations.map((x) => [x.dest, x.dest]),
      ],
      state,
      "state=this.value",
    ) +
    select(
      "Ratings",
      [
        [0, L("All ratings", "所有评分")],
        [1, L("After delivery", "签收后评分")],
      ],
      +post,
      "post=!!+this.value",
    ) +
    `<button title="Reset" aria-label="Reset" onclick="year=state='';post=false;render()">${icon(12)}</button>`
  );
}
function overview() {
  const a = slice(),
    s = totals(a),
    m = split(a, "ym"),
    trendMonths = m.filter((r) => year == "2016" || r.key >= "2017");
  if (!trendMonths.length) trendMonths.push(...m);
  const head = title(
    L("Marketplace overview", "平台经营总览"),
    L(
      "Delivered orders by purchase date · Brazil",
      "按下单日期统计的已送达订单 · 巴西",
    ),
    filters(),
  );
  if (!a.length)
    return (
      head +
      note(
        L(
          "No eligible deliveries. Reset the filters.",
          "该组合没有有效订单，请重置筛选。",
        ),
      )
    );
  let late = a.filter((x) => x.band > 0),
    before = sum(late, "rated") - sum(late, "after_n"),
    base = sum(late, "rated"),
    share = before / base;
  const byState = split(a, "dest")
    .sort((x, y) => y.late - x.late)
    .slice(0, 6);
  return (
    head +
    cards([
      [
        6,
        L("Orders", "有效订单"),
        num(s.n),
        num(s.late) + L(" late", " 笔晚到"),
        spark(m, "n", "var(--a)"),
      ],
      [
        7,
        L("Item GMV", "商品交易额"),
        "R$ " + short(s.gmv),
        "AOV " + money(s.aov),
        spark(m, "gmv", "var(--blue)"),
      ],
      [
        8,
        L("On-time delivery", "准时交付率"),
        pct(s.otd, 2),
        num(s.n - s.late) + L(" on time", " 笔准时"),
        spark(m, "otd", "var(--a)"),
      ],
      [
        9,
        L("Low rating rate", "低分率"),
        pct(s.rate, 2),
        num(s.bad) + " / " + num(s.rated) + L(" rated", " 笔评分"),
        spark(m, "rate", "var(--red)"),
      ],
    ]) +
    grid(
      panel(
        L("Monthly trend", "月度趋势"),
        sub(
          L("Active months", "有订单月份") +
            " · " +
            trendMonths[0].key +
            " – " +
            trendMonths.at(-1).key,
        ) + trend(trendMonths),
        select(
          "Metric",
          [
            ["n", L("Orders", "订单")],
            ["gmv", "GMV (R$)"],
            ["late", L("Late orders", "晚到订单")],
          ],
          metric,
          "metric=this.value",
        ),
      ),
      bands(a),
    ) +
    grid(
      panel(
        L("Where late orders concentrate", "晚到订单集中在哪些州"),
        table(
          [
            L("State", "收货州"),
            L("Orders", "订单"),
            L("Late", "晚到"),
            L("On time", "准时率"),
            L("Low rating", "低分率"),
          ],
          byState.map((r) => [
            `<button class=link onclick="drill('dest','${r.key}')">${r.key}</button>`,
            num(r.n),
            num(r.late),
            pct(r.otd),
            pct(r.rate),
          ]),
        ),
        `<button class=link onclick="go(1)">${L("View delivery", "查看履约")}</button>`,
      ),
      panel(
        L("When did buyers rate?", "买家何时评分？"),
        sub(L("Late orders · all review times", "晚到订单 · 所有评分时间")) +
          `<div class="flex ringbox"><div class=ring style="background:conic-gradient(var(--heat) ${100 * (share || 0)}%,var(--a) 0)"><b>${pct(share)}</b></div><div><p>${dot("var(--heat)") + L("Before arrival", "签收前")} <b>${num(before)}</b></p><p>${dot("var(--a)") + L("After arrival", "签收后")} <b>${num(base - before)}</b></p></div></div>` +
          note(
            L(
              "Switch to after-delivery ratings to see how the sample changes.",
              "切换至签收后评分，比较低分率及样本量变化。",
            ),
          ),
      ),
    )
  );
}

const only = () =>
  L(
    "Full study sample · independent of overview filters",
    "全量样本 · 不受总览筛选影响",
  );
function delivery() {
  const g = D.standardized;
  return (
    title(L("Delivery & experience", "履约与评价"), only()) +
    panel(
      L(
        "How much does the rating gap change?",
        "评价时间对低分率差距有什么影响？",
      ),
      sub(
        L(
          "Compare orders that took the same number of calendar days. Each group needs ≥20 ratings per day.",
          "对相同配送天数的订单分层加权，每层两组均至少 20 个评分。",
        ),
      ) +
        table(
          [
            L("Review window", "评价时点"),
            "N",
            L("On time", "准时低分率"),
            L("Late", "晚到低分率"),
            L("Gap", "差距"),
            "95% CI",
          ],
          g.map((r, i) => [
            i ? L("After delivery", "签收后") : L("All", "全部"),
            num(r.n),
            pct(r.ontime),
            pct(r.late),
            `<b class=hot>${(r.gap * 100).toFixed(1)} pp</b>`,
            `${(r.lower * 100).toFixed(1)} – ${(r.upper * 100).toFixed(1)} pp`,
          ]),
        ) +
        note(
          L(
            "Different buyers remain in each sample. This comparison cannot establish the effect of faster delivery.",
            "两个样本的构成不同，差距不能解释为加速配送的因果效果。",
          ),
        ),
      "",
      true,
    ) +
    grid(
      panel(
        L("Transit time by route", "不同线路的运输时长"),
        sub(L("Handoff to arrival · days", "从交运到签收 · 天")) +
          D.stages
            .map(
              (r) =>
                `<div class=band><div class=row>${L(r.lane, { Local: "同州", Interstate: "跨州", Mixed: "多州发货" }[r.lane])} <strong>${r.ship50.toFixed(1)} / ${r.ship90.toFixed(1)}</strong></div><div class=track><span style="width:${(100 * r.ship90) / 25}%;background:var(--blue)"><span style="background:var(--a);width:${(100 * r.ship50) / r.ship90}%"></span></span></div></div>`,
            )
            .join("") +
          `<div class=legend>${dot("var(--a)")}P50 ${dot("var(--blue)")}P90</div>`,
      ),
      panel(
        L("Delivery terms in low reviews", "低分评论中的物流词汇"),
        sub(
          L(
            "Portuguese keyword matches in written comments",
            "葡萄牙语关键词匹配，仅含有正文的低分评论",
          ),
        ) +
          labels()
            .map((v, i) => {
              let a = D.cube.filter((r) => r.band == i),
                n = sum(a, "written"),
                k = sum(a, "mentions");
              return `<div class=band><div class=row>${v}<b>${pct(k / n)} · ${num(k)}/${num(n)}</b></div><div class=track><span style="width:${(100 * k) / n}%;background:var(--a)"></span></div></div>`;
            })
            .join(""),
      ),
      true,
    ) +
    panel(
      L("Route scorecard", "线路表现"),
      sub(
        L(
          "Valid handoffs only · elapsed days · freight in BRL",
          "仅含有效交运时间 · 天 · 运费单位 BRL",
        ),
      ) +
        table(
          [
            L("Route", "线路"),
            "N",
            "OTD",
            L("To handoff P50", "交运前 P50"),
            L("Total P50", "全程 P50"),
            "P90",
            "P95",
            L("Freight P50", "运费 P50"),
          ],
          D.stages.map((r) => [
            r.lane,
            num(r.n),
            pct(r.otd),
            ...[r.prep50, r.p50, r.p90, r.p95, r.freight].map((v) =>
              v.toFixed(2),
            ),
          ]),
        ),
      "",
      true,
    )
  );
}
function customers() {
  let buyers = sum(D.rfm, "buyers"),
    repeat = sum(
      D.rfm.filter((r) => r.segment == "Repeat"),
      "buyers",
    ),
    c = D.cohort.filter((r) => r.cohort >= "2017"),
    m = c.filter((r) => r.age == 1);
  return (
    title(L("Customer retention", "客户复购"), only()) +
    cards([
      [2, L("Buyers", "买家"), num(buyers), L("Unique IDs", "去重买家")],
      [6, L("Repeat buyers", "复购买家"), num(repeat), pct(repeat / buyers)],
      [
        7,
        L("Sales per buyer", "人均交易额"),
        money(sum(D.rfm, "gmv") / buyers),
        L("Excludes freight", "不含运费"),
      ],
      [
        8,
        L("Month 1 return", "次月复购"),
        pct(sum(m, "active") / sum(m, "n"), 2),
        L("2017+ cohorts", "2017 年起可观察批次"),
      ],
    ]) +
    panel(
      L("Repeat purchase by first order month", "首购月与后续复购"),
      sub(
        L(
          "Share buying again in each month. Blank cells are not yet observable. Darker cells indicate higher retention.",
          "各月再购人数占首购人数之比，颜色越深复购率越高。横线表示观察期不足。",
        ),
      ) +
        table(
          [
            L("Cohort", "首购月"),
            L("Buyers", "人数"),
            "M+1",
            "M+2",
            "M+3",
            "M+4",
            "M+5",
            "M+6",
          ],
          m
            .slice()
            .reverse()
            .map((r) => [
              r.cohort,
              num(r.n),
              ...[1, 2, 3, 4, 5, 6].map((i) => {
                let v = c.find((x) => x.cohort == r.cohort && x.age == i);
                return v
                  ? `<span data-tip="${v.active} / ${v.n}" style="display:block;padding:6px;background:rgba(10,180,154,${Math.min(0.8, v.retention * 75)})">${pct(v.retention, 2)}</span>`
                  : "—";
              }),
            ]),
        ),
      "",
      true,
    ) +
    panel(
      L("Recency, frequency & spend", "最近消费、频次与金额"),
      sub(
        L(
          "Recent = last 90 days of observed purchases. Q4 is the highest spend quartile.",
          "近期指样本最后 90 天内消费，Q4 为消费金额最高四分位。",
        ),
      ) +
        table(
          [
            L("Segment", "分组"),
            "R",
            "M",
            L("Buyers", "买家"),
            L("Orders", "订单"),
            "GMV",
          ],
          D.rfm.map((r) => [
            r.segment,
            r.recency_band,
            "Q" + r.spend_quartile,
            num(r.buyers),
            num(r.orders),
            money(r.gmv),
          ]),
        ),
      "",
      true,
    )
  );
}
function sellers() {
  const a = (cat ? D.categories : D.sellers)
    .filter((v) => v.n >= size)
    .map((r) => ({ ...r, rate: r.bad / r.rated, delay: r.late / r.n }))
    .sort((a, b) => b[sort] - a[sort]);
  const tools =
    select(
      "Group",
      [
        [0, L("Sellers", "卖家")],
        [1, L("Categories", "品类")],
      ],
      +cat,
      "cat=!!+this.value",
    ) +
    select(
      "Minimum",
      [100, 250, 500, 1000].map((v) => [v, "≥ " + v]),
      size,
      "size=+this.value",
    ) +
    select(
      "Sort",
      [
        ["bad", L("Low count", "低分量")],
        ["rate", L("Low rate", "低分率")],
        ["delay", L("Late rate", "晚到率")],
        ["n", L("Orders", "订单量")],
      ],
      sort,
      "sort=this.value",
    );
  return (
    title(L("Seller performance", "卖家表现"), only(), tools) +
    panel(
      L("Review priorities", "优先排查对象"),
      sub(
        cat
          ? L(
              "Orders with multiple categories are grouped as mixed.",
              "跨品类订单统一记为 mixed。",
            )
          : L(
              "Single-seller orders only. Seller numbers are anonymous volume ranks. Intervals use Wilson 95%.",
              "仅含单卖家订单。编号为匿名订单量排名，低分率区间为 Wilson 95%。",
            ),
      ) +
        table(
          [
            cat ? L("Category", "品类") : L("Seller", "卖家"),
            L("Orders", "订单"),
            L("Rated", "有评分"),
            L("Low", "低分"),
            L("Low rate", "低分率"),
            L("Late", "晚到率"),
            ...(cat ? ["GMV"] : ["95% CI", L("Handoff P50", "交运前中位数")]),
          ],
          a.map((r) => [
            cat
              ? r.category.replaceAll("_", " ")
              : "#" + r.seller_rank + " · " + r.origin,
            num(r.n),
            num(r.rated),
            num(r.bad),
            `<b class=hot>${pct(r.rate)}</b>`,
            pct(r.delay),
            ...(cat
              ? [money(r.gmv)]
              : [
                  pct(r.lower) + " – " + pct(r.upper),
                  r.handling.toFixed(1) + " d",
                ]),
          ]),
        ),
      "",
      true,
    )
  );
}
function lab() {
  let m = D.model[2];
  return (
    title(
      L("Outreach simulator", "客服干预模拟"),
      L(
        "June–August 2018 · one day before the estimated delivery date",
        "2018 年 6–8 月 · 预计送达日前一天",
      ),
    ) +
    cards([
      [
        6,
        L("Test orders", "测试订单"),
        num(m.test),
        L("At-risk proxy", "待签收代理样本"),
      ],
      [9, L("Low reviews", "低分事件"), num(m.events), pct(m.prevalence)],
      [0, "ROC AUC", m.auc.toFixed(3), "LightGBM"],
      [
        4,
        "Average precision",
        m.ap.toFixed(3),
        L("Baseline", "基线") + " " + m.prevalence.toFixed(3),
      ],
    ]) +
    grid(
      panel(
        L("Scenario assumptions", "模拟参数"),
        sub(
          L(
            "Change the inputs to test break-even conditions.",
            "改变假设，检查盈亏平衡条件。",
          ),
        ) +
          [
            [L("Contact top", "联系高风险订单前"), 5, 100, 5, 20],
            [L("Relative reduction", "低分相对降幅"), 0, 40, 1, 10],
            [L("Cost per contact", "每次联系成本"), 0, 4, 0.1, 0.5],
            [
              L("Value per avoided event", "每减少一次低分的价值"),
              0,
              80,
              1,
              20,
            ],
          ]
            .map(
              ([t, min, max, step, v], i) =>
                `<label><span class=row style="margin-top:16px">${t}<b id="val${i}"></b></span><input id="r${i}" type="range" min="${min}" max="${max}" step="${step}" value="${params[i]}" oninput="simulate()"></label>`,
            )
            .join(""),
      ),
      panel(L("Projected result", "预计结果"), '<div id="result"></div>'),
      true,
    ) +
    panel(
      L("Time-based validation", "按时间留出验证"),
      table(
        ["Model", "Train", "Test", "ROC AUC", "Average precision", "Brier ↓"],
        D.model.map((m) => [
          m.model,
          num(m.train),
          num(m.test),
          m.auc.toFixed(3),
          m.ap.toFixed(3),
          m.brier.toFixed(3),
        ]),
      ) +
        note(
          L(
            "Historical targeting only. No outreach was observed. Test the message against usual service before rollout.",
            "历史数据只用于排序，没有真实客服干预记录。推广前需与常规服务做随机对照。",
          ),
        ),
      "",
      true,
    )
  );
}
let params = [20, 10, 0.5, 20];
function simulate() {
  const [p, e, c, v] = [0, 1, 2, 3].map((i) => {
    let a = +$("#r" + i).value;
    $("#val" + i).textContent = i < 2 ? a + "%" : "R$ " + a.toFixed(2);
    return a;
  });
  params = [p, e, c, v];
  let r = D.queue.find((q) => q.pct == p),
    avoid = (r.hits * e) / 100,
    cost = r.contacts * c;
  $("#result").innerHTML =
    `<div class="value ${avoid * v >= cost ? "good" : "hot"}">${"R$ " + (avoid * v - cost).toFixed(2)}</div>` +
    sub(L("Hypothetical net value", "假设净收益")) +
    table(
      [L("Measure", "指标"), L("Estimate", "估算")],
      [
        [L("Contacts", "联系数"), num(r.contacts)],
        [L("Observed events", "实际低分事件"), num(r.hits)],
        [
          L("Precision / lift", "精确率 / 提升倍数"),
          pct(r.precision) + " / " + r.lift.toFixed(2) + "×",
        ],
        [L("Avoided events", "预计减少"), avoid.toFixed(1)],
        [L("Contact spend", "联系成本"), "R$ " + cost.toFixed(2)],
        [
          L("Break-even reduction", "盈亏平衡所需降幅"),
          v ? pct(cost / (v * r.hits)) : "—",
        ],
      ],
    );
}

function methodology() {
  const s = D.scope,
    d = D.audit;
  return (
    title(
      L("Data & definitions", "数据与口径"),
      L(
        "Independent analysis of Olist’s public Brazilian marketplace data",
        "Olist 巴西电商公开数据独立分析",
      ),
    ) +
    grid(
      panel(
        L("Order reconciliation", "订单核对"),
        table(
          [L("Scope", "口径"), "N"],
          [
            [L("Raw orders", "原始订单"), num(s.orders)],
            [L("Not delivered", "未送达状态"), num(d.excluded_status)],
            [L("Missing arrival", "缺失签收时间"), num(d.missing_arrival)],
            [L("Eligible orders", "有效订单"), num(s.eligible)],
            [L("Rated orders", "有评分"), num(s.reviewed)],
            [L("Multiple ratings", "多条评分"), num(s.multiple_reviews)],
            [
              L("Over 30 days, kept", "超过 30 天，保留"),
              num(d.over_30d_retained),
            ],
            [
              L("Excluded from stage metrics", "仅排除分段耗时"),
              num(d.exclude_stage_metrics_only),
            ],
          ],
        ),
      ),
      panel(
        L("Counting rules", "计算方式"),
        `<div class=note>${(zh ? ["每单一行。GMV 为商品金额，不含运费，AOV 为每单 GMV。运费不代表物流成本。", "以当地自然日比较签收与预计日期，当天算准时。跨州用卖家登记州和买家州近似。", "评价取每单最后一次有效提交，1–2 星为低分。签收后口径不回填缺失评分。", "趋势默认展示 2017 年起有有效订单的月份。总览包含 2016 年零散样本。卡片小图为筛选后的月度趋势。"] : ["One row per order. GMV excludes freight. AOV is GMV per order. Freight is a charge, not a cost estimate.", "On time means arrival by the end of the estimated date. Seller state approximates origin.", "Use the last valid rating per order. Low = 1–2 stars. Unrated orders stay out of rating denominators.", "The main trend defaults to active months from 2017. Totals and sparklines include sparse 2016 activity."]).map((v) => "<p>" + v + "</p>").join("")}</div>`,
      ),
      true,
    ) +
    panel(
      L("Decision limits", "决策边界"),
      `<div class=note><p>${L("Score orders with no recorded delivery or prior rating at midnight one day before ETA. Historical cancellation times are missing. Exclude canceled orders in a live pilot. Target: any 1–2 star review in the following 30 days.", "预计送达日前一天零点，对尚无签收和评价记录的订单打分。缺少取消时间，线上试验需另排除已取消订单。目标为未来 30 天内出现低分。")}</p><p>${L("Training ends in April 2018. May separates training labels from the test set. Simulation assumes the selected orders are reachable and uses illustrative BRL values.", "训练截至 2018 年 4 月，5 月用于隔离标签窗口。模拟假定可联系选中订单，金额仅供情景分析。")}</p></div>`,
      "",
      true,
    )
  );
}
function go(n) {
  page = n;
  render();
  window.scrollTo(0, 0);
}
function download() {
  let data =
    page === 0
      ? split(slice(), "ym")
      : page === 1
        ? D.stages
        : page === 2
          ? D.cohort
          : page === 3
            ? (cat ? D.categories : D.sellers).filter((x) => x.n >= size)
            : page === 4
              ? D.queue.map((r) => ({
                  ...r,
                  relative_reduction: params[1] / 100,
                  contact_cost: params[2],
                  value: params[3],
                  net:
                    ((r.hits * params[1]) / 100) * params[3] -
                    r.contacts * params[2],
                }))
              : [D.audit];
  if (!data.length) return;
  const a = document.createElement("a"),
    csv = [
      Object.keys(data[0]),
      ...data.map((row) =>
        Object.values(row).map((x) =>
          typeof x === "number" && !isFinite(x) ? "" : x,
        ),
      ),
    ]
      .map((r) => r.join(","))
      .join("\n");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download =
    [
      "monthly",
      "routes",
      "cohorts",
      cat ? "categories" : "sellers",
      "targeting",
      "audit",
    ][page] + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 500);
}
function render() {
  document.documentElement.lang = zh ? "zh-CN" : "en";
  $("#tip").hidden = true;
  $("nav").innerHTML = titles()
    .map(
      (v, i) =>
        (i == 0
          ? "<small>" + L("Analytics", "分析") + "</small>"
          : i == 4
            ? "<small>" + L("Workspace", "工作区") + "</small>"
            : "") +
        `<button class="${page == i ? "on" : ""}" onclick="go(${i})">${icon(i)}${v}</button>`,
    )
    .join("");
  $("#bottom").innerHTML =
    `<small>${L("Dataset", "数据源")}</small>Olist Brazil<br>2016 – 2018 · BRL`;
  $("header").innerHTML =
    `<div class="crumb flex"><span class=label>${L("Analytics", "数据分析")}</span> / ${titles()[page]}</div><div class=flex><button onclick="zh=!zh;render()">${zh ? "English" : "中文"}</button><button aria-label="Toggle theme" onclick="document.body.classList.toggle('dark')">${icon(11)}</button><button class=primary onclick="download()">${icon(10)}${L("Export CSV", "导出 CSV")}</button></div>`;
  $("article").innerHTML = [
    overview,
    delivery,
    customers,
    sellers,
    lab,
    methodology,
  ][page]();
  if (page === 4) simulate();
  $("footer").innerHTML =
    `<a href="https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce" target="_blank" rel="noopener">Olist</a> · ${L("Independent analysis · Adapted aggregates", "独立分析 · 汇总数据")} · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>`;
}
document.addEventListener("pointermove", (e) => {
  let t = e.target.closest("[data-tip]"),
    q = $("#tip");
  q.hidden = !t;
  if (!t) return;
  q.textContent = t.dataset.tip;
  q.style.left =
    Math.max(4, Math.min(e.clientX + 14, innerWidth - q.offsetWidth - 8)) +
    "px";
  q.style.top =
    Math.max(4, Math.min(e.clientY + 15, innerHeight - q.offsetHeight - 8)) +
    "px";
});
document.addEventListener("keydown", (e) => {
  if (e.key == "Enter" && e.target.matches("g[role=button]"))
    e.target.dispatchEvent(new MouseEvent("click"));
});
document.addEventListener("scroll", () => ($("#tip").hidden = true));
render();
