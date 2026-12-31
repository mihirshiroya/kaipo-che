import "./style.css";
import { Kite, dt, wind, contact, pilot, clamp, birdPos } from "./flight";
import { draw, resize } from "./scene";
import type { Vector3 } from "three";
const ui = document.querySelector("main")!;
const save = {
  en: false,
  classic: false,
  sens: 1,
  low: false,
  coins: 0,
  shape: 0,
  grade: 0,
  owned: [0, 2],
  stars: Array(10).fill(0),
  volume: 0.55,
  voice: 0.8,
  ...JSON.parse(localStorage.pench || "{}"),
};
function persist() {
  localStorage.pench = JSON.stringify(save);
}
const L = (gu: string, en: string) => (save.en ? en : gu);
const names = [
  "ઘરની અગાશી",
  "પહેલો પેંચ",
  "સોસાયટી",
  "અમદાવાદની પોળ",
  "સુરત",
  "વડોદરા",
  "ખંભાત",
  "રાત્રી ઉત્તરાયણ",
  "ભરેલું આકાશ",
  "ઉસ્તાદ",
];
const english = [
  "Home terrace",
  "First duel",
  "Society roof",
  "Ahmedabad pol",
  "Surat riverside",
  "Vadodara",
  "Khambhat",
  "Night festival",
  "Crowded sky",
  "Ustad",
];
const goals = [0, 0, 1, 1, 2, 3, 4, 4, 5, 7, 2];
let level = 1,
  time = 0,
  kites: Kite[] = [],
  paused = false,
  cuts = 0,
  lost = 0,
  used = 0,
  freeze = 0,
  hit: Vector3 | undefined,
  reason = "",
  engaged = [0, 0, 0],
  lastAction = 0;
const btn = (id: string, label: string, primary = false) =>
  '<button id="' +
  id +
  '" class="' +
  (primary ? "primary" : "") +
  '">' +
  label +
  "</button>";
