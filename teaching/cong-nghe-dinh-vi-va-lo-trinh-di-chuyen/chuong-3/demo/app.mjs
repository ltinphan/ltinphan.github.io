import { algorithms, width, height, start, goal, makeMap, trace } from "./search.mjs";

const byId = (id) => document.getElementById(id);
const scenario = byId("scenario"),
  edit = byId("edit");
const rules = ["Ô vào trước được xét trước", "Chi phí đã đi thấp nhất", "Chi phí đã đi + ước lượng tới đích"];
const cards = algorithms.map((name, i) => {
  const section = document.createElement("article");
  section.className = "board";
  section.innerHTML = `<h2>${name}</h2><p class="sub">${rules[i]}</p>
    <canvas width="920" height="520" role="img" aria-label="Bản đồ ${name}"></canvas>
    <dl class="metrics"><div><dt>Số bước</dt><dd>—</dd></div><div><dt>Chi phí</dt><dd>—</dd></div><div><dt>Ô đã xét</dt><dd>0</dd></div></dl>
    <p class="detail"></p>`;
  byId("boards").append(section);
  const canvas = section.querySelector("canvas");
  canvas.addEventListener("click", (event) => editMap(event, canvas));
  return { name, canvas, ctx: canvas.getContext("2d"), values: section.querySelectorAll("dd"), detail: section.querySelector(".detail") };
});

let map = makeMap(scenario.value),
  runs,
  current = 0,
  last = 0,
  timer = null;
const point = (i) => [i % width, Math.floor(i / width)];
const coordinate = (i) =>
  point(i)
    .map((v) => v + 1)
    .join(", ");
const hints = {
  uniform: "Trên lưới chi phí đều, hãy so số ô A* và Dijkstra cần xét để tìm hai đường có cùng chi phí.",
  weighted: "Đường thẳng qua vùng đỏ ít bước hơn. Hãy dự đoán thuật toán nào chấp nhận đi vòng để giảm chi phí.",
  closed: "Đích nằm sau bức tường. Hãy xem điều gì xảy ra với hàng đợi khi ba thuật toán hết ô để xét.",
};
function rebuild() {
  pause();
  current = 0;
  runs = algorithms.map((a) => trace(map, a));
  last = Math.max(...runs.map((r) => r.length - 1));
  render();
}

function editMap(event, canvas) {
  if (edit.value === "none") return;
  const b = canvas.getBoundingClientRect();
  const x = Math.max(0, Math.min(width - 1, Math.floor(((event.clientX - b.left) / b.width) * width)));
  const y = Math.max(0, Math.min(height - 1, Math.floor(((event.clientY - b.top) / b.height) * height)));
  const i = y * width + x;
  if (i === start || i === goal) return;
  if (edit.value === "wall") map[i] = map[i] ? 0 : 1;
  else if (map[i]) map[i] = map[i] === 5 ? 1 : 5;
  rebuild();
}

