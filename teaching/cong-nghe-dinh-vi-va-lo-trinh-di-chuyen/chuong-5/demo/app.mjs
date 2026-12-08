import { weather, routing, fusion, mixture } from "./engine.mjs";

const colors = { ink: "#25221f", grey: "#625a52", grid: "#ded7ce", red: "#711e2d", blue: "#215b87", gold: "#81620f" };

function format(value, digits = 3) {
  return value.toLocaleString("en-US", { maximumFractionDigits: digits, useGrouping: false });
}

function unit(value, suffix, digits) {
  return format(value, digits) + " " + suffix;
}

function line(context, color, width, x1, y1, x2, y2) {
  context.strokeStyle = color;
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.stroke();
}

function dot(context, color, x, y) {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, 5, 0, 2 * Math.PI);
  context.fill();
}

function weatherChart(context, width, height, result) {
  const end = Math.ceil(Math.max(60, result.required) / 20) * 20;
  const x = (distance) => 22 + (distance / end) * (width - 44);
  const barY = height * 0.5;
  const reactionDistance = result.speed * 0.5;
  const visibility = x(result.available);

  context.textAlign = "center";
  for (let distance = 0; distance <= end; distance += 20) {
    line(context, colors.grid, 1, x(distance), 38, x(distance), height - 42);
    context.fillStyle = colors.grey;
    context.fillText(distance === end ? unit(distance, "m") : format(distance), x(distance), height - 22);
  }
  line(context, colors.gold, 14, x(0), barY, x(reactionDistance), barY);
  line(context, colors.blue, 14, x(reactionDistance), barY, x(result.stopping), barY);
  context.setLineDash([4, 4]);
  line(context, colors.grey, 2, x(result.stopping), barY, x(result.required), barY);
  context.setLineDash([]);
  line(context, colors.red, 2, visibility, 41, visibility, height - 48);
  context.fillStyle = colors.red;
  context.fillText("Tầm nhìn " + unit(result.available, "m"), Math.max(62, Math.min(width - 62, visibility)), 28);
}

function routingChart(context, width, height, result) {
  const left = 70;
  const x = (time) => left + (time / 240) * (width - left - 44);

  context.textAlign = "center";
  for (const seconds of [0, 60, 120, 180, 240]) {
    line(context, colors.grid, 1, x(seconds), 20, x(seconds), height - 36);
    context.fillStyle = colors.grey;
    context.fillText(seconds === 240 ? "240 s" : seconds, x(seconds), height - 16);
  }

  for (const [index, route] of ["A", "B"].entries()) {
    const top = 39 + index * 66;
    const predicted = result.predicted[route];
    const actual = result.actual[route];
    context.textAlign = "left";
    context.fillStyle = colors.ink;
    context.fillText("Tuyến " + route, 12, top + 2);
    line(context, colors.blue, 9, left, top - 11, x(predicted), top - 11);
    line(context, colors.red, 9, left, top + 11, x(actual), top + 11);
    context.fillStyle = colors.blue;
    context.fillText(format(predicted), x(predicted) + 7, top - 7);
    context.fillStyle = colors.red;
    context.fillText(format(actual), x(actual) + 7, top + 15);
  }
}

function fusionChart(context, width, height, result) {
  const x = (position) => 106 + ((position + 3.5) / 7) * (width - 127);
  const rows = [
    ["Tham chiếu", 0, colors.grey],
    ["GNSS", result.gnss, colors.gold],
    ["Bản đồ", result.bias, colors.red],
    ["Hợp nhất", result.estimate, colors.blue],
  ];
  context.textAlign = "center";
  for (const tick of [-3, 0, 3]) {
    line(context, colors.grid, 1, x(tick), 18, x(tick), height - 34);
    context.fillStyle = colors.grey;
    context.fillText(tick === 3 ? "3 m" : tick, x(tick), height - 14);
  }
  context.textAlign = "left";
  for (const [index, [label, value, color]] of rows.entries()) {
    const y = 27 + index * 37;
    line(context, colors.grid, 1, x(-3.5), y, x(3.5), y);
    dot(context, color, x(value), y);
    context.fillStyle = color;
    context.fillText(label, 12, y + 5);
  }
}

