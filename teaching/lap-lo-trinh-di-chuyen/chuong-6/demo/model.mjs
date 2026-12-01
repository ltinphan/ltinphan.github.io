export const laneDefault = Object.freeze({ gap: 22, ego: 8, rear: 12, horizon: 2, threshold: 12, age: 0.2, maxAge: 0.5, locked: false });
export const stopDefault = Object.freeze({ distance: 18, buffer: 2, speed: 8, delay: 0.5, brake: 3 });

export function assessLane(input) {
  const projected = input.gap + (input.ego - input.rear) * input.horizon;
  const minimum = Math.min(input.gap, projected);
  let reason = "Đạt phép kiểm hở sau";
  if (input.age > input.maxAge) reason = "Dữ liệu quá cũ";
  else if (input.locked) reason = "Làn đích bị khóa";
  else if (minimum < input.threshold) reason = "Khoảng hở sau chưa đủ";
  return { projected, minimum, reason, allowed: reason === "Đạt phép kiểm hở sau" };
}

export function assessStop(input) {
  const duration = input.delay + input.speed / input.brake;
  const distance = input.speed * input.delay + input.speed ** 2 / (2 * input.brake);
  const reserve = input.distance - input.buffer - distance;
  const remaining = input.distance - distance;
  return { duration, distance, reserve, remaining, allowed: reserve >= -1e-9 };
}

export function stopAt(input, time) {
  const t = Math.min(time, input.delay);
  const afterDelay = Math.min(Math.max(time - input.delay, 0), input.speed / input.brake);
  return {
    x: input.speed * (t + afterDelay) - 0.5 * input.brake * afterDelay ** 2,
    v: input.speed - input.brake * afterDelay,
  };
}
