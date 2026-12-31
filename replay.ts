import { Kite, dt } from "./flight";
import type { Vector3 } from "three";

function snapshot(k: Kite) {
  const copy = Object.assign(new Kite(), k);
  copy.line = k.line.map((p) => p.clone());
  copy.old = [];
  copy.damage = k.damage.slice();
  copy.p = k.p.clone();
  copy.previous = k.previous.clone();
  copy.v = k.v.clone();
  copy.anchor = k.anchor.clone();
  return copy;
}
export class Recording {
  frames: { t: number; kites: Kite[]; contact?: Vector3; gate?: Vector3 }[] =
    [];
  tick = 0;
  pull = 0;
  release = 0;
  peak = 0;
  crossings = 0;
  snaps = 0;
  contact = 0;
  events: { t: number; id: number }[] = [];
  private engaged = false;
  private last = 0;
  private warning = false;
  note(t: number, id: number) {
    this.events.push({ t, id });
    if (this.events.length > 14) this.events.shift();
  }
  capture(t: number, kites: Kite[], hit?: Vector3, gate?: Vector3) {
    const k = kites[0];
    if (this.tick++ % 4 === 0) {
      this.frames.push({
        t,
        kites: kites.map(snapshot),
        contact: hit?.clone(),
        gate: gate?.clone(),
      });
      if (this.frames.length > 240) this.frames.shift();
    }
    if (kites.some((k) => k.dead)) return;
    this.peak = Math.max(this.peak, k.tension);
    if (k.speed > 0) this.pull += dt;
    if (k.speed < 0) this.release += dt;
    if (k.action !== this.last)
      this.note(t, k.action === 1 ? 1 : k.action === -1 ? 2 : 0);
    this.last = k.action;
    if (hit) this.contact += dt;
    if (hit && !this.engaged) {
      this.crossings++;
      this.note(t, 3);
    }
    this.engaged = !!hit;
    if (k.strain > 0.3 && !this.warning) this.note(t, 4);
    this.warning = k.strain > 0.3;
  }
}