function draw(card, frame) {
  const c = card.ctx,
    cell = 40;
  const open = new Set(frame.open),
    closed = new Set(frame.closed);
  map.forEach((v, i) => {
    const [x, y] = point(i);
    c.fillStyle = v === 0 ? "#314e5d" : v === 5 ? "#e5aa9f" : "#f9fbfc";
    if (v && closed.has(i)) c.fillStyle = v === 5 ? "#bb9898" : "#c4d9e2";
    if (open.has(i)) c.fillStyle = v === 5 ? "#dca282" : "#99d9ee";
    if (i === frame.current) c.fillStyle = "#efb548";
    c.fillRect(x * cell, y * cell, cell, cell);
    c.strokeStyle = "#26445325";
    c.lineWidth = 1;
    c.strokeRect(x * cell + 0.5, y * cell + 0.5, cell, cell);
    if (v === 5) {
      c.fillStyle = "#782d30";
      c.font = "600 16px system-ui";
      c.textAlign = "right";
      c.textBaseline = "top";
      c.fillText("5", (x + 1) * cell - 5, y * cell + 3);
    }
  });
  if (frame.path.length) {
    c.beginPath();
    frame.path.forEach((i, j) => {
      const [x, y] = point(i).map((v) => (v + 0.5) * cell);
      if (j) c.lineTo(x, y);
      else c.moveTo(x, y);
    });
    c.strokeStyle = "#20865e";
    c.lineWidth = 9;
    c.lineJoin = c.lineCap = "round";
    c.stroke();
  }
  for (const [i, char] of [
    [start, "S"],
    [goal, "G"],
  ]) {
    const [x, y] = point(i).map((v) => (v + 0.5) * cell);
    c.fillStyle = i === start ? "#084d55" : "#8b253a";
    c.beginPath();
    c.arc(x, y, 15, 0, 2 * Math.PI);
    c.fill();
    c.fillStyle = "#fff";
    c.font = "bold 21px system-ui";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(char, x, y + 0.5);
  }
}
function render() {
  byId("round").textContent = current === last ? `Hoàn tất ở lượt ${last}` : `Lượt ${current} / ${last}`;
  cards.forEach((card, i) => {
    const f = runs[i][Math.min(current, runs[i].length - 1)];
    draw(card, f);
    [f.steps ?? "—", f.cost ?? "—", f.closed.length].forEach((v, j) => (card.values[j].textContent = v));
    let detail;
    if (f.status === "found") detail = "Đã tới đích và dựng lại đường đi.";
    else if (f.status === "unreachable") detail = "Hàng đợi đã hết. Không tìm được đường.";
    else {
      const { node, g, h, f: score } = f.next;
      const rank = card.name === "A*" ? ` · f = ${g} + ${h} = ${score}` : card.name === "Dijkstra" ? ` · g = ${g}` : "";
      detail = `Đang chờ ${f.open.length} ô. Ô kế tiếp (${coordinate(node)})${rank}.`;
    }
    card.detail.textContent = detail;
    card.canvas.setAttribute("aria-label", `${card.name}. ${detail} Số ô đã xét ${f.closed.length}.`);
    card.canvas.classList.toggle("editing", edit.value !== "none");
  });
  byId("prompt").textContent =
    edit.value === "none" ? hints[scenario.value] : "Bấm vào ô trên bất kỳ bản đồ nào. Cả ba thuật toán sẽ chạy lại trên bản đồ đã sửa.";
  byId("step").disabled = byId("finish").disabled = current === last;
  byId("csv").disabled = current !== last;
}
function pause() {
  if (timer !== null) clearInterval(timer);
  timer = null;
  byId("play").textContent = "Chạy tự động";
}
function advance(amount) {
  current = Math.min(current + amount, last);
  if (current === last) pause();
  render();
}
function restore() {
  map = makeMap(scenario.value);
  rebuild();
}
scenario.addEventListener("change", restore);
edit.addEventListener("change", render);
byId("restore").addEventListener("click", restore);
byId("reset").addEventListener("click", () => {
  pause();
  current = 0;
  render();
});
byId("step").addEventListener("click", () => {
  pause();
  advance(1);
});
byId("finish").addEventListener("click", () => advance(last));
byId("play").addEventListener("click", () => {
  if (timer !== null) {
    pause();
    return;
  }
  if (current === last) {
    current = 0;
    render();
  }
  byId("play").textContent = "Tạm dừng";
  timer = setInterval(() => advance(1), 65);
});
byId("csv").addEventListener("click", () => {
  const rows = [
    "scenario,algorithm,status,steps,path_cost,examined_cells",
    ...runs.map((r, i) => {
      const f = r.at(-1);
      return [scenario.value, algorithms[i], f.status, f.steps ?? "", f.cost ?? "", f.closed.length].join(",");
    }),
  ];
  const url = URL.createObjectURL(new Blob([rows.join("\n") + "\n"], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "so-sanh-thuat-toan-chuong-3.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

rebuild();
