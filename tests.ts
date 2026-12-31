import { test } from "node:test";
import assert from "node:assert/strict";
import { Kite, dt, wind, contact, pilot } from "./flight";
test("30s free flight", () => {
  const k = new Kite();
  for (let i = 0; i < 3600; i++) {
    k.step(wind(i * dt, 1), 0, 0);
    assert.ok(k.p.y > 2 && k.strain < 1 && k.p.length() <= 36.01);
  }
});
for (const mode of [1, -1])
  test("beginner duel " + mode, () => {
    const a = new Kite(),
      b = new Kite(1);
    let e = 0;
    for (let i = 0; i < 2400; i++) {
      const t = i * dt,
        w = wind(t, 2);
      a.step(w, 0, e ? mode : 0);
      b.step(w, ...pilot(b, a, t, 2, e));
      e = contact(a, b) ? e + dt : 0;
      if (a.wear >= 1 || b.wear >= 1 || a.strain >= 1) break;
    }
    assert.ok(b.wear >= 1 && a.wear < 1 && a.strain < 1);
  });
