export function weather({ D = 25, margin = 5, tau = 0.5, a = 3, include = true, cap = 15 } = {}) {
  const believed = include ? { D, a } : { D: 60, a: 6 };
  const limit = -believed.a * tau + Math.sqrt(believed.a ** 2 * tau * tau + 2 * believed.a * Math.max(0, believed.D - margin));
  const speed = Math.min(cap, limit);
  const stopping = speed * tau + (speed * speed) / (2 * a);
  return {
    speed,
    stopping,
    required: stopping + margin,
    available: D,
    marginRemaining: D - stopping,
    meets: stopping + margin <= D + 1e-8,
    believed,
  };
}
export function routing({ stale = true, age = 60, ttl = 30, checkTTL = false, actualWait = 100 } = {}) {
  let wA = stale ? 20 : actualWait,
    wB = 10,
    mode = checkTTL ? "Dùng bản tin còn hạn" : "Dùng bản tin, chưa kiểm tra thời hạn";
  if (checkTTL && age > ttl) {
    wA = 120;
    wB = 30;
    mode = "Dùng cận trên thời gian chờ";
  }
  const predicted = { A: 100 + wA, B: 150 + wB };
  const chosen = predicted.A <= predicted.B ? "A" : "B";
  const actual = { A: 100 + actualWait, B: 160 };
  return { predicted, actual, chosen, realized: actual[chosen], regret: actual[chosen] - Math.min(actual.A, actual.B), mode, age, ttl };
}
export function fusion({ bias = 0, gnss = 1.2, sigmaG = 2, sigmaM = 0.5 } = {}) {
  if (sigmaG <= 0 || sigmaM <= 0) throw Error("sigma must be positive");
  const wg = 1 / (sigmaG * sigmaG),
    wm = 1 / (sigmaM * sigmaM);
  return {
    estimate: (gnss * wg + bias * wm) / (wg + wm),
    sigma: Math.sqrt(1 / (wg + wm)),
    residual: Math.abs(gnss - bias) / Math.sqrt(sigmaG * sigmaG + sigmaM * sigmaM),
    mapWeight: wm / (wg + wm),
    gnss,
    bias,
  };
}
export function mixture(p = 0.1) {
  return { p, baseline: (1 - p) * 0.5 + p * 3, newModel: (1 - p) * 0.4 + p * 3.2, worstBaseline: 3, worstNew: 3.2 };
}
