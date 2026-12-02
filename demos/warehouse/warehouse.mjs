import { createScene } from "./scene.mjs?v=2";
import { DURATION, phaseAt, scenarios } from "./scenarios.mjs?v=2";

const byId = id => document.getElementById(id);
const viewport = byId("viewport");
const hotspots = byId("hotspots");
const cases = byId("cases");
const timeline = byId("timeline");
const play = byId("play");
const restart = byId("restart");
const speed = byId("speed");
const elapsed = byId("elapsed");
const stepList = byId("steps");
const viewToggle = byId("view-toggle");
const viewMessage = byId("view-message");
const runStatus = byId("run-status");

const caseButtons = [];
const mapButtons = [];
let scene;
let selected = 0;
let time = 0;
let phase = -1;
let stepEls = [];
let playing = false;
let completed = false;
let frameTime;

function button(className) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = className;
  return el;
}

function child(node, tag, text, className) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  node.append(el);
  return el;
}

scenarios.forEach((scenario, index) => {
  const chip = button("case-button");
  const label = child(chip, "span", "");
  child(label, "strong", scenario.label);
  child(label, "small", scenario.caption);
  child(chip, "span", "›", "arrow").setAttribute("aria-hidden", "true");
  chip.addEventListener("click", () => select(index));
  caseButtons.push(chip);
  cases.append(chip);

  const point = button("hotspot");
  point.setAttribute("aria-label", scenario.label);
  child(point, "b", String(index + 1).padStart(2, "0")).setAttribute("aria-hidden", "true");
  child(point, "span", scenario.label, "hotspot-full");
  child(point, "span", scenario.shortLabel, "hotspot-compact");
  point.addEventListener("click", () => select(index, true));
  mapButtons.push(point);
  hotspots.append(point);
});

function placeHotspot(index, x, y, width, height) {
  const point = mapButtons[index];
  const half = point.offsetWidth / 2;
  const visible = x >= half + 6 && x <= width - half - 6 && y >= 60 && y <= height - 33;
  point.style.visibility = visible ? "visible" : "hidden";
  point.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
}

function setPlaying(bool) {
  playing = bool;
  const label = playing ? "Tạm dừng" : completed ? "Chạy lại" : time > 0 ? "Tiếp tục" : "Chạy mô phỏng";
  play.replaceChildren();
  child(play, "span", playing ? "Ⅱ" : "▶").setAttribute("aria-hidden", "true");
  play.append(document.createTextNode(" " + label));
}

function updateProgress(newTime, force = false) {
  time = Math.min(DURATION, Math.max(0, newTime));
  timeline.value = String(time);
  timeline.setAttribute("aria-valuetext", `${time.toFixed(1)} trên ${DURATION} giây`);
  elapsed.textContent = `00:${String(Math.floor(time)).padStart(2, "0")} / 00:${DURATION}`;
  const nextPhase = phaseAt(time);
  const done = time >= DURATION;
  if (nextPhase !== phase || completed !== done || force) {
    phase = nextPhase;
    completed = done;
    stepEls.forEach((el, i) => {
      el.classList.toggle("done", i < phase || done);
      if (i === phase && !done) el.setAttribute("aria-current", "step");
      else el.removeAttribute("aria-current");
    });
    runStatus.textContent = done ? "Hoàn tất lượt chuyển" : scenarios[selected].steps[phase][0];
  }
  scene?.update(time);
}

function select(index, focus = false) {
  if (selected !== index || !stepEls.length) {
    selected = index;
    const scenario = scenarios[index];
    byId("case-kind").textContent = scenario.kind;
    byId("case-title").textContent = scenario.title;
    byId("case-description").textContent = scenario.description;
    stepList.replaceChildren();
    stepEls = scenario.steps.map(([title, detail], i) => {
      const item = child(stepList, "li", "", "step");
      child(item, "span", String(i + 1)).setAttribute("aria-hidden", "true");
      const content = child(item, "div", "");
      child(content, "strong", title);
      child(content, "small", detail);
      return item;
    });
    caseButtons.forEach((el, i) => el.setAttribute("aria-pressed", String(i === index)));
    mapButtons.forEach((el, i) => el.setAttribute("aria-pressed", String(i === index)));
    scene?.select(index, focus);
    updateProgress(0, true);
    setPlaying(false);
  } else if (focus) {
    scene?.select(index, true);
  }
}

function renderFrame(now) {
  if (playing && frameTime !== undefined) {
    const delta = Math.min((now - frameTime) / 1000, 0.25);
    updateProgress(time + delta * Number(speed.value));
    if (completed) setPlaying(false);
  }
  frameTime = now;
  scene.render();
  requestAnimationFrame(renderFrame);
}

select(0);

try {
  scene = createScene(viewport, scenarios, placeHotspot);
  scene.update(0);
  scene.render();
  viewMessage.hidden = true;
  play.disabled = restart.disabled = timeline.disabled = false;

  play.addEventListener("click", () => {
    if (completed) updateProgress(0);
    setPlaying(!playing);
  });
  restart.addEventListener("click", () => {
    updateProgress(0);
    setPlaying(false);
  });
  timeline.addEventListener("input", () => {
    updateProgress(Number(timeline.value));
    if (!playing || completed) setPlaying(false);
  });
  viewToggle.addEventListener("click", () => {
    const top = scene.changeView();
    byId("view-label").textContent = top ? "Mặt bằng kho" : "Phối cảnh 3D";
    viewToggle.textContent = top ? "Phối cảnh" : "Mặt bằng";
    viewToggle.setAttribute("aria-pressed", String(top));
    scene.resize();
  });
  byId("view-reset").addEventListener("click", scene.reset);
  byId("zoom-in").addEventListener("click", () => scene.zoom(1.21));
  byId("zoom-out").addEventListener("click", () => scene.zoom(1 / 1.21));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playing) setPlaying(false);
    frameTime = undefined;
  });
  requestAnimationFrame(renderFrame);
} catch (error) {
  hotspots.hidden = true;
  Array.from(document.querySelectorAll(".camera-tools button")).forEach(el => { el.disabled = true; });
  speed.disabled = true;
  viewMessage.textContent = "Trình duyệt chưa mở được cảnh 3D. Chọn một luồng hàng để xem các bước.";
  console.warn("Cảnh kho 3D không khởi chạy:", error);
}
