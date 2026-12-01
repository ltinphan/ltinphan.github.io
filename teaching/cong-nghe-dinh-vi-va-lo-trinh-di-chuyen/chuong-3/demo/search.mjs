export const width = 23;
export const height = 13;
export const start = 6 * width + 1;
export const goal = 6 * width + 21;
export const algorithms = ["BFS", "Dijkstra", "A*"];

export function makeMap(scenario) {
  return Array.from({ length: width * height }, (_, i) => {
    const x = i % width,
      y = Math.floor(i / width);
    if (scenario === "weighted") return x >= 7 && x <= 15 && y >= 5 && y <= 7 ? 5 : 1;
    if (scenario === "closed") return x === 11 ? 0 : 1;
    const wall = (x === 8 && y >= 1 && y <= 8) || (x === 15 && y >= 5 && y <= 11);
    return wall ? 0 : 1;
  });
}

export function trace(map, algorithm) {
  if (!algorithms.includes(algorithm)) throw new Error("Thuật toán không hợp lệ");
  if (map.length !== width * height || map[start] <= 0 || map[goal] <= 0) throw new Error("Bản đồ không hợp lệ");
  const distance = new Array(map.length).fill(Infinity);
  const cost = new Array(map.length).fill(Infinity);
  const parent = new Array(map.length).fill(-1);
  const open = [start],
    closed = new Set();
  const h = (i) => Math.abs((i % width) - (goal % width)) + Math.abs(Math.floor(i / width) - Math.floor(goal / width));
  const score = (i) => distance[i] + (algorithm === "A*" ? h(i) : 0);
  const priority = (a, b) => score(a) - score(b) || (algorithm === "A*" ? h(a) - h(b) : 0);
  const snapshots = [];
  distance[start] = cost[start] = 0;
  function snapshot(current, status, path = []) {
    snapshots.push({
      current,
      status,
      path,
      open: [...open],
      closed: [...closed],
      next: open.length ? { node: open[0], g: distance[open[0]], h: h(open[0]), f: score(open[0]) } : null,
      steps: path.length ? path.length - 1 : null,
      cost: path.length ? cost[goal] : null,
    });
  }
  snapshot(null, "ready");
  while (open.length) {
    const node = open.shift();
    closed.add(node);
    if (node === goal) {
      const path = [];
      for (let p = goal; p !== -1; p = parent[p]) path.push(p);
      snapshot(node, "found", path.reverse());
      return snapshots;
    }
    const x = node % width,
      y = Math.floor(node / width);
    for (const [nx, ny] of [
      [x + 1, y],
      [x, y - 1],
      [x - 1, y],
      [x, y + 1],
    ]) {
      if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
      const v = ny * width + nx;
      if (!map[v] || closed.has(v)) continue;
      const g = distance[node] + (algorithm === "BFS" ? 1 : map[v]);
      if (g >= distance[v]) continue;
      distance[v] = g;
      cost[v] = cost[node] + map[v];
      parent[v] = node;
      if (!open.includes(v)) open.push(v);
    }
    if (algorithm !== "BFS") open.sort(priority);
    snapshot(node, open.length ? "running" : "unreachable");
  }
  return snapshots;
}