const el = (id: string) => document.getElementById(id)!;
function panel(html: string) {
  ui.className = "";
  ui.innerHTML =
    '<section class="panel">' +
    html +
    "<br>" +
    btn("home", L("મુખ્ય પાનું", "Home")) +
    "</section>";
}
function home() {
  kites = [];
  paused = false;
  document.body.className = "";
  ui.className = "";
  document.documentElement.lang = save.en ? "en" : "gu";
  ui.innerHTML =
    '<nav><span class="badge">🪙 ' +
    save.coins +
    "</span><div>" +
    btn("lang", L("EN", "ગુ")) +
    " " +
    btn("settings", "⚙") +
    '</div></nav><section class="hero"><h1>' +
    L("પેંચ", "Pench") +
    "</h1>" +
    btn("map", "▶ " + L("રમો", "Play"), true) +
    btn("shop", L("દુકાન", "Shop")) +
    "</section>";
}
function map() {
  panel(
    "<h2>" +
      L("સ્પર્ધા", "Campaign") +
      '</h2><div class="grid">' +
      names
        .map((_, i) =>
          btn(
            "l" + (i + 1),
            i + 1 + "<br>" + "★".repeat(save.stars[i]),
            !save.stars[i] && (!i || save.stars[i - 1]),
          ),
        )
        .join("") +
      "</div>" +
      L(
        "સુતરાઉ દોરી વાપરો. પ્રતિબંધિત માંજો ટાળો. પક્ષીઓ, વાહનચાલકો અને છતની ધારથી સાવચેત રહો.",
        "Use cotton thread. Avoid banned synthetic line. Watch for birds, riders and roof edges.",
      ),
  );
  for (let i = 2; i <= 10; i++)
    (el("l" + i) as HTMLButtonElement).disabled = !save.stars[i - 2];
}
function shop() {
  const items = save.en
    ? ["Patang", "Light & wide", "Cotton", "Sharp · fragile", "Strong"]
    : ["પતંગ", "હલકો અને પહોળો", "સુતરાઉ", "તીક્ષ્ણ · નબળો", "મજબૂત"];
  panel(
    "<h2>" +
      L("દુકાન", "Shop") +
      " 🪙 " +
      save.coins +
      "</h2>" +
      items
        .map(
          (name, i) =>
            (i === 2 ? "<p>" + L("માંજો", "Line") + "</p>" : "") +
            btn(
              "b" + i,
              name + (save.owned.includes(i) ? "" : " 🪙 50"),
              i === save.shape || i === save.grade + 2,
            ),
        )
        .join(""),
  );
}
function settings() {
  panel(
    "<h2>" +
      L("સેટિંગ્સ", "Settings") +
      "</h2>" +
      btn("lang", L("English", "ગુજરાતી")) +
      btn(
        "classic",
        save.classic ? L("ક્લાસિક", "Classic") : L("સરળ", "Assisted"),
      ) +
      btn(
        "low",
        save.low
          ? L("ઓછી ગુણવત્તા", "Low graphics")
          : L("ઉચ્ચ ગુણવત્તા", "High graphics"),
      ) +
      ["sens", "volume", "voice"]
        .map(
          (key, i) =>
            "<label>" +
            L(
              ["સંવેદનશીલતા", "અવાજ", "જયઘોષ"][i],
              ["Sensitivity", "Effects", "Cheers"][i],
            ) +
            '<input id="' +
            key +
            '" type="range" min="' +
            (i ? 0 : 0.4) +
            '" max="' +
            (i ? 1 : 2) +
            '" step=".05" value="' +
            save[key] +
            '"></label>',
        )
        .join(""),
  );
}
ui.oninput = (e) => {
  const a = e.target as HTMLInputElement;
  save[a.id] = +a.value;
  persist();
};
function objective() {
  return level === 1
    ? L("૩૦ સેકન્ડ ઉડાવો", "Fly for 30 seconds")
    : L("પતંગ કાપો ", "Cut kites × ") +
        goals[level] +
        [
          "",
          "",
          "",
          L(" · ઢીલથી", " · release only"),
          L(" · થાંભલો ટાળો", " · avoid pole"),
          "",
          "",
          L(" · પક્ષી બચાવો", " · avoid bird"),
          "",
          L(" · ૩ મિનિટ", " · 3 minutes"),
          L(" · બે જીત", " · best of three"),
        ][level];
}
function intro() {
  kites = [];
  document.body.className = "";
  panel(
    "<h2>" +
      level +
      " · " +
      (save.en ? english : names)[level - 1] +
      "</h2><p>" +
      objective() +
      "</p>" +
      L(
        "ફોન નમાવો અથવા આંગળી ફેરવો. દોરી ભેગી થાય ત્યારે ખેંચ કે ઢીલ દબાવો. ફેરવવા ↶ ↷ દબાવો.",
        "Tilt or drag to steer. When lines touch, hold Pull or Release. ← → steer · Space pull · D release · Q / E spin · V camera.",
      ) +
      "<p>" +
      L("ફોન આડો રાખો", "Hold phone landscape") +
      "</p>" +
      btn("tilt", L("ટિલ્ટ ચાલુ કરો", "Enable tilt")) +
      btn("start", L("ઉડાવો", "Launch"), true),
  );
}
let view = 0,
  orbit = 0;
function cycleView() {
  if (!kites.length || paused) return;
  view = (view + 1) % 3;
  orbit = 0;
  el("view").textContent = ["1×", "2×", "360°"][view];
}
let swipe = 0,
  initialY = 0;
let tilt = false,
  angle = 0,
  zero = 0,
  drag = 0,
  origin = 0,
  finger = -1;
const keys = new Set<string>(),
  holds = new Map<number, string>();
