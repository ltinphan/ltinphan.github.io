export function braking({ v = 10, gap = 16, tau = 0.2, a = 5, margin = 2 } = {}) {
  const reactionDistance = v * tau;
  const stop = reactionDistance + (v * v) / (2 * a);
  const required = stop + margin;
  const tStop = tau + v / a;
  let contact = null;
  if (v > 0 && gap <= stop) {
    contact = gap <= reactionDistance
      ? gap / v
      : tau + (v - Math.sqrt(Math.max(0, v * v - 2 * a * (gap - reactionDistance)))) / a;
  }
  const impact = contact === null ? null : state(contact, { v, tau, a }).speed;
  return { v, gap, tau, a, stop, required, tStop, contact, impact, clearance: gap - stop, meetsMargin: gap >= required };
}

export function state(time, { v, tau, a }) {
  const reactionTime = Math.min(time, tau);
  const brakingTime = Math.min(Math.max(0, time - tau), v / a);
  return {
    x: v * (reactionTime + brakingTime) - 0.5 * a * brakingTime ** 2,
    speed: Math.max(0, v - a * brakingTime),
  };
}

export function crossing(delay) {
  const horizon = 4;
  const start = Math.min(delay, horizon);
  const pieces = [
    [0, start, [12, -3], [-6, 0]],
    [start, horizon, [12, -3 - 1.5 * delay], [-6, 1.5]],
  ];
  let nearest = { distance: Infinity, time: 0 };
  for (const [lo, hi, [rx, ry], [ux, uy]] of pieces) {
    const closestTime = -(rx * ux + ry * uy) / (ux ** 2 + uy ** 2);
    const time = Math.max(lo, Math.min(hi, closestTime));
    const distance = Math.hypot(rx + ux * time, ry + uy * time);
    if (distance < nearest.distance) nearest = { distance, time };
  }
  return { ...nearest, collision: nearest.distance <= 1.5 };
}

const positives = [0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.4];
const negatives = [0.8, 0.65, 0.5, 0.45, 0.35, 0.3, 0.25, 0.2, 0.15, 0.1];
export const eventSamples = [
  { time: 0, score: 0.35 },
  { time: 0.15, score: 0.45 },
  { time: 0.3, score: 0.6 },
  { time: 0.45, score: 0.75 },
  { time: 0.6, score: 0.9 },
];

export function threshold(value) {
  const tp = positives.filter((score) => score >= value).length;
  const fp = negatives.filter((score) => score >= value).length;
  const event = eventSamples.find((sample) => sample.score >= value);
  const brake = event ? braking({ tau: 0.2 + event.time }) : null;
  return {
    tp,
    fp,
    fn: positives.length - tp,
    tn: negatives.length - fp,
    precision: tp + fp === 0 ? null : tp / (tp + fp),
    recall: tp / positives.length,
    event: event?.time ?? null,
    brake,
  };
}
