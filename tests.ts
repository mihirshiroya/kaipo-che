import { test } from "node:test";
import assert from "node:assert/strict";
import { Kite, dt, wind, contact, pilot, birdPos } from "./flight";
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
for (let l = 2; l <= 10; l++)
  test("campaign duel conditions " + l, () => {
    const goal = [0, 0, 1, 1, 2, 3, 4, 4, 5, 7, 2][l];
    let t = 0,
      c = 0,
      loss = 0;
    let events = "";
    while (c < goal && loss < (l === 10 ? 2 : 3) && t < 180) {
      const a = new Kite(),
        bs = [new Kite(1, 0, l >= 8 ? 1 : 0)];
      if ([6, 9].includes(l) && c + 1 < (l === 6 ? 4 : 7))
        bs.push(new Kite(-1));
      const e = [0, 0];
      for (;;) {
        t += dt;
        const w = wind(t, l);
        a.step(
          w,
          l === 7 && birdPos(t + 0.55).distanceTo(a.p) < 6
            ? a.p.x > birdPos(t + 0.55).x
              ? 1
              : -1
            : 0,
          e.some(Boolean) ? (l === 3 ? -1 : 1) : 0,
        );
        if (l === 7 && a.p.distanceTo(birdPos(t)) < 2) throw Error("bird " + t);
        if (
          l === 4 &&
          a.line.some(
            (p) =>
              Math.abs(p.x - 6) < 0.65 && Math.abs(p.z + 22) < 1 && p.y < 19,
          )
        )
          throw Error("pole");
        bs.forEach((b, i) => {
          b.step(w, ...pilot(b, a, t, l, e[i]));
          e[i] = contact(a, b) ? e[i] + dt : 0;
        });
        if (a.strain >= 1 || a.wear >= 1 || a.p.y <= 0) {
          events += a.strain >= 1 ? "S" : "L";
          loss++;
          break;
        }
        if (bs.some((b) => b.wear >= 1 || b.strain >= 1)) {
          events += "W";
          c++;
          break;
        }
        if (t >= 180) break;
      }
    }
    assert.equal(c, goal, events);
  });
test("separated lines in depth do not abrade", () => {
  const a = new Kite(),
    b = new Kite();
  for (const p of b.line) p.z -= 10;
  assert.equal(contact(a, b), undefined);
  assert.equal(a.wear, 0);
});
test("excessive pulling snaps a taut line and cut kite drifts", () => {
  const a = new Kite();
  for (let i = 0; i < 360 && a.strain < 1; i++) a.step(wind(i * dt, 5), 0, 1);
  assert.equal(a.strain, 1);
  a.dead = 0.001;
  const pos = a.p.clone();
  for (let i = 0; i < 120; i++) a.step(wind(i * dt, 5), 0, 0);
  assert.ok(a.p.z < pos.z && a.p.y < pos.y && a.tension === 0);
});
for (const direction of [-1, 1])
  test("full rotations recover upright " + direction, () => {
    const k = new Kite();
    for (let i = 0; i < 325; i++)
      k.step(wind(i * dt, 1), 0, 0, false, direction);
    assert.ok(k.turns >= 2 && k.heading * direction > Math.PI * 4);
    for (let i = 325; i < 500; i++) k.step(wind(i * dt, 1), 0, 0);
    assert.ok(Math.cos(k.heading) > 0.99 && k.p.y > 0 && k.strain < 1);
  });
test("wind fronts change smoothly, replay exactly and reverse crosswind", () => {
  const xs = [];
  for (let i = 1; i < 9000; i++) {
    const v = wind(i * dt, 8);
    assert.deepEqual(v, wind(i * dt, 8));
    assert.ok(v.distanceTo(wind((i - 1) * dt, 8)) < 0.15);
    xs.push(v.x);
  }
  assert.ok(Math.max(...xs) > 2 && Math.min(...xs) < -2);
});
import { Run, conditions } from "./arcade";
test("ring course rewards steering and rejects passes out of depth", () => {
  const k = new Kite(),
    run = new Run();
  assert.equal(run.check(run.next.clone().setZ(-10), 0), false);
  for (let i = 0; i < 7200; i++) {
    const t = dt * i;
    k.step(
      conditions(t, 1, 1),
      Math.tanh((run.next.x - k.p.x - k.v.x * 0.5) / 7),
      0,
    );
    run.check(k.p, t);
    assert.ok(k.p.y > 0 && k.strain < 1);
  }
  assert.ok(run.score >= 5, String(run.score));
});
import { lessons, Lesson, rivals, duelPilot } from "./school";
for (const [id, name] of lessons.entries())
  test("lesson " + name[0], () => {
    const a = new Kite(),
      b = new Kite(1),
      lesson = new Lesson(id);
    let e = 0;
    for (let i = 0; i < 1200; i++) {
      const t = i * dt,
        w = conditions(t, 1, id === 2 ? 2 : 1);
      const steer =
        id === 1
          ? 1
          : id === 2
            ? -Math.sign(w.x)
            : id === 6 && lesson.engaged
              ? -1
              : 0;
      const reel =
        id === 3 && i < 18 ? 1 : e && id === 4 ? 1 : e && id === 5 ? -1 : 0;
      a.step(w, steer, reel, false, id === 7 && !a.turns ? 1 : 0);
      if (id >= 4 && id <= 6) {
        b.step(w, ...pilot(b, a, t, 2, e));
        e = contact(a, b) ? e + dt : 0;
      }
      assert.ok(a.p.y > 0 && a.strain < 1 && a.wear < 1 && b.wear < 1);
      if (lesson.tick(a, w, steer, !!e)) return;
    }
    assert.fail("lesson timeout");
  });