window.addEventListener("deviceorientation", (e) => {
  if (e.beta === null) return;
  angle =
    innerWidth > innerHeight
      ? e.beta * (screen.orientation?.angle === 270 ? -1 : 1)
      : e.gamma || 0;
});
function reset() {
  keys.clear();
  holds.clear();
  finger = -1;
  drag = 0;
  swipe = 0;
  zero = angle;
}
window.onkeydown = (e) => {
  if (e.code === "KeyV" && !e.repeat) cycleView();
  if (e.code === "Escape" && kites.length && !paused) pause();
  if (
    kites.length &&
    !paused &&
    ["Space", "ArrowLeft", "ArrowRight"].includes(e.code)
  )
    e.preventDefault();
  keys.add(e.code);
  if (e.code === "KeyC") zero = angle;
};
window.onkeyup = (e) => {
  keys.delete(e.code);
};
ui.onpointerdown = (e) => {
  if (!kites.length || paused) return;
  const target = e.target as HTMLElement;
  if (
    target.id === "pull" ||
    target.id === "release" ||
    target.id === "cw" ||
    target.id === "ccw"
  ) {
    holds.set(e.pointerId, target.id);
    return;
  }
  if (!target.closest("button")) {
    finger = e.pointerId;
    origin = e.clientX;
    initialY = e.clientY;
  }
};
window.onpointermove = (e) => {
  if (e.pointerId === finger && e.clientY - initialY > 48) {
    swipe = 0.23;
    initialY = e.clientY;
  }
  if (e.pointerId === finger) drag = clamp((e.clientX - origin) / 75);
};
window.onpointerup = window.onpointercancel = (e: PointerEvent) => {
  holds.delete(e.pointerId);
  if (finger === e.pointerId) {
    drag = 0;
    finger = -1;
  }
};
let audio: AudioContext, hum: OscillatorNode, gain: GainNode;
let breeze: GainNode,
  filter: BiquadFilterNode,
  pan: StereoPannerNode,
  click = 0;
