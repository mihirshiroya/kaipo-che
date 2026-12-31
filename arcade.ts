import { Vector3 } from "three";
import { wind } from "./flight";

export type Mode =
  | "campaign"
  | "practice"
  | "rings"
  | "duel"
  | "lesson"
  | "daily"
  | "survival"
  | "sprint";
export function conditions(t: number, level: number, preset: number) {
  if (preset === 0) return wind(t, level);
  const w = wind(t, preset === 1 ? 1 : 9);
  if (preset === 1) w.lerp(new Vector3(0, 0, -7), 0.72);
  if (preset === 2) w.x += 2.4 * Math.sin(t * 0.45 + 1.1);
  if (preset === 3) {
    w.z -= 1.4;
    w.y += 0.85 * Math.sin(t * 2.5);
  }
  return w;
}
export const radius = 3.7;
const gates = [
  [8, 22],
  [-6, 23],
  [5, 23],
  [-9, 21],
  [9, 22],
  [-5, 23],
  [7, 21],
  [-9, 22],
];
export class Run {
  score = 0;
  turns = 0;
  peak = 0;
  next = new Vector3();
  streak = 0;
  last = -100;
  constructor(private offset = 0) {
    this.place();
  }
  place() {
    const [x, y] = gates[(this.score + this.offset) % gates.length];
    this.next.set(x, y, -Math.sqrt(36 ** 2 - x * x - y * y));
  }
  check(p: Vector3, t: number) {
    if (p.distanceToSquared(this.next) > radius * radius) return false;
    this.score++;
    this.streak = t - this.last < 6 ? this.streak + 1 : 1;
    this.last = t;
    this.place();
    return true;
  }
}

// UTC prevents a rematch from getting a different seed across time zones.
export function dailyCourse(day: number) {
  const offset = (day * 137) % 997;
  return {
    day,
    sky: [1, 5, 8][day % 3],
    wind: (t: number) => wind(t + offset, 1 + (day % 4)),
    gate: day % gates.length,
    goal: 5 + (day % 3),
  };
}
export function wave(id: number) {
  return [0, 2, 1, 3, 4, 5, 6, 7][Math.min(id, 7)];
}