for (const [id, name] of rivals.entries())
  test("duel approach " + name[0], () => {
    const a = new Kite(),
      b = new Kite(1);
    let e = 0;
    for (let i = 0; i < 3600; i++) {
      const t = i * dt,
        w = conditions(t, 2, 1);
      a.step(w, 0, 0);
      const [turn, act] = duelPilot(id, b, a, t, e, w);
      assert.ok(Math.abs(turn) <= 1 && Math.abs(act) <= 1);
      b.step(w, turn, act);
      e = contact(a, b) ? e + dt : 0;
      if (e && act) return;
    }
    assert.fail("no contact attack");
  });
import { Recording } from "./replay";
test("replay is bounded and independent of live kite movements", () => {
  const rec = new Recording(),
    a = new Kite();
  for (let i = 0; i < 1200; i++) {
    a.step(wind(i * dt, 1), 0, 0);
    rec.capture(i * dt, [a]);
  }
  const snap = rec.frames.at(-1)!.kites[0];
  a.p.set(0, 0, 0);
  a.line.at(-1)!.set(0, 0, 0);
  assert.equal(rec.frames.length, 240);
  assert.ok(snap.p.y > 0 && snap.line.at(-1)!.y > 0);
  assert.equal(rec.frames[0].t, 2);
});
import { filtered, tiltInput, savedProgress } from "./controls";
test("old progress retains earned stars, kit and coins", () => {
  const s = savedProgress('{"stars":[3,2],"owned":[0,1,2],"coins":50}');
  assert.equal(s.coins, 50);
  assert.equal(s.stars.length, 10);
  assert.deepEqual(s.stars.slice(0, 3), [3, 2, 0]);
  assert.ok(s.owned.includes(1));
  assert.deepEqual(savedProgress("{corrupt"), {});
});
test("tilt crosses the orientation seam smoothly, filters input and honours the dead zone", () => {
  assert.equal(tiltInput(-179, 179, 4, 1), 0);
  assert.equal(tiltInput(40, 0, 4, 1), 1);
  let s = 0;
  for (let i = 0; i < 10; i++) s = filtered(s, 1, 0.28, false);
  assert.ok(s > 0.95 && s < 1);
});
import { localAir } from "./flight";
import { Vector3 } from "three";
test("roof shelter, thermals and lee-side downdraft affect local air", () => {
  const w = new Vector3(0, 0, -8);
  assert.ok(
    localAir(w, new Vector3(0, 24, 0)).length() >
      localAir(w, new Vector3()).length(),
  );
  assert.ok(localAir(w, new Vector3(-13, 20, -25)).y > 0.65);
  assert.ok(localAir(w, new Vector3(15, 20, -22)).y < -0.6);
});
test("co-moving parallel segments cannot cause a false cut", () => {
  const a = new Kite(),
    b = new Kite();
  a.speed = b.speed = 6;
  for (let i = 0; i < 180; i++) contact(a, b);
  assert.equal(a.wear + b.wear, 0);
});
test("reel spins up smoothly, holds in neutral and cannot exceed its reserve", () => {
  const k = new Kite();
  k.step(wind(0, 1), 0, -1);
  assert.ok(k.speed < 0 && k.speed > -3);
  const before = k.length;
  k.step(wind(0.01, 1), 0, 0);
  assert.equal(k.length, before);
  for (let i = 0; i < 1600; i++) k.step(wind(dt * i, 1), 0, -1);
  assert.equal(k.length, 65);
  assert.equal(k.speed, 0);
});
test("simultaneous sliding contact wears both crossing segments in the same step", () => {
  const a = new Kite(),
    b = new Kite();
  for (let i = 0; i <= 32; i++) {
    a.line[i].set(i - 16, 0, 0);
    b.line[i].set(0, i - 16, 0);
  }
  a.speed = b.speed = 6;
  for (let i = 0; i < 600 && a.wear < 1; i++) contact(a, b);
  assert.ok(a.wear >= 1 && a.wear === b.wear);
});
test("still air cannot sustain lift and the line sags", () => {
  const a = new Kite();
  for (let i = 0; i < 120; i++) a.step(new Vector3(), 0, 0);
  assert.ok(a.p.y < 19 && a.line[16].y < a.p.y / 2 && a.tension === 0);
});
import { dailyCourse, wave } from "./arcade";
test("daily equipment-neutral routes match within a UTC day and change the next", () => {
  for (let day = 20000; day < 20008; day++) {
    const daily = dailyCourse(day),
      run = new Run(daily.gate),
      k = new Kite();
    assert.deepEqual(daily.wind(4), dailyCourse(day).wind(4));
    assert.notDeepEqual(daily.wind(4), dailyCourse(day + 1).wind(4));
    for (let i = 0; i < 7200; i++) {
      const t = i * dt;
      k.step(
        daily.wind(t),
        Math.tanh((run.next.x - k.p.x - 0.5 * k.v.x) / 7),
        0,
      );
      run.check(k.p, t);
      if (run.score >= daily.goal) break;
    }
    assert.ok(run.score >= daily.goal, day + " " + run.score);
  }
});
test("survival escalates to Ustad and stays there", () => {
  assert.equal(wave(0), 0);
  assert.equal(wave(7), 7);
  assert.equal(wave(100), 7);
});