function unlock() {
  if (!audio) {
    audio = new AudioContext();
    hum = audio.createOscillator();
    gain = audio.createGain();
    gain.gain.value = 0;
    pan = audio.createStereoPanner();
    pan.connect(audio.destination);
    hum.connect(gain).connect(pan);
    breeze = audio.createGain();
    breeze.gain.value = 0;
    filter = audio.createBiquadFilter();
    const noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = audio.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    src.connect(filter).connect(breeze).connect(audio.destination);
    src.start();
    hum.start();
  }
  void audio.resume();
}
function sound(snap = false) {
  if (!audio) return;
  const b = audio.createBuffer(1, snap ? 5200 : 1400, audio.sampleRate),
    v = b.getChannelData(0);
  for (let i = 0; i < v.length; i++)
    v[i] =
      (Math.random() - 0.5) *
      (1 - i / v.length) *
      save.volume *
      (snap ? 1 : 0.33);
  const src = audio.createBufferSource();
  src.buffer = b;
  src.connect(pan);
  src.start();
}
function cheer() {
  if ("speechSynthesis" in window && save.voice) {
    const s = new SpeechSynthesisUtterance("કાયપો છે! લપેટ!");
    s.lang = "gu-IN";
    s.volume = save.voice;
    speechSynthesis.speak(s);
  }
}
function spawn() {
  kites = [new Kite(0, save.shape, save.grade)];
  if (level > 1) kites.push(new Kite(1, 0, level >= 8 ? 1 : 0));
  if ([6, 9].includes(level) && goals[level] - cuts > 1)
    kites.push(new Kite(-1));
  engaged = [0, 0, 0];
  hit = undefined;
  freeze = 0;
  lastAction = 0;
  reset();
}
function hud() {
  paused = false;
  ui.className = "hud";
  ui.innerHTML =
    '<nav><span class="badge" id="stats"></span><span class="badge" id="meters"></span><div>' +
    btn("view", ["1×", "2×", "360°"][view]) +
    " " +
    btn("center", "◎") +
    " " +
    btn("pause", "II") +
    "</div></nav><aside></aside><strong hidden></strong><footer>" +
    btn("release", L("ઢીલ", "Release")) +
    '<div class="spin">' +
    btn("ccw", "↶") +
    btn("cw", "↷") +
    "</div>" +
    btn("pull", L("ખેંચ", "Pull"), true) +
    "</footer>";
}
function start() {
  unlock();
  view = 0;
  time = cuts = lost = used = 0;
  reason = "";
  spawn();
  hud();
  document.body.className = level === 8 ? "night" : level >= 5 ? "sunset" : "";
}
function pause() {
  paused = true;
  reset();
  panel(
    "<h2>" +
      L("વિરામ", "Paused") +
      "</h2>" +
      btn("resume", L("ચાલુ રાખો", "Resume"), true) +
      btn("start", L("ફરી રમો", "Restart")),
  );
}
window.onblur = () => {
  if (kites.length && !paused) pause();
};
function end(win: boolean) {
  paused = true;
  const stars = win ? 1 + Number(!lost) + Number(used === 3) : 0;
  if (win) {
    save.stars[level - 1] = Math.max(stars, save.stars[level - 1]);
    save.coins += stars * 25;
    persist();
  }
  panel(
    "<h2>" +
      (win ? L("તમે જીત્યા!", "You won!") : reason) +
      "</h2><p>" +
      (win ? "★".repeat(stars) + " + 🪙 " + stars * 25 : "") +
      "</p>" +
      btn("start", L("ફરી રમો", "Again")) +
      (win && level < 10 ? btn("next", L("આગળ", "Next"), true) : ""),
  );
}
ui.onclick = async (e) => {
  const id = (e.target as HTMLElement).closest("button")?.id || "";
  if (/^l\d+$/.test(id)) {
    level = +id.slice(1);
    intro();
    return;
  }
  if (/^b\d+$/.test(id)) {
    const i = +id.slice(1);
    if (!save.owned.includes(i)) {
      if (save.coins < 50) return;
      save.coins -= 50;
      save.owned.push(i);
    }
    if (i < 2) save.shape = i;
    else save.grade = i - 2;
    persist();
    shop();
    return;
  }
  if (["classic", "low", "lang"].includes(id)) {
    save[id === "lang" ? "en" : id] = !save[id === "lang" ? "en" : id];
    persist();
    resize(save.low);
    if (ui.querySelector(".panel")) settings();
    else home();
    return;
  }
  if (id === "tilt") {
    try {
      const api =
        window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
          requestPermission?: () => Promise<string>;
        };
      tilt =
        !!api &&
        (!api.requestPermission ||
          (await api.requestPermission()) === "granted");
    } catch {
      tilt = false;
    }
    if (el(id)) el(id).textContent = tilt ? "✓" : L("સ્પર્શ", "Touch");
  }
  const actions: Record<string, () => void> = {
    home,
    map,
    settings,
    shop,
    start,
    pause,
    resume: hud,
    next: () => {
      level++;
      intro();
    },
    view: cycleView,
    center: () => (zero = angle),
  };
  actions[id]?.();
};
function step() {
  if (view === 2) orbit += dt * 0.48;
  if (freeze) {
    for (const k of kites) if (k.dead) k.step(wind(time, level), 0, 0);
    if ((freeze -= dt) <= 0) {
      if (cuts >= goals[level] && level > 1) end(true);
      else if (lost >= (level === 10 ? 2 : 3) || level === 1) end(false);
      else spawn();
    }
    return;
  }
  time += dt;
  if (level === 1 && time >= 30) return end(true);
  if (level === 9 && time >= 180) {
    reason = L("સમય પૂરો", "Time up");
    return end(false);
  }
  const a = kites[0],
    w = wind(time, level),
    diff = angle - zero;
  const steer =
    Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft")) ||
    drag ||
    (tilt && Math.abs(diff) > 4
      ? clamp((Math.sign(diff) * (Math.abs(diff) - 4) * save.sens) / 20)
      : 0);
  swipe -= dt;
  const h = [...holds.values()];
  const action =
    swipe > 0 || keys.has("Space") || h.includes("pull")
      ? 1
      : keys.has("KeyD") || h.includes("release")
        ? -1
        : 0;
  if (action) {
    used |= action > 0 ? 1 : 2;
    lastAction = action;
  }
  const turn =
    Number(keys.has("KeyE") || h.includes("cw")) -
    Number(keys.has("KeyQ") || h.includes("ccw"));
  a.step(w, steer, action, save.classic, turn);
  const previous = hit;
  hit = undefined;
  for (let i = 1; i < kites.length; i++) {
    const b = kites[i];
    b.step(w, ...pilot(b, a, time, level, engaged[i]));
    const point = contact(a, b);
    engaged[i] = point ? engaged[i] + dt : 0;
    if (point) hit = point;
  }
  if (hit && !previous) navigator.vibrate?.(24);
  if (hit && Math.floor(time * 120) % (action ? 5 : 10) === 0) sound();
  if (level === 7 && a.p.distanceTo(birdPos(time)) < 2) {
    reason = L("પક્ષીને વાગ્યું", "Bird hit");
    return end(false);
  }
  if (
    level === 4 &&
    a.line.some(
      (p) => Math.abs(p.x - 6) < 0.65 && Math.abs(p.z + 22) < 1 && p.y < 19,
    )
  )
    a.wear = 1;
  for (const k of kites) {
    if (k.wear < 1 && k.strain < 1 && k.p.y > 0) continue;
    k.dead = 0.001;
    freeze = 1.65;
    sound(true);
    navigator.vibrate?.(90);
    if (k === a) {
      lost++;
      reason =
        k.strain >= 1
          ? L("વધુ તાણ", "Too much tension")
          : k.p.y <= 0
            ? L("પતંગ પડ્યો", "Grounded")
            : L("તમારો પતંગ કપાયો", "Your kite was cut");
    } else if (level === 3 && (lastAction !== -1 || k.wear < 1))
      reason = L("ઢીલથી કાપો", "Cut with release");
    else {
      cuts++;
      reason = L("કાયપો છે!", "Kai po che!");
      cheer();
    }
    break;
  }
}
let then = performance.now(),
  acc = 0;
