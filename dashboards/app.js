"use strict";
const $ = (s) => document.querySelector(s);
let zh = location.hash === "#zh",
  page = 0,
  year = "",
  state = "",
  post = false,
  metric = "rates",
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
const paths = {
  10: "M12 3v12m-5-5 5 5 5-5 M3 15v5h18v-5",
  11: "M21 13A9 9 0 1 1 11 3Q9 15 21 13Z",
  12: "M3 12a9 9 0 1 1 3 7M3 5v7h7",
};
const icon = (i) =>
  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="${paths[i]}"/></svg>`;
const titles = () =>
  zh
    ? [
        "总览",
        "履约与评价",
        "客户复购",
        "卖家与品类",
        "客服成本测算",
        "数据与口径",
      ]
    : [
        "Overview",
        "Fulfillment",
        "Customers",
        "Sellers",
        "Outreach",
        "Methods",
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
    `<div class=metric><div class=label>${name}</div>${svg}<div class=value>${val}</div><small>${foot}</small></div>`,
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
function show(html) {
  $("#details").innerHTML = html;
  $("#tip").hidden = true;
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

function month(key, long = false) {
  const [y, m] = key.split("-");
  return zh
    ? y + " 年 " + Number(m) + " 月"
    : new Date(+y, +m - 1, 1).toLocaleString("en-US", {
        year: "numeric",
        month: long ? "long" : "short",
      });
}
function trend(rows) {
  const small = innerWidth < 620,
    w = small ? 360 : 680,
    h = small ? 232 : 256,
    left = small ? 41 : 52,
    right = 16,
    bottom = h - 35,
    top = 26;
  const double = metric === "rates";
  const lines = double
    ? [
        [
          L("Late delivery rate", "晚到率"),
          rows.map((r) => r.late / r.n),
          "var(--red)",
        ],
        [L("1–2 star ratings", "低分率"), rows.map((r) => r.rate), "var(--blue)"],
      ]
    : [
        [
          metric === "gmv"
            ? L("Merchandise value (R$)", "商品交易额 (R$)")
            : metric === "n"
              ? L("Orders", "订单量")
              : L("Late orders", "晚到单量"),
          rows.map((r) => r[metric]),
          "var(--blue)",
        ],
      ];
  const max = Math.max(
    0,
    ...lines.flatMap((l) => l[1]).filter(Number.isFinite),
  );
  const step = double
    ? max <= 0.25
      ? 0.05
      : max <= 0.5
        ? 0.1
        : 0.2
    : Math.pow(10, Math.floor(Math.log10(max / 4 || 1)));
  const scale = double
    ? Math.max(1, Math.ceil(max / step)) * step
    : Math.max(1, Math.ceil(max / (4 * step))) * 4 * step;
  const ticks = double ? Math.round(scale / step) : 4;
  const col = (w - left - right) / rows.length,
    X = (i) => left + col * (i + 0.5),
    Y = (v) => bottom - ((bottom - top) * v) / scale;
  let svg = `<svg class=chart viewBox="0 0 ${w} ${h}" aria-label="${L("Monthly trend", "月度趋势")}">`;
  for (let j = 0; j <= ticks; j++) {
    const v = (j * scale) / ticks;
    svg += `<path d="M${left} ${Y(v)}H${w - right}" stroke="var(--border)"/><text x="${left - 9}" y="${Y(v) + 4}" text-anchor="end">${double ? pct(v, 0) : short(v)}</text>`;
  }
  const values = lines[0][1],
    peak = values.indexOf(Math.max(...values));
  const px = X(peak),
    py = Y(values[peak]);
  svg += `<path d="M${px} ${py} V${bottom}" stroke="${lines[0][2]}" stroke-dasharray="3 4" opacity=".6"/>`;
  for (const [label, series, c] of lines) {
    let d = "",
      gap = true;
    series.forEach((v, i) => {
      if (!Number.isFinite(v)) {
        gap = true;
        return;
      }
      d += (gap ? "M" : "L") + X(i) + " " + Y(v);
      gap = false;
    });
    if (!double)
      svg += `<path d="${d}V${bottom}H${X(0)}Z" fill="${c}" opacity=".07"/>`;
    svg += `<path d="${d}" stroke="${c}" stroke-width="2.8" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
    series.forEach((v, i) => {
      if (Number.isFinite(v))
        svg += `<circle cx="${X(i)}" cy="${Y(v)}" r="${peak === i ? 4.5 : 2.7}" stroke="var(--card)" stroke-width="1.3" fill="${c}"/>`;
    });
  }
  const label = double ? pct(values[peak]) : short(values[peak]);
  const dx = px > w * 0.65 ? -6 : 6;
  svg += `<text x="${px + dx}" y="${Math.max(
    14,
    Math.min(
      py,
      ...lines
        .map((l) => l[1][peak])
        .filter(Number.isFinite)
        .map(Y),
    ) - 14,
  )}" text-anchor="${dx < 0 ? "end" : "start"}" style="fill:${lines[0][2]};stroke:var(--card);stroke-width:5;paint-order:stroke;font-weight:700">${label}</text>`;
  const stride = Math.max(1, Math.ceil(rows.length / (small ? 4 : 7)));
  rows.forEach((r, i) => {
    const tooltip =
      month(r.key) +
      "&#10;" +
      L("Orders", "订单量") +
      "   " +
      num(r.n) +
      "&#10;GMV   " +
      money(r.gmv) +
      "&#10;" +
      L("Late", "晚到") +
      "   " +
      num(r.late) +
      "  (" +
      pct(r.late / r.n) +
      ")&#10;" +
      L("Low ratings", "低分") +
      "   " +
      num(r.bad) +
      " / " +
      num(r.rated) +
      "  (" +
      pct(r.rate) +
      ")";
    const tick = zh
      ? r.key.slice(2).replace("-", "/")
      : month(r.key).replace(" 20", " ’");
    svg += `<g role="button" aria-label="${r.key}" tabindex="0" data-tip="${tooltip}" onclick="drill('ym','${r.key}')"><rect width="${col}" height="${bottom}" x="${X(i) - col / 2}" fill="transparent"/>${i % stride ? "" : `<text x="${X(i)}" y="${h - 9}" text-anchor="middle">${tick}</text>`}</g>`;
  });
  return (
    `<div class=legend>${lines.map(([t, v, c]) => "<span>" + dot(c) + t + "</span>").join("")}<small>${rows[0].key + " – " + rows.at(-1).key}</small></div>` +
    svg +
    "</svg>"
  );
}
function bands(a) {
  const groups = labels().map((label, i) =>
    totals(a.filter((d) => d.band == i)),
  );
  const bars = groups
    .map(
      (s, i) =>
        `<button class=band onclick="drill('band',${i})" ${s.n ? "" : "disabled"} data-tip="${L("Low ratings", "低分")} ${num(s.bad)} / ${num(s.rated)}&#10;${L("Coverage", "评分覆盖率")} ${pct(s.rated / s.n)}"><span class=row><span>${labels()[i]} <small>${num(s.rated)} ${L("rated", "笔评分")}</small></span><strong>${pct(s.rate, 2)}</strong></span><span class=track><span style="width:${100 * (s.rate || 0)}%;background:var(--blue)"></span></span></button>`,
    )
    .join("");
  return panel(
    L("Low ratings by arrival time", "不同送达时间的低分率"),
    sub(
      L(
        "Share of rated orders with one or two stars",
        "低分指 1–2 星，分母为各组有评分的订单",
      ),
    ) + bars,
  );
}
function overview() {
  const a = slice(),
    s = totals(a),
    m = split(a, "ym");
  const active = m.filter((r) => year === "2016" || r.key >= "2017"),
    rows = active.length ? active : m;
  const head = title(
    L("Delivery & reviews", "配送与买家评价"),
    L(
      "Brazil · Delivered orders by purchase date",
      "巴西 · 按下单日期统计已送达订单",
    ),
    filters(),
  );
  if (!a.length)
    return (
      head +
      note(L("No deliveries in this selection.", "所选范围没有已送达的订单。"))
    );
  const late = a.filter((r) => r.band > 0),
    rated = sum(late, "rated"),
    after = sum(late, "after_n"),
    before = rated - after;
  const states = split(a, "dest")
    .sort((x, y) => y.late - x.late)
    .slice(0, 6);
  const worst = rows.reduce((x, y) => (x.late >= y.late ? x : y));
  const largest = rows.reduce((x, y) => (x.n >= y.n ? x : y));
  const separate = largest.key !== worst.key;
  const lead = worst.late
    ? L(
        `${month(worst.key, true)} had the most late deliveries (${num(worst.late)} of ${num(worst.n)}).` +
          (separate
            ? ` Order volume peaked in ${month(largest.key, true)}.`
            : ""),
        (separate ? `订单量最高的是 ${month(largest.key)}。` : "") +
          `${month(worst.key)}的晚到订单最多，${num(worst.n)} 单中有 ${num(worst.late)} 单晚到。`,
      )
    : L(
        "All orders in the chart arrived on time.",
        "图示月份的订单均准时送达。",
      );
  const picker = select(
    "Metric",
    [
      ["rates", L("Rates", "比率")],
      ["n", L("Orders", "订单量")],
      ["gmv", "GMV (R$)"],
      ["late", L("Late orders", "晚到单量")],
    ],
    metric,
    "metric=this.value",
  );
  const monthly = panel(
    L("Monthly performance", "月度表现"),
    trend(rows) + sub(lead),
    picker,
  );
  const reviewText = rated
    ? L(
        `Of ${num(rated)} rated late orders, ${num(before)} received their final rating before delivery. Restricting the sample to reviews submitted after arrival leaves ${num(after)}. `,
        `${num(rated)} 笔有评分的晚到订单中，${num(before)} 笔在签收前就已提交最终评分。只看签收后的评价，样本就只剩 ${num(after)} 笔。`,
      )
    : L("No rated late orders in this selection.", "晚到订单没有有效评分。");
  return (
    head +
    cards([
      [
        6,
        L("Delivered orders", "已送达订单"),
        num(s.n),
        num(s.late) + L(" late", " 单晚到"),
        spark(rows, "n", "var(--sub)"),
      ],
      [
        7,
        L("Merchandise value", "商品交易额"),
        "R$ " + short(s.gmv),
        L("Avg. order ", "客单价 ") + money(s.aov),
        spark(rows, "gmv", "var(--sub)"),
      ],
      [
        8,
        L("On time", "准时率"),
        pct(s.otd, 2),
        num(s.n - s.late) + L(" orders", " 单准时"),
        spark(rows, "otd", "var(--sub)"),
      ],
      [
        9,
        L("1–2 star ratings", "低分率"),
        pct(s.rate, 2),
        num(s.bad) + " / " + num(s.rated) + L(" rated", " 笔评分"),
        spark(rows, "rate", "var(--blue)"),
      ],
    ]) +
    grid(monthly, bands(a)) +
    grid(
      panel(
        L("Late orders by destination", "晚到订单最多的收货州"),
        table(
          [
            L("State", "收货州"),
            L("Orders", "订单"),
            L("Late", "晚到"),
            L("On time", "准时率"),
            L("1–2 star ratings", "低分率"),
          ],
          states.map((r) => [
            `<button class=link onclick="drill('dest','${r.key}')">${r.key}</button>`,
            num(r.n),
            num(r.late),
            pct(r.otd),
            pct(r.rate),
          ]),
        ),
        `<button class=link onclick="go(1)">${L("Compare routes", "查看线路表现")}</button>`,
      ),
      panel(
        L("Reviews before arrival", "签收前的评价"),
        `<div class=story><strong>${pct(before / rated)}</strong><p>${reviewText}</p>${rated ? `<button class=link onclick="post=!post;render()">${post ? L("Include all ratings", "恢复所有评分") : L("Compare post-delivery ratings", "只看签收后评分")}</button>` : ""}</div>`,
      ),
    )
  );
}

