import { clamp, dt } from "./flight";

export function filtered(
  current: number,
  raw: number,
  smoothing: number,
  stable: boolean,
) {
  const target = stable ? Math.sign(raw) * Math.abs(raw) ** 1.36 : raw;
  return (
    current +
    (target - current) * (1 - Math.exp(-dt / (0.002 + 0.07 * smoothing)))
  );
}
export function tiltInput(
  angle: number,
  zero: number,
  zone: number,
  sensitivity: number,
) {
  const diff = ((angle - zero + 540) % 360) - 180;
  return (
    Math.sign(diff) * clamp(((Math.abs(diff) - zone) * sensitivity) / 20, 0, 1)
  );
}

export function savedProgress(data: string | null) {
  try {
    const p = JSON.parse(data || "{}");
    if (!p || typeof p !== "object" || Array.isArray(p)) return {};
    for (const key of ["lessons", "designs", "owned", "stars"]) {
      if (!Array.isArray(p[key]) || !p[key].every(Number.isInteger))
        delete p[key];
    }
    if (p.stars)
      p.stars = Array.from({ length: 10 }, (_, i) =>
        clamp(p.stars[i] || 0, 0, 3),
      );
    if (!Number.isInteger(p.design) || p.design < 0 || p.design > 5)
      p.design = 0;
    if (p.designs) p.designs = [...new Set([0, 3, ...p.designs])];
    if (
      p.career &&
      !["wins", "losses", "cuts", "streak"].every((k) =>
        Number.isInteger(p.career[k]),
      )
    )
      delete p.career;
    if (!p.career) delete p.career;
    if (![1, 5, 8].includes(p.sky)) delete p.sky;
    for (const [key, max] of Object.entries({
      rival: 7,
      weather: 3,
      volume: 1,
      voice: 1,
      sens: 2,
      zone: 12,
      smoothing: 1,
      grade: 2,
      shape: 1,
    })) {
      if (!Number.isFinite(p[key]) || p[key] < 0 || p[key] > max) delete p[key];
    }
    if (!Number.isSafeInteger(p.coins) || p.coins < 0) delete p.coins;
    return p;
  } catch {
    return {};
  }
}
