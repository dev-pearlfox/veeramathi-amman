// Compare tab, graphical view (owner request, 25 Dec): the same two functions as the table (functions-compare.js), drawn three ways.
//   1. வரவு / செலவு / மீதி as grouped bars, the two functions side by side.
//   2. வரவு by source as two doughnuts (pie charts), one per function, each slice labelled with its %. A source has the SAME colour in both (INCOME_PARTS), so the slices compare by eye.
//   3. செலவு by item as grouped horizontal bars (the biggest items of the two functions).
// The first function is blue and the second amber (not green or red: those already mean good and bad in the table). Material cost and fund
// collections are not drawn: they are kept apart from வரவு and செலவு everywhere. If the Chart.js CDN is blocked the charts are skipped (charts.js).

const FC_TOP_ITEMS = 8;   // செலவு items shown: the biggest ones of either function
const fcColors = () => [cssVar("--series-3"), cssVar("--series-2")];   // first function, second function

// Tooltip text for a bar: the function's name and the amount in rupees (a horizontal chart keeps its numbers on x, a vertical one on y).
const fcBarTip = { callbacks: { label: (c) => `${c.dataset.label}: ${money(c.chart.options.indexAxis === "y" ? c.parsed.x : c.parsed.y)}` } };

// Tooltip text for a slice: the source, its amount and its share of the doughnut.
const fcSliceTip = {
  callbacks: {
    label: (c) => {
      const total = c.dataset.data.reduce((sum, v) => sum + v, 0);
      return `${c.label}: ${money(c.parsed)} (${total ? ((c.parsed / total) * 100).toFixed(0) : 0}%)`;
    },
  },
};

// Two small Chart.js plugins for the doughnuts (no extra library).
// 1. The share of each slice written on it, white. A slice under FC_MIN_LABEL_SHARE is too thin to hold the text: its share is in the tooltip.
const FC_MIN_LABEL_SHARE = 0.05;
const fcSliceLabels = {
  id: "fcSliceLabels",
  afterDatasetsDraw(chart) {
    const [meta] = chart.getSortedVisibleDatasetMetas();
    const values = chart.data.datasets[0].data, total = values.reduce((sum, v) => sum + v, 0);
    const { ctx } = chart;
    ctx.save();
    ctx.font = "700 13px Poppins, sans-serif";
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
    ctx.shadowBlur = 3;
    meta.data.forEach((arc, i) => {
      if (!total || values[i] / total < FC_MIN_LABEL_SHARE) return;
      const { x, y } = arc.tooltipPosition();   // the middle of the slice's ring
      ctx.fillText(`${Math.round((values[i] / total) * 100)}%`, x, y);
    });
    ctx.restore();
  },
};
// 2. The legend always keeps room for two lines (FC_LEGEND_HEIGHT), so two doughnuts with a different number of sources still get the same ring size.
const FC_LEGEND_HEIGHT = 56;   // px: two rows of the 11px legend text
const fcLegendRoom = {
  id: "fcLegendRoom",
  beforeInit(chart) {
    const fit = chart.legend.fit;
    chart.legend.fit = function () { fit.call(this); this.height = Math.max(this.height, FC_LEGEND_HEIGHT); };
  },
};

function fcBarOptions(horizontal) {
  const opts = baseOptions();   // charts.js
  opts.plugins.tooltip = fcBarTip;
  return horizontal ? { ...opts, indexAxis: "y" } : opts;
}

// 1. The three headline numbers.
function fcSummaryChart(names, facts) {
  const [colorA, colorB] = fcColors();
  const dataset = (label, x, color) => ({ label, data: [x.s.income.total, x.s.expense, x.s.balance], backgroundColor: color, borderRadius: 4 });
  drawChart("fc-summary", "fc-chart-summary", {
    type: "bar",
    data: { labels: ["வரவு", "செலவு", "மீதி"], datasets: [dataset(names[0], facts[0], colorA), dataset(names[1], facts[1], colorB)] },
    options: fcBarOptions(false),
  });
}

// 2. One doughnut: the வரவு of one function by source. `which` is "a" or "b" (the ids fc-chart-pie-a / fc-pie-a-title).
function fcIncomeDoughnut(which, name, x) {
  const parts = INCOME_PARTS.map((p) => ({ label: p.label, amount: p.amount(x.s.income), color: cssVar(p.color) })).filter((p) => p.amount > 0);
  $(`fc-pie-${which}-title`).textContent = parts.length ? `${name} · ${money(x.s.income.total)}` : `${name} · no வரவு recorded`;
  drawChart(`fc-pie-${which}`, `fc-chart-pie-${which}`, {
    type: "doughnut",
    data: { labels: parts.map((p) => p.label), datasets: [{ data: parts.map((p) => p.amount), backgroundColor: parts.map((p) => p.color), borderColor: cssVar("--surface"), borderWidth: 2 }] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "55%",
      plugins: { legend: { position: "bottom", labels: { color: cssVar("--muted"), boxWidth: 12, font: { size: 11 } } }, tooltip: fcSliceTip },
    },
    plugins: [fcSliceLabels, fcLegendRoom],
  });
}

// 3. செலவு by item. The wrapper grows with the number of items so the bars never get squashed.
function fcExpenseChart(names, facts) {
  const [colorA, colorB] = fcColors();
  const [a, b] = facts.map((x) => x.items);   // Map: description -> amount
  const labels = [...new Set([...a.keys(), ...b.keys()])]
    .sort((x, y) => Math.max(b.get(y) || 0, a.get(y) || 0) - Math.max(b.get(x) || 0, a.get(x) || 0))
    .slice(0, FC_TOP_ITEMS);
  $("fc-expense-chart-wrap").style.height = `${Math.max(200, labels.length * 52 + 60)}px`;
  $("fc-expense-chart-card").classList.toggle("hidden", !labels.length);
  if (!labels.length) return;
  const dataset = (label, map, color) => ({ label, data: labels.map((l) => map.get(l) || 0), backgroundColor: color, borderRadius: 4 });
  drawChart("fc-expense", "fc-chart-expense", {
    type: "bar",
    data: { labels, datasets: [dataset(names[0], a, colorA), dataset(names[1], b, colorB)] },
    options: fcBarOptions(true),
  });
}

// Draws all of them for two functions. `facts` are the fcFacts() of `fa` and `fb`. A canvas needs to be on screen to size itself, so the caller
// shows the charts card first.
function drawFunctionCompareCharts(fa, fb, facts) {
  const names = [functionLabel(fa), functionLabel(fb)];
  fcSummaryChart(names, facts);
  fcIncomeDoughnut("a", names[0], facts[0]);
  fcIncomeDoughnut("b", names[1], facts[1]);
  fcExpenseChart(names, facts);
}
