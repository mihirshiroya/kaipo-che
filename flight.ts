import { Vector3 as V } from "three";
export const dt = 1 / 120,
  clamp = (x: number, a = -1, b = 1) => Math.max(a, Math.min(b, x));
// Reproducible weather fronts with smooth, independent gusts and thermals.
function gust(t: number, seed: number) {
  const i = Math.floor(t),
    d = t - i;
  const sample = (j: number) => {
    let x = Math.imul(j + seed, 0x45d9f3b);
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    return ((x ^ (x >>> 16)) | 0) / 2147483648;
  };
  return sample(i) + (sample(i + 1) - sample(i)) * d * d * (3 - 2 * d);
}
export function wind(t: number, level: number) {
  const g = level >= 5 ? 1.9 : 0.85;
  const front = gust(t * 0.11, level + 42);
  const pulse = gust(t * 0.48, level + 8);
  const shear = gust(t * 1.7, level + 70);
  const speed =
    8 +
    g *
      (0.74 * Math.sin(0.87 * t) +
        0.48 * Math.cos(1.43 * t) +
        0.43 * front +
        0.48 * pulse +
        0.12 * shear);
  const yaw =
    g *
    (0.13 * Math.sin(0.73 * t) +
      0.084 * Math.sin(1.79 * t) +
      0.138 * gust(t * 0.19, level + 200));
  return new V(
    speed * Math.sin(yaw),
    0.23 * Math.sin(t) + g * (0.45 * gust(t * 0.32, level + 102) + 0.1 * shear),
    -speed * Math.cos(yaw),
  );
}
export const tau = Math.PI * 2;
export const wrap = (theta: number) =>
  Math.atan2(Math.sin(theta), Math.cos(theta));