function mixtureChart(context, width, height, result) {
  const x = (fraction) => 40 + fraction * (width - 69);
  const y = (mae) => height - 42 - (mae / 3.4) * (height - 74);
  const traces = [
    { model: "baseline", color: colors.blue, dash: [] },
    { model: "newModel", color: colors.red, dash: [6, 4] },
  ];

  context.fillStyle = colors.ink;
  context.fillText("MAE (m)", 12, 19);
  for (const error of [0, 1, 2, 3]) {
    line(context, colors.grid, 1, x(0), y(error), x(1), y(error));
    context.fillStyle = colors.grey;
    context.fillText(error, 22, y(error) + 5);
  }

  const left = mixture(0);
  const right = mixture(1);
  for (const { model, color, dash } of traces) {
    context.setLineDash(dash);
    line(context, color, 2, x(0), y(left[model]), x(1), y(right[model]));
    dot(context, color, x(result.p), y(result[model]));
  }
  context.setLineDash([]);
  context.fillStyle = colors.grey;
  context.textAlign = "center";
  for (const fraction of [0, 0.5, 1]) {
    context.fillText(format(fraction * 100) + "%", x(fraction), height - 22);
  }
  context.fillText("Mẫu mưa", width / 2, height - 5);
}

function mountExperiment(id, calculate, draw) {
  const panel = document.getElementById(id);
  const canvas = panel.querySelector("canvas");
  const resultFields = [...panel.querySelectorAll("[data-result]")];
  let data;

  function paint() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;

    const scale = Math.min(window.devicePixelRatio, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext("2d");
    context.scale(canvas.width / width, canvas.height / height);
    context.font = "14px system-ui";
    draw(context, width, height, data);
  }

  function update() {
    const { result, fields } = calculate();
    data = result;
    for (const element of resultFields) element.textContent = fields[element.dataset.result];
    paint();
  }

  panel.addEventListener("input", update);
  update();
  new ResizeObserver(paint).observe(canvas);
}

function sliderValue(id, unitLabel = "") {
  const slider = document.getElementById(id);
  const value = slider.valueAsNumber;
  document.getElementById(id + "-value").value = format(value) + unitLabel;
  return value;
}

mountExperiment(
  "weather",
  () => {
    const D = sliderValue("distance");
    const a = sliderValue("deceleration");
    const result = weather({ D, a, include: document.getElementById("use-environment").checked });
    const fields = {
      speed: unit(result.speed, "m/s"),
      stop: unit(result.stopping, "m"),
      required: unit(result.required, "m"),
      remaining: unit(result.marginRemaining, "m"),
      status: result.meets ? "Đủ" : "Thiếu",
    };
    return { result, fields };
  },
  weatherChart
);

mountExperiment(
  "routing",
  () => {
    const age = sliderValue("age");
    const stale = document.getElementById("traffic").value === "stale";
    const checkTTL = document.getElementById("check-ttl").checked;
    const result = routing({ age, stale, checkTTL });
    const fields = {
      mode: result.mode,
      route: result.chosen,
      "prediction-a": unit(result.predicted.A, "s"),
      "prediction-b": unit(result.predicted.B, "s"),
      realized: unit(result.realized, "s"),
      regret: unit(result.regret, "s"),
    };
    return { result, fields };
  },
  routingChart
);

mountExperiment(
  "fusion",
  () => {
    const bias = sliderValue("bias");
    const result = fusion({ bias });
    const fields = {
      estimate: unit(result.estimate, "m", 6),
      error: unit(Math.abs(result.estimate), "m", 6),
      weight: format(result.mapWeight * 100) + "%",
      sigma: unit(result.sigma, "m", 6),
      residual: format(result.residual, 6),
      gate: result.residual <= 3 ? "Nhận" : "Loại",
    };
    return { result, fields };
  },
  fusionChart
);

mountExperiment(
  "mixture",
  () => {
    const result = mixture(sliderValue("rain", "%") / 100);
    const fields = {
      baseline: unit(result.baseline, "m"),
      "new-model": unit(result.newModel, "m"),
      "worst-baseline": unit(result.worstBaseline, "m"),
      "worst-new": unit(result.worstNew, "m"),
    };
    return { result, fields };
  },
  mixtureChart
);

const tabs = [...document.querySelectorAll('[role="tab"]')];
const videos = [...document.querySelectorAll("video")];

function selectTab(selected) {
  for (const tab of tabs) {
    const active = tab === selected;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
  }
  if (selected.id !== "tab-videos") videos.forEach((video) => video.pause());
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener("click", () => selectTab(tab));
  tab.addEventListener("keydown", (event) => {
    const neighbors = {
      ArrowLeft: tabs[(index + tabs.length - 1) % tabs.length],
      ArrowRight: tabs[(index + 1) % tabs.length],
      Home: tabs[0],
      End: tabs.at(-1),
    };
    if (!Object.hasOwn(neighbors, event.key)) return;
    event.preventDefault();
    const next = neighbors[event.key];
    selectTab(next);
    next.focus();
  });
}

for (const video of videos) {
  video.addEventListener("play", () => {
    for (const other of videos) {
      if (other !== video) other.pause();
    }
  });
}
