import { assessLane, assessStop, laneDefault, stopDefault, stopAt } from "./model.mjs";

const $ = (id) => document.getElementById(id);
const ctx = $("canvas").getContext("2d");
const palette = { blue: "#0b5c9d", red: "#a52641", green: "#1b715c", gray: "#526b7f", grid: "#b7c9d7", gold: "#966500" };
const laneFields = [
  ["gap", "Khoảng hở sau (m)", 0, 50, 0.1],
  ["ego", "Vận tốc A (m/s)", 0, 20, 0.1],
  ["rear", "Vận tốc B (m/s)", 0, 25, 0.1],
  ["horizon", "Khoảng dự báo (s)", 0.5, 5, 0.1],
  ["threshold", "Hở sau yêu cầu (m)", 0, 35, 0.1],
  ["age", "Tuổi dữ liệu (s)", 0, 2, 0.1],
  ["maxAge", "Tuổi tối đa (s)", 0, 2, 0.1],
];
const stopFields = [
  ["distance", "Mép trước đến vạch (m)", 5, 50, 0.1],
  ["buffer", "Khoảng chừa (m)", 0, 5, 0.1],
  ["speed", "Vận tốc đầu (m/s)", 0, 16, 0.1],
  ["delay", "Trễ phanh (s)", 0, 2, 0.1],
  ["brake", "Mức giảm tốc (m/s²)", 0.5, 8, 0.1],
];
const presets = {
  base: { mode: "lane", label: "Mặc định", input: laneDefault },
  fast: { mode: "lane", label: "Xe B nhanh", input: { ...laneDefault, rear: 15 } },
  stale: { mode: "lane", label: "Dữ liệu cũ", input: { ...laneDefault, age: 0.8 } },
  locked: { mode: "lane", label: "Khóa làn", input: { ...laneDefault, locked: true } },
  stop: { mode: "stop", label: "Trễ 0.5 s", input: stopDefault },
  late: { mode: "stop", label: "Trễ 0.8 s", input: { ...stopDefault, delay: 0.8 } },
};
const params = new URLSearchParams(location.search);
let mode = "lane";
let values = { ...laneDefault };
let duration = 2;
let cursor = 0;
let animation = 0;
let last = 0;
const fmt = (n) => (Math.abs(n) < 0.005 ? 0 : n).toFixed(2);
const line = (a, b, c, d, color, width = 2) => {
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.moveTo(a, b);
  ctx.lineTo(c, d);
  ctx.stroke();
};
function text(value, x, y, color = palette.gray, size = 22, align = "left") {
  ctx.fillStyle = color;
  ctx.font = size + "px system-ui";
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
}
function car(x, y, length, color, name) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x - length / 2, y - 19, length, 38, 8);
  ctx.fill();
  text(name, x, y + 7, "white", 22, "center");
}
function axes(xTag, yTag, min, max, xmax, series) {
  const L = 75,
    R = 930,
    T = 294,
    B = 447;
  const xp = (t) => L + ((R - L) * t) / xmax;
  const yp = (z) => B - ((B - T) * (z - min)) / (max - min);
  line(L, T, L, B, palette.grid);
  line(L, B, R, B, palette.grid);
  text(yTag, L, 276, palette.gray, 22);
  text(xTag, (L + R) / 2, 486, palette.gray, 20, "center");
  text("0", L, 476, palette.gray, 18, "center");
  text(fmt(xmax), R, 476, palette.gray, 18, "center");
  text(fmt(min), L - 8, B + 6, palette.gray, 16, "right");
  text(fmt(max), L - 8, T + 5, palette.gray, 16, "right");
  if (min < 0 && max > 0) line(L, yp(0), R, yp(0), palette.grid);
  for (const [color, points] of series) {
    points.slice(1).forEach(([t, y], i) => line(xp(points[i][0]), yp(points[i][1]), xp(t), yp(y), color, 3));
  }
  line(xp(cursor), T, xp(cursor), B, palette.red, 2);
}
function laneScene(result) {
  const g = values.gap + (values.ego - values.rear) * cursor;
  const lo = Math.min(-24, -Math.max(values.gap, result.projected) - 11);
  const hi = Math.max(15, -result.minimum + 10);
  const pos = (x) => 55 + (870 * (x - lo)) / (hi - lo);
  const length = pos(4.4) - pos(0);
  ctx.fillStyle = values.locked ? "#f9e7eb" : "#e6eff6";
  ctx.fillRect(45, 42, 890, 80);
  ctx.fillStyle = "#e6eff6";
  ctx.fillRect(45, 122, 890, 80);
  ctx.setLineDash([14, 10]);
  line(45, 122, 935, 122, palette.gray);
  ctx.setLineDash([]);
  text(values.locked ? "Làn đích bị khóa" : "Làn đích", 55, 30, palette.gray, 22);
  text("Làn của A", 55, 230, palette.gray, 22);
  const progress = result.allowed ? cursor / duration : 0;
  const y = 162 - 80 * (3 * progress ** 2 - 2 * progress ** 3);
  car(pos(0), y, length, palette.blue, "A");
  car(pos(-g - 4.4), 82, length, palette.red, "B");
  axes(
    "Thời gian (s)",
    "Khoảng hở sau dự báo (m)",
    Math.min(0, result.minimum - 1),
    Math.max(24, values.threshold, values.gap, result.projected) + 2,
    duration,
    [
      [
        palette.gold,
        [
          [0, values.threshold],
          [duration, values.threshold],
        ],
      ],
      [
        palette.blue,
        [
          [0, values.gap],
          [duration, result.projected],
        ],
      ],
    ]
  );
}
function stopScene(result) {
  const range = Math.max(values.distance + 6, result.distance + 6, 24);
  const pos = (x) => 65 + (835 * x) / range;
  const state = stopAt(values, cursor);
  ctx.fillStyle = "#e6eff6";
  ctx.fillRect(45, 72, 890, 111);
  ctx.fillStyle = "#fff0cc";
  ctx.fillRect(pos(values.distance - values.buffer), 72, pos(values.distance) - pos(values.distance - values.buffer), 111);
  line(pos(values.distance), 61, pos(values.distance), 189, palette.red, 5);
  text("Vạch dừng", pos(values.distance), 49, palette.red, 22, "center");
  text("Vị trí mép trước xe", 55, 228, palette.gray, 22);
  const front = pos(state.x),
    length = pos(4.4) - pos(0);
  car(front - length / 2, 128, length, palette.blue, "A");
  line(front, 97, front, 158, palette.blue, 2);
  axes("Thời gian (s)", "Vận tốc (m/s)", 0, Math.max(1, values.speed + 1), duration, [
    [
      palette.blue,
      [
        [0, values.speed],
        [values.delay, values.speed],
        [result.duration, 0],
        [duration, 0],
      ],
    ],
  ]);
}
function metric(label, value) {
  const wrapper = document.createElement("div");
  const name = document.createElement("span");
  const number = document.createElement("strong");
  name.textContent = label;
  number.textContent = value;
  wrapper.append(name, number);
  return wrapper;
}
function refresh() {
  ctx.clearRect(0, 0, 980, 500);
  $("time").textContent = "t = " + fmt(cursor) + " s";
  if (mode === "lane") {
    const result = assessLane(values);
    laneScene(result);
    $("metrics").replaceChildren(
      metric("Hở ban đầu", fmt(values.gap) + " m"),
      metric("Hở nhỏ nhất", fmt(result.minimum) + " m"),
      metric("Hở yêu cầu", fmt(values.threshold) + " m")
    );
    $("status").textContent = result.reason;
    $("status").dataset.fail = String(!result.allowed);
  } else {
    const result = assessStop(values);
    stopScene(result);
    $("metrics").replaceChildren(
      metric("Quãng dừng", fmt(result.distance) + " m"),
      metric("Còn cách vạch", fmt(result.remaining) + " m"),
      metric("Dư so với yêu cầu", fmt(result.reserve) + " m")
    );
    $("status").textContent = result.allowed
      ? "Dừng với đủ khoảng chừa"
      : result.remaining >= 0
        ? "Dừng trước vạch nhưng thiếu khoảng chừa"
        : "Mép trước vượt vạch";
    $("status").dataset.fail = String(!result.allowed);
  }
}
function pause() {
  cancelAnimationFrame(animation);
  animation = 0;
  $("play").textContent = "Chạy";
}
function resetCursor() {
  pause();
  duration = mode === "lane" ? values.horizon : Math.max(1, Math.ceil((assessStop(values).duration + 0.3) * 10) / 10);
  $("cursor").max = String(duration);
  cursor = 0;
  $("cursor").value = "0";
  refresh();
}
function buildControls() {
  const form = $("controls");
  form.replaceChildren();
  for (const [key, name, min, max, step] of mode === "lane" ? laneFields : stopFields) {
    const label = document.createElement("label");
    label.textContent = name;
    const input = document.createElement("input");
    Object.assign(input, { type: "number", min, max, step, value: values[key], required: true });
    input.id = "field-" + key;
    input.addEventListener("input", () => {
      if (!input.validity.valid || !Number.isFinite(input.valueAsNumber)) return;
      values[key] = input.valueAsNumber;
      resetCursor();
    });
    label.append(input);
    form.append(label);
  }
  if (mode === "lane") {
    const label = document.createElement("label");
    label.textContent = "Khóa làn đích";
    const input = document.createElement("input");
    Object.assign(input, { type: "checkbox", id: "field-locked", checked: values.locked });
    input.addEventListener("change", () => {
      values.locked = input.checked;
      resetCursor();
    });
    label.append(input);
    form.append(label);
  }
}
function select(which) {
  const preset = presets[which];
  mode = preset.mode;
  values = { ...preset.input };
  $("lane-tab").setAttribute("aria-pressed", String(mode === "lane"));
  $("stop-tab").setAttribute("aria-pressed", String(mode === "stop"));
  $("scene-title").textContent = mode === "lane" ? "Kiểm khoảng hở sau khi chuyển làn" : "Kiểm khoảng dừng trước vạch";
  $("scope").textContent =
    mode === "lane"
      ? "A và B giữ vận tốc dọc không đổi, dài 4.4 m. Hình sang làn minh họa kết quả của phép kiểm hở sau. Bài này chưa kiểm xe phía trước, góc lái hay vùng quét của thân xe."
      : "Mép trước được dùng để đo. Xe giữ nguyên vận tốc trong lúc trễ, rồi giảm tốc đều trên đường thẳng. Giá trị âm ở ô còn cách vạch nghĩa là mép trước đã vượt vạch.";
  $("presets").replaceChildren();
  for (const [key, p] of Object.entries(presets)) {
    if (p.mode !== mode) continue;
    const button = document.createElement("button");
    button.textContent = p.label;
    button.dataset.preset = key;
    button.addEventListener("click", () => select(key));
    $("presets").append(button);
  }
  buildControls();
  resetCursor();
}
function tick(now) {
  cursor = Math.min(duration, cursor + (now - last) / 1000);
  last = now;
  $("cursor").value = String(cursor);
  refresh();
  if (cursor < duration) animation = requestAnimationFrame(tick);
  else pause();
}
$("play").addEventListener("click", () => {
  if (animation) {
    pause();
    return;
  }
  if (cursor >= duration) cursor = 0;
  last = performance.now();
  $("play").textContent = "Tạm dừng";
  animation = requestAnimationFrame(tick);
});
$("cursor").addEventListener("input", () => {
  pause();
  cursor = $("cursor").valueAsNumber;
  refresh();
});
$("controls").addEventListener("submit", (event) => event.preventDefault());
$("lane-tab").addEventListener("click", () => select("base"));
$("stop-tab").addEventListener("click", () => select("stop"));
const initial = Object.hasOwn(presets, params.get("case")) ? params.get("case") : "base";
select(initial);
if (params.get("capture") === "1") {
  document.body.classList.add("capture");
  cursor = Math.min(duration, Math.max(0, Number(params.get("t")) || 0));
  refresh();
}