// A shear layer near roof height, a rising thermal and a lee-side downdraft.
export function localAir(w: V, p: V) {
  const roof = clamp(1 - p.y / 14, 0, 1);
  const distance = (x: number, z: number) => (p.x - x) ** 2 + (p.z - z) ** 2;
  const v = w.clone().multiplyScalar(1 + 0.005 * p.y - 0.28 * roof);
  v.x += roof * 0.8 * Math.sin(p.z * 0.72 + w.x);
  v.y +=
    0.86 * Math.exp(-distance(-13, -25) / 62) -
    0.75 * Math.exp(-distance(15, -22) / 55) +
    roof * 0.48 * Math.cos(p.x + w.z);
  return v;
}
const n = 32;
export class Kite {
  anchor: V;
  p: V;
  v = new V();
  line: V[];
  old: V[];
  length = 36;
  tension = 0;
  heading = 0;
  spin = 0;
  turns = 0;
  private travel = 0;
  bank = 0;
  pitch = 0;
  airspeed = 0;
  peak = 0;
  stalled = false;
  speed = 0;
  wear = 0;
  damage = new Float32Array(n + 1);
  dead = 0;
  strain = 0;
  action = 0;
  age = 0;
  previous = new V();
  priorHeading = 0;
  spool = 0;
  constructor(
    public side = 0,
    public shape = 0,
    public grade = 0,
  ) {
    this.anchor = new V(side * 10, 0, 0);
    this.p = new V(side * 4, 19, -30);
    this.previous.copy(this.p);
    this.line = Array.from({ length: n + 1 }, (_, i) =>
      this.anchor.clone().lerp(this.p, i / n),
    );
    this.old = this.line.map((p) => p.clone());
  }
  step(w: V, steer: number, action: number, classic = false, turn = 0) {
    this.previous.copy(this.p);
    this.priorHeading = this.heading;
    this.age += dt;
    const air = localAir(w, this.p).sub(this.v);
    this.airspeed = air.length();
    this.peak = Math.max(this.peak, this.p.y);
    if (this.dead) {
      this.dead += dt;
      this.v.lerp(
        new V(
          w.x + 3 * Math.sin(this.dead * 5),
          -3 + 2 * Math.sin(this.dead * 8),
          w.z * 0.65,
        ),
        dt * 3,
      );
      this.heading += dt * 4;
      this.p.addScaledVector(this.v, dt);
      this.tension = 0;
      this.rope(w);
      return;
    }
    this.action = action;
    const before = this.length;
    const requested = action > 0 ? 6 : action < 0 ? -3 : 0;
    this.spool = action ? this.spool + (requested - this.spool) * 0.26 : 0;
    this.length = clamp(before - dt * this.spool, 12, 65);
    this.speed = (before - this.length) / dt;
    const slack = action < 0 || this.tension < 0.3;
    // Torque from steering, slack and the bridle. Stay unwrapped through
    // successive rotations and take the short path when assist recovers.
    const torque = turn
      ? (turn * (slack ? 6.4 : 5.2) - this.spin) * 8
      : classic
        ? slack
          ? 8 * (steer || 0.6) - 2 * this.spin
          : steer * 4 - 6 * this.spin
        : 48 * wrap(steer * 1.1 - this.heading) - 11 * this.spin;
    const response = clamp(
      0.81 + 0.018 * this.airspeed + 0.018 * this.tension,
      0.78,
      1.14,
    );
    this.spin += torque * dt * (turn ? 1 : response);
    this.heading += this.spin * dt;
    if (this.spin * this.travel < 0) this.travel = 0;
    this.travel += this.spin * dt;
    if (Math.abs(this.travel) >= tau) {
      this.travel -= Math.sign(this.travel) * tau;
      this.turns++;
    }
    const incidence = wrap(this.heading);
    const bankTarget = clamp(
      this.spin * 0.09 + Math.atan2(air.x, -air.z) * 0.52,
      -0.8,
      0.8,
    );
    this.bank +=
      (bankTarget +
        0.2 * Math.sin(this.age * 11) * Math.exp(-2 * this.age) -
        this.bank) *
      dt *
      7;
    this.pitch +=
      (clamp((this.airspeed - 8) * 0.035 + this.speed * 0.012, -0.25, 0.29) -
        this.pitch) *
      dt *
      5;
    const alpha = clamp(
      0.19 + 0.004 * this.speed + 0.035 * Math.abs(this.spin),
      0.05,
      1,
    );
    this.stalled = alpha > 0.32 || this.airspeed < 3;
    const lift =
      Math.min(2 * Math.PI * alpha, 1.15) *
      Math.exp(-3 * Math.max(0, alpha - 0.32));
    const pressure =
      (0.5 * 1.225 * air.lengthSq() * 0.32) / (this.shape ? 0.18 : 0.21);
    const force = air.normalize().multiplyScalar(pressure * (1 + alpha));
    force.y +=
      pressure *
        lift *
        Math.cos(
          incidence *
            (classic || turn
              ? 1
              : 0.35 + 0.65 * clamp(Math.abs(incidence) - 1.2, 0, 1)),
        ) -
      9.81;
    force.x += pressure * 0.85 * Math.sin(this.heading) * (slack ? 0.46 : 1);
    this.v.addScaledVector(force, dt).multiplyScalar(0.992);
    this.p.addScaledVector(this.v, dt);
    const r = this.p.clone().sub(this.anchor);
    const stretch = Math.max(0, r.length() - this.length);
    r.normalize();
    this.tension += 0.09 * ((stretch / dt / dt) * 0.012 - this.tension);
    this.p.addScaledVector(r, -stretch);
    this.v.addScaledVector(r, -stretch / dt);
    this.strain = clamp(
      this.strain +
        dt * (this.tension > (this.grade === 1 ? 2.5 : 3.1) ? 1 : -2),
      0,
      1,
    );
    this.rope(w);
  }
  rope(w: V) {
    const temp = new V(),
      velocity = new V();
    for (let i = 1; i < n; i++) {
      const p = this.line[i],
        o = this.old[i];
      temp.copy(p);
      p.addScaledVector(velocity.subVectors(p, o), 0.974).addScaledVector(
        w,
        dt * dt * 0.45,
      );
      p.y -= dt * dt * 9;
      o.copy(temp);
    }
    const rest =
      (this.length / n) * (this.dead ? Math.max(0.12, 1 - this.dead * 2) : 1);
    for (let pass = 0; pass < 5; pass++) {
      this.line[0].copy(this.dead ? this.line[1] : this.anchor);
      this.line[n].copy(this.p);
      for (let i = 0; i < n; i++) {
        const a = this.line[i],
          b = this.line[i + 1],
          d = temp.subVectors(b, a),
          l = d.length();
        if (l > rest) {
          d.multiplyScalar((1 - rest / l) * (i === 0 || i === n - 1 ? 1 : 0.5));
          if (i) a.add(d);
          if (i < n - 1) b.sub(d);
        }
      }
    }
  }
}
// Closest points on finite segments, including parallel and collapsed spans
export function contact(a: Kite, b: Kite) {
  const u = new V(),
    v = new V(),
    r = new V(),
    delta = new V();
  let best = 1.44,
    hit: V | undefined,
    ia = 0,
    ib = 0;
  for (let i = 1; i <= n; i++) {
    const p = a.line[i - 1];
    u.subVectors(a.line[i], p);
    for (let j = 1; j <= n; j++) {
      const q = b.line[j - 1];
      if (p.distanceToSquared(q) > 36) continue;
      v.subVectors(b.line[j], q);
      r.subVectors(p, q);
      const A = u.lengthSq() || 1,
        B = u.dot(v),
        C = v.lengthSq() || 1,
        D = u.dot(r),
        E = v.dot(r);
      let s = clamp((B * E - C * D) / Math.max(1e-9, A * C - B * B), 0, 1);
      const t = clamp((B * s + E) / C, 0, 1);
      s = clamp((B * t - D) / A, 0, 1);
      const d = delta
        .copy(r)
        .addScaledVector(u, s)
        .addScaledVector(v, -t)
        .lengthSq();
      if (d < best) {
        best = d;
        hit = p.clone().addScaledVector(u, s);
        ia = i;
        ib = j;
      }
    }
  }
  if (!hit) return;
  const pressure = 0.6 + Math.min(2, (a.tension + b.tension) * 0.4);
  // Effective rubbing is greatest for perpendicular spans. Parallel line
  // moving in lockstep cannot grind itself apart just by being close.
  u.subVectors(a.line[ia], a.line[ia - 1]).normalize();
  v.subVectors(b.line[ib], b.line[ib - 1]).normalize();
  const cos = clamp(u.dot(v)),
    angle = Math.sqrt(1 - cos * cos);
  if (angle < 0.015 && Math.abs(a.speed - b.speed) < 0.05) return;
  const shear = Math.sqrt(
    Math.max(0, a.speed ** 2 + b.speed ** 2 - 2 * a.speed * b.speed * cos),
  );
  function abrade(x: Kite, y: Kite, index: number) {
    const speed = Math.abs(x.speed) * (0.92 + 0.12 * angle) + 0.055 * shear;
    const damage =
      (dt *
        0.128 *
        pressure *
        (0.25 + speed) *
        (x.grade === 1 ? 1.28 : 1) *
        (1 + (index / n) * 0.2)) /
      (y.grade === 2 ? 1.35 : 1) /
      (1 + 0.24 * Math.abs(y.speed));
    for (let i = 1; i <= n; i++) {
      y.damage[i] += damage * Math.max(0, 1 - Math.abs(i - index) / 9);
      y.wear = Math.max(y.wear, y.damage[i]);
    }
  }
  abrade(a, b, ib);
  abrade(b, a, ia);
  return hit;
}
export function pilot(
  k: Kite,
  target: Kite,
  t: number,
  level: number,
  engaged: number,
) {
  const aim = target.p.x - k.side * (level >= 6 ? 6 : 9);
  const steer = clamp(
    (aim - k.p.x - k.v.x * 0.41) / 9 + Math.sin(t * 2) * 0.09,
  );
  let act = 0;
  if (engaged > (level < 4 ? 2 : 0.62 - level * 0.052)) {
    act =
      level === 10
        ? wind(t, level).length() > 9 || Math.sin(t * 5) < -0.45
          ? -1
          : 1
        : level === 5
          ? -1
          : level >= 8 && Math.sin(t * 4) < 0
            ? -1
            : 1;
  }
  return [steer, act] as const;
}
export function birdPos(t: number) {
  return new V(Math.sin(t * 0.66) * 17, 22 + Math.sin(t * 2), -27);
}