function frame(now: number) {
  const active = kites.length && !paused;
  if (audio && !active) breeze.gain.value = 0;
  if (audio) gain.gain.value = active ? 0.025 * save.volume : 0;
  if (active) {
    acc += Math.min(0.1, (now - then) / 1000) * (freeze > 1.38 ? 0.4 : 1);
    while (acc >= dt && !paused) {
      step();
      acc -= dt;
    }
    if (!paused) {
      const a = kites[0],
        w = wind(time, level);
      pan.pan.value = clamp(a.p.x / 20);
      breeze.gain.value =
        save.volume *
        (0.07 +
          w.length() * 0.009 +
          (freeze ? 0.06 * Math.sin(freeze * 30) : 0));
      filter.frequency.value = 110 + w.length() * 24;
      hum.frequency.value = 80 + 80 * a.tension;
      if (!freeze && a.speed && now > click) {
        sound();
        click = now + 480 / Math.abs(a.speed);
      }
      el("stats").textContent =
        (w.x > 0 ? "⚑ → " : "← ⚑ ") +
        w.length().toFixed(1) +
        " m/s · " +
        Math.round(a.length) +
        " m · ◆ " +
        ((level === 10 ? 2 : level === 1 ? 1 : 3) - lost);
      el("meters").innerHTML =
        L("તાણ", "Tension") +
        ' <meter max="3" value="' +
        a.tension +
        '"></meter> ' +
        L("ઘસારો", "Wear") +
        ' <meter value="' +
        a.wear +
        '"></meter>';
      ui.querySelector("aside")!.textContent =
        level === 1
          ? Math.ceil(30 - time) + " s"
          : cuts +
            " / " +
            goals[level] +
            (level === 9 ? " · " + Math.ceil(180 - time) + " s" : "");
      const msg = ui.querySelector("strong")!;
      const dodge = level === 7 && birdPos(time + 0.55).distanceTo(a.p) < 6;
      msg.hidden = !dodge && !freeze && !hit && !a.strain && !a.stalled;
      msg.textContent = freeze
        ? reason
        : dodge
          ? L("પક્ષી બચાવો!", "Bird ahead!")
          : hit
            ? L("પેંચ!", "Contact!") +
              " " +
              Math.floor(Math.max(...kites.slice(1).map((k) => k.wear)) * 100) +
              "%"
            : a.strain
              ? L("તાણ ઘટાડો", "Ease off")
              : L("લિફ્ટ ઓછી", "Stall");
    }
  }
  then = now;
  draw(
    kites,
    kites.length ? time : now * 0.001,
    level,
    hit,
    view,
    orbit,
    save.design || 0,
  );
  requestAnimationFrame(frame);
}
window.onresize = () => resize(save.low);
resize(save.low);
home();
requestAnimationFrame(frame);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  void navigator.serviceWorker.register("/sw.js");