const only = () =>
  L("Brazil, 2016–2018 · Full sample", "巴西，2016–2018 年 · 全量样本");
function delivery() {
  const g = D.standardized;
  return (
    title(L("Delivery & experience", "履约与评价"), only()) +
    panel(
      L(
        "Low ratings at the same delivery speed",
        "同样的配送天数，晚到订单多了多少低分？",
      ),
      sub(
        L(
          "Compare orders that took the same number of calendar days. Each group needs ≥20 ratings per day.",
          "对相同配送天数的订单分层加权，每层两组均至少 20 个评分。",
        ),
      ) +
        table(
          [
            L("Review timing", "评价时点"),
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
            L(
              r.lane,
              { Local: "同州", Interstate: "跨州", Mixed: "多州发货" }[r.lane],
            ),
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
                  ? `<span data-tip="${v.active} / ${v.n}" style="display:block;padding:6px;background:rgba(67,119,200,${Math.min(0.5, v.retention * 60)})">${pct(v.retention, 2)}</span>`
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
            L("Frequency", "购买次数"),
            L("Last order", "最近购买"),
            L("Spend", "消费分位"),
            L("Buyers", "买家"),
            L("Orders", "订单"),
            "GMV",
          ],
          D.rfm.map((r) => [
            zh ? (r.segment === "Repeat" ? "复购" : "仅一次") : r.segment,
            zh
              ? r.recency_band === "Recent"
                ? "近期"
                : "较早"
              : r.recency_band,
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
        ["bad", L("Low ratings", "低分订单数")],
        ["rate", L("Low rating %", "低分率")],
        ["delay", L("Late delivery %", "晚到率")],
        ["n", L("Orders", "订单量")],
      ],
      sort,
      "sort=this.value",
    );
  return (
    title(
      cat
        ? L("Product categories", "品类表现")
        : L("Seller performance", "卖家表现"),
      only(),
      tools,
    ) +
    panel(
      cat
        ? L("Category breakdown", "品类明细")
        : L("Seller breakdown", "卖家明细"),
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
            L("Low rating %", "低分率"),
            L("Late", "晚到率"),
            ...(cat
              ? ["GMV"]
              : ["95% CI", L("Median dispatch time", "交运前中位耗时")]),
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
        L("Awaiting delivery and review", "未签收且未评价"),
      ],
      [
        9,
        L("1–2 star reviews", "出现低分的订单"),
        num(m.events),
        pct(m.prevalence),
      ],
      [0, "ROC AUC", m.auc.toFixed(3), "LightGBM"],
      [
        4,
        L("Average precision", "平均精确率"),
        m.ap.toFixed(3),
        L("Baseline", "基线") + " " + m.prevalence.toFixed(3),
      ],
    ]) +
    grid(
      panel(
        L("Scenario assumptions", "模拟参数"),
        sub(
          L(
            "The dataset contains no outreach records. Adjust the assumptions below to estimate costs and benefits.",
            "原数据没有客服触达记录。以下成本和效果均为假设。",
          ),
        ) +
          [
            [
              L(
                "Share contacted, highest risk first",
                "联系比例（按风险从高到低）",
              ),
              5,
              100,
              5,
              20,
            ],
            [L("Relative drop in low ratings", "低分相对降幅"), 0, 40, 1, 10],
            [L("Cost per contact", "每次联系成本"), 0, 4, 0.1, 0.5],
            [
              L("Value per low rating avoided", "每减少一次低分的价值"),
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
      L("Performance on June–August orders", "6–8 月订单上的模型表现"),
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
    sub(L("Estimated net benefit", "假设净收益")) +
    table(
      [L("Measure", "指标"), L("Estimate", "估算")],
      [
        [L("Contacts", "联系数"), num(r.contacts)],
        [L("Orders with low ratings", "实际低分事件"), num(r.hits)],
        [
          L("Precision / lift", "精确率 / 提升倍数"),
          pct(r.precision) + " / " + r.lift.toFixed(2) + "×",
        ],
        [L("Low ratings avoided", "预计减少"), avoid.toFixed(1)],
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
            [L("Orders received", "原始订单"), num(s.orders)],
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
        `<div class=note>${(zh ? ["每单一行。GMV 为商品金额，不含运费，AOV 为每单 GMV。运费不代表物流成本。", "以当地自然日比较签收与预计日期，当天算准时。跨州用卖家登记州和买家州近似。", "评价取每单最后一次有效提交，1–2 星为低分。签收后口径不回填缺失评分。", "趋势默认展示 2017 年起有有效订单的月份。总览包含 2016 年零散样本。指标旁的小图与月度折线图使用同一时段。"] : ["One row per order. GMV excludes freight. AOV is GMV per order. Freight is a charge, not a cost estimate.", "On time means arrival by the end of the estimated date. Seller state approximates origin.", "Use the last valid rating per order. Low = 1–2 stars. Unrated orders stay out of rating denominators.", "The main trend defaults to active months from 2017. Totals include sparse 2016 activity. Sparklines follow the chart period."]).map((v) => "<p>" + v + "</p>").join("")}</div>`,
      ),
      true,
    ) +
    panel(
      L("Model scope", "模型适用范围"),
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
window.addEventListener("hashchange", () => {
  zh = location.hash === "#zh";
  if ($("dialog").open) $("dialog").close();
  render();
});

function render() {
  document.documentElement.lang = zh ? "zh-CN" : "en";
  $("#tip").hidden = true;
  $("nav").innerHTML = titles()
    .map(
      (v, i) =>
        `<button class="${page === i ? "on" : ""}" aria-current="${page === i ? "page" : "false"}" onclick="go(${i})">${v}</button>`,
    )
    .join("");
  $("#actions").innerHTML =
    `<button lang="${zh?'en':'zh-CN'}" onclick="location.hash=zh?'':'zh'">${zh ? "English" : "中文"}</button><button aria-label="Toggle theme" onclick="document.body.classList.toggle('dark')">${icon(11)}</button><button class=primary onclick="download()">${icon(10)}CSV</button>`;
  $("article").innerHTML = [
    overview,
    delivery,
    customers,
    sellers,
    lab,
    methodology,
  ][page]();
  if (page === 4) simulate();
  const current = $("nav .on");
  if (current.offsetLeft + current.offsetWidth > $("nav").clientWidth)
    $("nav").scrollLeft = current.offsetLeft - 20;
  document.querySelectorAll(".table").forEach((t) => {
    if (t.scrollWidth > t.clientWidth) t.tabIndex = 0;
  });

  $("footer").innerHTML =
    `<a href="https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce" target="_blank" rel="noopener">Olist</a> · ${L("Brazil, 2016–2018", "巴西，2016–2018")} · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a> · <a href="https://github.com/Michael-G7/Olist-CX">GitHub</a>`;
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
