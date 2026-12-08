import { braking, crossing, eventSamples, state, threshold } from "./engine.mjs?v=1";

const byId = (id) => document.getElementById(id);
const tabs = [...document.querySelectorAll('[role="tab"]')];
const fmt = new Intl.NumberFormat("en", { maximumFractionDigits: 3, useGrouping: false });
const number = (value) => (value === null ? "Không xác định" : fmt.format(value));
const unit = (value, label) => number(value) + " " + label;

let animation;
function stopAnimation() {
  if (animation !== undefined) cancelAnimationFrame(animation);
  animation = undefined;
}

function showTab(tab) {
  stopAnimation();
  for (const candidate of tabs) {
    const active = candidate === tab;
    candidate.setAttribute("aria-selected", String(active));
    candidate.tabIndex = active ? 0 : -1;
    byId(candidate.getAttribute("aria-controls")).hidden = !active;
  }
  for (const video of document.querySelectorAll("#videos video")) {
    if (tab.id !== "tab-videos") video.pause();
  }
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener("click", () => showTab(tab));
  tab.addEventListener("keydown", (event) => {
    const destinations = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    const destination = destinations[event.key];
    if (destination === undefined) return;
    event.preventDefault();
    showTab(tabs[destination]);
    tabs[destination].focus();
  });
}

function result(id, metrics, message = "", caution = false) {
  const container = byId(id);
  const list = document.createElement("dl");
  list.className = "metrics";
  for (const [label, value] of metrics) {
    const row = document.createElement("div");
    row.className = "metric";
    const term = document.createElement("dt");
    term.textContent = label;
    const definition = document.createElement("dd");
    definition.textContent = value;
    row.append(term, definition);
    list.append(row);
  }
  container.replaceChildren(list);
  if (message) {
    const p = document.createElement("p");
    p.className = caution ? "result warn" : "result";
    p.textContent = message;
    container.append(p);
  }
}

function drawBrake(time, plan) {
  const { x, speed } = state(time, plan);
  const scale = 765 / Math.max(plan.gap + 3, plan.stop + 3, 10);
  const bumper = 82 + Math.min(x, plan.gap) * scale;
  const obstacle = 82 + plan.gap * scale;
  byId("brake-obstacle").innerHTML = `<rect x="${obstacle}" y="69" width="12" height="56" fill="#711e2d"/>
    <text x="${obstacle}" y="52" text-anchor="middle">Vật cản</text>`;
  byId("brake-car").innerHTML = `<rect x="${bumper - 52}" y="99" width="52" height="26" rx="3" fill="#215b87"/>
    <text x="${bumper - 20}" y="151" text-anchor="middle">${unit(speed, "m/s")}</text>`;
  const contact = plan.contact !== null && time >= plan.contact;
  const status = contact ? " · Chạm vật cản" : speed === 0 ? " · Xe đã dừng" : "";
  byId("brake-clock").textContent = "t = " + unit(time, "s") + status;
}

const brakeForm = byId("brake-form");
function updateBrake() {
  stopAnimation();
  const fields = ["speed", "gap", "latency", "deceleration", "margin"].map(byId);
  if (fields.some((input) => !input.validity.valid || !Number.isFinite(input.valueAsNumber))) {
    byId("brake-result").textContent = "Nhập đủ năm tham số trong khoảng cho phép.";
    byId("brake-clock").textContent = "";
    byId("brake-car").replaceChildren();
    byId("brake-obstacle").replaceChildren();
    return null;
  }
  const [v, gap, tau, a, margin] = fields.map((input) => input.valueAsNumber);
  const plan = braking({ v, gap, tau, a, margin });
  const contact = plan.contact !== null;
  let message = "Xe dừng trước vật cản và đạt dự phòng.";
  if (contact) message = "Mô phỏng dừng tại lần chạm đầu tiên.";
  else if (!plan.meetsMargin) message = "Xe dừng trước vật cản nhưng chưa đủ dự phòng.";
  result(
    "brake-result",
    [
      ["Quãng dừng tự do", unit(plan.stop, "m")],
      ["Cần có cả dự phòng", unit(plan.required, "m")],
      ["Khoảng hở sau khi phanh", unit(plan.clearance, "m")],
      ["Thời điểm chạm", contact ? unit(plan.contact, "s") : "Không chạm"],
      ["Vận tốc khi chạm", contact ? unit(plan.impact, "m/s") : "Không chạm"],
    ],
    message,
    contact || !plan.meetsMargin
  );
  drawBrake(0, plan);
  return plan;
}

