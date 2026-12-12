// Chart.js helpers shared by Overview and Explore. If the Chart.js CDN is blocked the charts are skipped and the
// rest of the dashboard (tiles, tables, lists) still works.

const charts = {};

// While the page is landing, each block rises in over half a second, at its own turn (entrance.css). A chart that started growing at once
// would be done before its block can be seen, so on the landing it starts when its block has mostly arrived. Only the first draw
// ('default' mode): resizing, hover and the legend stay instant.
const LANDING_CHART_LEAD_MS = 350;

function drawChart(key, canvasId, config) {
  if (charts[key]) {
    charts[key].destroy();
    delete charts[key];
  }
  if (typeof Chart === "undefined") return;
  if (prefersReducedMotion()) {
    config.options = { ...config.options, animation: false };   // Chart.js does not read the OS setting itself
  } else if (document.body.classList.contains("app-entering")) {
    const wait = landingDelayMs($(canvasId)) + LANDING_CHART_LEAD_MS;   // core.js
    config.options = { ...config.options, animation: { delay: (ctx) => (ctx.mode === "default" ? wait : 0) } };
  }
  charts[key] = new Chart($(canvasId), config);
}

function baseOptions() {
  const grid = cssVar("--grid");
  const muted = cssVar("--muted");
  return {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: { grid: { color: grid }, ticks: { color: muted }, stacked: false },
      y: { grid: { color: grid }, ticks: { color: muted }, beginAtZero: true, stacked: false },
    },
    plugins: { legend: { labels: { color: muted } } },
  };
}

// Same options, stacked.
function stackedOptions() {
  const opts = baseOptions();
  opts.scales.x.stacked = true;
  opts.scales.y.stacked = true;
  return opts;
}

// Same options as a horizontal bar chart with no legend (one series).
function horizontalOptions() {
  return { ...baseOptions(), indexAxis: "y", plugins: { legend: { display: false } } };
}