brakeForm.addEventListener("input", updateBrake);
brakeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const plan = updateBrake();
  if (!plan) return;
  const end = plan.contact ?? plan.tStop;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    drawBrake(end, plan);
    return;
  }
  const started = performance.now();
  function frame(now) {
    const time = Math.min(end, (now - started) / 900);
    drawBrake(time, plan);
    animation = time < end ? requestAnimationFrame(frame) : undefined;
  }
  animation = requestAnimationFrame(frame);
});

function updateCross() {
  const delay = Number(byId("cross-delay").value);
  const time = Number(byId("cross-time").value);
  const nearest = crossing(delay);
  const scale = 30;
  const intersectionX = 72 + 12 * scale;
  const egoX = 72 + 6 * time * scale;
  const personY = 144 - (-3 + 1.5 * Math.max(0, time - delay)) * scale;
  result("cross-result", [
    ["Khoảng cách nhỏ nhất", unit(nearest.distance, "m")],
    ["Thời điểm gần nhất", unit(nearest.time, "s")],
    ["Giao vùng trong 4 s", nearest.collision ? "Có" : "Không"],
    ["Đang hiển thị", unit(time, "s")],
  ]);
  byId("cross-diagram").innerHTML = `<line x1="72" y1="144" x2="816" y2="144" class="guide"/>
    <line x1="${intersectionX}" y1="28" x2="${intersectionX}" y2="264" class="guide"/>
    <circle cx="${egoX}" cy="144" r="${scale}" stroke="#215b87" fill="#215b87" fill-opacity="0.16" stroke-width="3"/>
    <circle cx="${intersectionX}" cy="${personY}" r="${scale / 2}" stroke="#711e2d" fill="#711e2d" fill-opacity="0.16" stroke-width="3"/>
    <text x="25" y="27">Xanh: ô tô</text><text x="25" y="281">Đỏ: người đi bộ</text>`;
}

byId("cross-delay").addEventListener("change", updateCross);
byId("cross-time").addEventListener("input", updateCross);

function updateScore() {
  const value = Number(byId("score-threshold").value);
  const score = threshold(value);
  const brake = score.brake;
  let message = "Điểm số không đạt ngưỡng trong chuỗi này. Xe chưa phát lệnh phanh.";
  if (brake) {
    if (brake.contact !== null) message = "Xe chạm vật cản.";
    else if (brake.meetsMargin) message = "Xe dừng trước vật cản và đạt dự phòng 2 m.";
    else message = "Xe dừng trước vật cản nhưng chưa đủ dự phòng 2 m.";
  }
  result(
    "score-result",
    [
      ["TP / FP / FN / TN", [score.tp, score.fp, score.fn, score.tn].join(" / ")],
      ["Precision", number(score.precision)],
      ["Recall", number(score.recall)],
      ["Đạt ngưỡng", score.event === null ? "Chưa đạt" : unit(score.event, "s")],
      ["Bắt đầu phanh", brake ? unit(brake.tau, "s") : "Chưa phanh"],
      ["Quãng dừng tự do", brake ? unit(brake.stop, "m") : "Chưa phanh"],
    ],
    message,
    !brake?.meetsMargin
  );
}

const rows = document.querySelectorAll("#score table tr");
for (const sample of eventSamples) {
  const time = document.createElement("th");
  time.scope = "col";
  time.textContent = number(sample.time);
  rows[0].append(time);
  const value = document.createElement("td");
  value.textContent = sample.score.toFixed(2);
  rows[1].append(value);
}
byId("score-threshold").addEventListener("change", updateScore);

updateBrake();
updateCross();
updateScore();
