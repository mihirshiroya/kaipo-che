import { filtered, tiltInput, savedProgress } from "./controls";
import { Recording } from "./replay";
import { lessons, Lesson, rivals, duelPilot } from "./school";
import { fabrics } from "./patang";
import { dailyCourse, wave, conditions, Run, type Mode } from "./arcade";
import "./style.css";
import { Kite, dt, wind, contact, pilot, clamp, birdPos } from "./flight";
import { draw, resize } from "./scene";
import type { Vector3 } from "three";
const ui = document.querySelector("main")!;
let storageOK = true;
function load() {
  try {
    return savedProgress(localStorage.getItem("pench"));
  } catch {
    storageOK = false;
    return {};
  }
}
const save = {
  reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
  left: false,
  vibration: true,
  toggle: false,
  stable: false,
  zone: 4,
  smoothing: 0.28,
  en: false,
  survival: 0,
  sprint: 0,
  daily: { day: 0, best: 0 },
  career: { wins: 0, losses: 0, cuts: 0, streak: 0 },
  lessons: [],
  rival: 0,
  design: 0,
  designs: [0, 3],
  sky: 1,
  weather: 1,
  best: 0,
  maxHeight: 0,
  duels: 0,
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
  ...load(),
  version: 2,
};
function persist() {
  try {
    localStorage.pench = JSON.stringify(save);
  } catch {
    storageOK = false;
  }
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
let mode: Mode = "campaign",
  run = new Run();
let today = dailyCourse(Math.floor(Date.now() / 86400000));
function course() {
  return mode === "daily" || mode === "rings";
}
function breezeAt(t: number) {
  if (mode === "daily") return today.wind(t);
  if (mode === "lesson") return conditions(t, 1, lesson.id === 2 ? 2 : 1);
  return conditions(t, level, mode === "campaign" ? 0 : save.weather);
}
function daylight() {
  if (mode === "daily") return today.sky;
  if (mode === "lesson") return 1;
  return mode === "campaign" ? level : save.sky;
}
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
    (!storageOK ? L(" · સાચવાશે નહીં", " · session only") : "") +
    "</span><div>" +
    btn("lang", L("EN", "ગુ")) +
    " " +
    btn("settings", "⚙") +
    '</div></nav><section class="hero"><h1>' +
    L("પેંચ", "Pench") +
    "</h1>" +
    btn("map", "▶ " + L("રમો", "Play"), true) +
    '<div class="modes">' +
    btn("arcade", L("મુક્ત રમત", "Arcade")) +
    btn("shop", L("દુકાન", "Shop")) +
    "</div>" +
    "</section>";
}
let lesson = new Lesson(0);
function school() {
  kites = [];
  paused = false;
  mode = "lesson";
  panel(
    "<h2>" +
      L("પતંગ શાળા", "Flight school") +
      "</h2>" +
      '<div class="lessons">' +
      lessons
        .map((l, i) =>
          btn(
            "lesson" + i,
            (save.lessons.includes(i) ? "✓ " : i + 1 + " · ") +
              l[save.en ? 0 : 1],
          ),
        )
        .join("") +
      "</div>",
  );
}
function briefing() {
  const l = lessons[lesson.id];
  panel(
    "<h2>" +
      l[save.en ? 0 : 1] +
      "</h2><p>" +
      l[save.en ? 2 : 3] +
      "</p>" +
      btn("school", L("પાઠ", "Lessons")) +
      btn("start", L("ઉડાવો", "Launch"), true),
  );
}
function arcade() {
  kites = [];
  paused = false;
  today = dailyCourse(Math.floor(Date.now() / 86400000));
  const choice = (id: string, selected: number, values: string[]) =>
    values.map((name, i) => btn(id + i, name, i === selected)).join("");
  panel(
    "<h2>" +
      L("મુક્ત રમત", "Arcade") +
      '</h2><div class="options"><p>' +
      L("આકાશ", "Sky") +
      "</p>" +
      choice(
        "sky",
        [1, 5, 8].indexOf(save.sky),
        save.en ? ["Day", "Sunset", "Night"] : ["દિવસ", "સાંજ", "રાત"],
      ) +
      "<p>" +
      L("પવન", "Wind") +
      "</p>" +
      choice(
        "wind",
        save.weather - 1,
        save.en ? ["Gentle", "Crosswind", "Gusts"] : ["હળવો", "ત્રાંસો", "ઝડપી"],
      ) +
      "</div><hr>" +
      btn("practice", L("મુક્ત ઉડાન", "Free flight"), true) +
      btn("rings", L("વલય સ્પર્ધા", "Ring rush"), true) +
      btn("duel", L("પેંચ", "Quick duel"), true) +
      btn("daily", L("આજની રમત", "Daily")) +
      btn("survival", L("બચાવ", "Survival")) +
      btn("sprint", L("સમય સ્પર્ધા", "Time attack")) +
      "<p>" +
      L("શ્રેષ્ઠ", "Records") +
      " · ◎ " +
      save.best +
      " · ↑ " +
      save.maxHeight +
      " m · ⚔ " +
      save.duels +
      "<br>" +
      L("આજે", "Today") +
      " " +
      (save.daily?.day === today.day ? save.daily.best : 0) +
      " · " +
      L("બચાવ", "Survival") +
      " " +
      save.survival +
      " · " +
      L("સમય", "Timed") +
      " " +
      save.sprint +
      "</p><p>" +
      L("જીત / હાર", "Wins / losses") +
      " " +
      save.career.wins +
      " / " +
      save.career.losses +
      " · " +
      L("કાપ્યા", "Cuts") +
      " " +
      save.career.cuts +
      " · " +
      L("સતત જીત", "Streak") +
      " " +
      save.career.streak +
      "</p>",
  );
}
function map() {
  mode = "campaign";
  panel(
    "<h2>" +
      L("સ્પર્ધા", "Campaign") +
      "</h2>" +
      btn("school", L("પતંગ શાળા", "Flight school")) +
      '<div class="grid">' +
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
let preview = -1;
function shop() {
  const swatches = fabrics
    .map(([base, accent], i) =>
      btn(
        "fabric" + i,
        '<i style="background:linear-gradient(45deg,' +
          base +
          " 50%," +
          accent +
          ' 50%)"></i>',
        preview === i,
      ),
    )
    .join("");
  const chosen = save.designs.includes(preview);
  const cost = preview === 5 ? 100 : 40;
  const purchase = chosen
    ? preview === save.design
      ? L("પસંદ કરેલ", "Equipped")
      : L("પસંદ કરો", "Equip")
    : L("ખરીદો", "Buy") + " 🪙 " + cost;
  const names = save.en
    ? ["Surya", "Lagoon", "Gulal", "Jade", "Orchid", "Eclipse"]
    : ["સૂર્ય", "સાગર", "ગુલાલ", "પન્ના", "ગુલાબી", "ગ્રહણ"];

  const items = save.en
    ? ["Patang", "Light & wide", "Cotton", "Sharp · fragile", "Strong"]
    : ["પતંગ", "હલકો અને પહોળો", "સુતરાઉ", "તીક્ષ્ણ · નબળો", "મજબૂત"];
  panel(
    "<h2>" +
      L("દુકાન", "Shop") +
      " 🪙 " +
      save.coins +
      "</h2>" +
      '<div class="fabrics">' +
      swatches +
      "</div>" +
      names[preview] +
      " " +
      btn("equip", purchase, true) +
      "<hr>" +
      L("પતંગ", "Kite") +
      "<br>" +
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
  ui.className = "shop";
  (el("equip") as HTMLButtonElement).disabled =
    preview === save.design || (!chosen && save.coins < cost);
  fabrics.forEach((_, i) =>
    el("fabric" + i).setAttribute("aria-label", names[i]),
  );
  items.forEach((_, i) => {
    (el("b" + i) as HTMLButtonElement).disabled =
      !save.owned.includes(i) && save.coins < 50;
  });
}
function settings() {
  panel(
    "<h2>" +
      L("સેટિંગ્સ", "Settings") +
      "</h2>" +
      btn("lang", L("English", "ગુજરાતી")) +
      btn(
        "classic",
        save.stable
          ? L("સ્થિર", "Stabilised")
          : save.classic
            ? L("ક્લાસિક", "Classic")
            : L("સરળ", "Assisted"),
      ) +
      btn(
        "low",
        save.low
          ? L("ઓછી ગુણવત્તા", "Low graphics")
          : L("ઉચ્ચ ગુણવત્તા", "High graphics"),
      ) +
      btn(
        "left",
        save.left ? L("ડાબોડી", "Left-handed") : L("જમણેરી", "Right-handed"),
      ) +
      btn(
        "toggle",
        save.toggle ? L("ટૅપ", "Tap to toggle") : L("દબાવો", "Hold controls"),
      ) +
      btn(
        "reduced",
        L("ઓછી ગતિ", "Reduce motion") + (save.reduced ? " ✓" : " ○"),
      ) +
      btn("vibration", L("કંપન", "Vibration") + (save.vibration ? " ✓" : " ○")) +
      "<label>" +
      L("ટિલ્ટ મર્યાદા", "Tilt dead zone") +
      '<input type="range" min="0" max="12" id="zone" value="' +
      save.zone +
      '"></label>' +
      ["sens", "volume", "voice", "smoothing"]
        .map(
          (key, i) =>
            "<label>" +
            L(
              ["સંવેદનશીલતા", "અવાજ", "જયઘોષ", "સરળ હલનચલન"][i],
              ["Sensitivity", "Effects", "Cheers", "Smoothing"][i],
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
  if (a.id === "seek") {
    position = +a.value;
    playing = false;
    return;
  }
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
  if (mode !== "campaign") {
    const desc =
      mode === "daily"
        ? L(
            "આજની રમત · સરખો પવન અને પતંગ · ૬૦ સેકન્ડ · વલયો ",
            "Today's course · fixed wind and standard kite · 60 s · rings × ",
          ) + today.goal
        : mode === "survival"
          ? L(
              "એક પતંગ, અનેક હરીફો. દોરીનો ઘસારો રહેશે.",
              "One kite. Defeat waves of rivals without resetting your line wear.",
            )
          : mode === "sprint"
            ? L(
                "૪૫ સેકન્ડમાં ૩ પતંગ કાપો.",
                "Cut three kites in 45 seconds. Relaunch after each cut.",
              )
            : mode === "practice"
              ? L(
                  "મન ભરીને ઉડાવો. વિરામમાં ઉડાન પૂરી કરો.",
                  "Fly without a timer. Pause to finish your run.",
                )
              : mode === "rings"
                ? L(
                    "૬૦ સેકન્ડમાં સોનેરી વલયો પકડો. દોરી ૩૬ મીટર પાસે રાખો.",
                    "Collect gold rings for 60 seconds. Keep your line near 36 m.",
                  )
                : L(
                    "પહેલો પતંગ કાપે તે જીતે.",
                    "First cut wins. Hold pull or release when the lines touch.",
                  );
    const title = el(mode).textContent!;
    panel(
      "<h2>" +
        title +
        "</h2><p>" +
        desc +
        (mode === "duel"
          ? "<br><label>" +
            L("હરીફ", "Opponent") +
            '<select id="rival">' +
            rivals
              .map(
                (r, i) =>
                  '<option value="' +
                  i +
                  '" ' +
                  (i === save.rival ? "selected" : "") +
                  ">" +
                  r[save.en ? 0 : 1] +
                  "</option>",
              )
              .join("") +
            "</select></label>"
          : "") +
        "</p><p>" +
        L(
          "આંગળી ફેરવો · ↶ ↷ ચક્ર · 1× કેમેરા",
          "Drag or ← → steer · Q / E spin · V camera",
        ) +
        "</p>" +
        btn("tilt", L("ટિલ્ટ ચાલુ કરો", "Enable tilt")) +
        btn("start", L("ઉડાવો", "Launch"), true),
    );
    return;
  }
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
  view = (view + 1) % (save.reduced ? 2 : 3);
  orbit = 0;
  el("view").textContent = ["1×", "2×", "360°"][view];
}
let swipe = 0,
  initialY = 0;
let steering = 0,
  latch = "",
  sensorReady = false,
  buffer = 0,
  bufferCommand = "";
function command(id: string) {
  if (save.toggle && (id === "pull" || id === "release")) {
    latch = latch === id ? "" : id;
    return true;
  }
  buffer = 0.065;
  bufferCommand = id;
  return false;
}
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
  if (!sensorReady) {
    zero = angle;
    sensorReady = true;
  }
  if (tilt && el("tilt"))
    el("tilt").textContent =
      L("મધ્ય", "Centre") + " " + Math.round(angle - zero) + "°";
});
function reset() {
  steering = 0;
  latch = "";
  buffer = 0;
  keys.clear();
  holds.clear();
  finger = -1;
  drag = 0;
  swipe = 0;
  zero = angle;
}
window.onkeydown = (e) => {
  if (e.code === "KeyV" && !e.repeat) cycleView();
  if (e.code === "Escape" && !e.repeat && kites.length) {
    if (!paused) pause();
    else if (el("resume")) hud();
  }
  if (
    kites.length &&
    !paused &&
    ["Space", "ArrowLeft", "ArrowRight"].includes(e.code)
  )
    e.preventDefault();
  if (!kites.length || paused) return;
  if (e.code === "Space" || e.code === "KeyD") {
    if (e.repeat || command(e.code === "Space" ? "pull" : "release")) return;
  }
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
    if (command(target.id)) return;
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
  if (e.pointerId === finger)
    drag = clamp(((e.clientX - origin) * save.sens) / 75);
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
let mutual = false;
function spawn() {
  mutual = false;
  kites = [mode === "daily" ? new Kite() : new Kite(0, save.shape, save.grade)];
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
  ui.className = save.left ? "hud left" : "hud";
  ui.innerHTML =
    '<nav><span class="badge instruments"><b id="windArrow">↑</b><span id="stats"></span></span><span class="badge" id="meters">' +
    L("તાણ", "Tension") +
    ' <meter id="tension" max="3.1" high="2.6" optimum="1"></meter> ' +
    L("ઘસારો", "Wear") +
    ' <meter id="wear" high=".65" optimum=".1"></meter></span><div>' +
    btn("view", ["1×", "2×", "360°"][view]) +
    " " +
    btn("center", "◎") +
    " " +
    btn("pause", "II") +
    "</div></nav><aside></aside><strong hidden></strong>" +
    btn("skip", L("છોડો", "Skip")) +
    "<footer>" +
    btn("release", L("ઢીલ", "Release")) +
    '<div class="spin">' +
    btn("ccw", "↶") +
    btn("cw", "↷") +
    "</div>" +
    btn("pull", L("ખેંચ", "Pull"), true) +
    "</footer>" +
    '<div id="forecast"></div>';
  el("skip").hidden = true;
  ui.classList.toggle("drill", mode === "lesson");
  el("view").title = L("કેમેરા", "Camera (V)");
  el("center").title = L("ફરી ગોઠવો", "Calibrate (C)");
  el("ccw").title = L("ડાબે ફેરવો", "Spin left (Q)");
  el("cw").title = L("જમણે ફેરવો", "Spin right (E)");
  el("pause").title = L("વિરામ", "Pause (Esc)");
}
function start() {
  unlock();
  view = 0;
  time = cuts = lost = used = 0;
  run = new Run(mode === "daily" ? today.gate : 0);
  record = new Recording();
  lesson = new Lesson(lesson.id);
  acc = 0;
  reason = "";
  spawn();
  record.capture(0, kites, undefined, course() ? run.next : undefined);
  hud();
  document.body.className =
    daylight() === 8 ? "night" : daylight() >= 5 ? "sunset" : "";
}
function pause() {
  paused = true;
  reset();
  panel(
    "<h2>" +
      L("વિરામ", "Paused") +
      "</h2>" +
      (mode === "practice" ? btn("finish", L("પૂરું કરો", "Finish")) : "") +
      btn("resume", L("ચાલુ રાખો", "Resume"), true) +
      btn("start", L("ફરી રમો", "Restart")),
  );
}
window.onblur = () => {
  if (kites.length && !paused) pause();
};
let record = new Recording(),
  playing = false,
  position = 0,
  rate = 0.5,
  results = "";
function review() {
  results = ui.innerHTML;
  ui.className = "replay";
  position = 0;
  playing = true;
  ui.innerHTML =
    '<nav><span id="playStats" class="badge"></span>' +
    btn("done", L("પાછા", "Back")) +
    "</nav><section>" +
    btn("toggle", "Ⅱ") +
    '<input type="range" id="seek" min="0" max="' +
    (record.frames.length - 1) +
    '" value="0">' +
    btn("rate", rate + "×") +
    "</section>";
}
function report(win: boolean) {
  const a = kites[0];
  const labels = save.en
    ? [
        "Hold",
        "Pull",
        "Release",
        "Contact",
        "High tension",
        "Line lost",
        "Rival down",
      ]
    : ["રોકો", "ખેંચ", "ઢીલ", "પેંચ", "વધુ તાણ", "દોરી તૂટી", "હરીફ કપાયો"];
  const tip = win
    ? ""
    : a.strain >= 1
      ? L(
          "ઝટકામાં ખેંચો અને તાણ ઘટવા દો.",
          "Use shorter pulls. Let tension fall between bursts.",
        )
      : a.p.y <= 0
        ? L("નાક સીધું કરો, પછી ખેંચો.", "Return upright before pulling.")
        : level === 7
          ? L("પક્ષી દેખાય ત્યારે દિશા બદલો.", "Turn away at the bird warning.")
          : level === 9
            ? L("પેંચ થતાં જ ખેંચો.", "Pull as soon as contact begins.")
            : L(
                "પેંચમાં દોરી ચલાવતા રહો.",
                "Keep the reel moving during contact.",
              );
  const stats = [
    [L("સમય", "Duration"), time.toFixed(1) + " s"],
    [L("ઉંચાઈ", "Peak altitude"), Math.floor(run.peak) + " m"],
    [L("તાણ", "Peak tension"), record.peak.toFixed(2)],
    [L("દોરી", "Line out"), Math.round(a.length) + " m"],
    [labels[1], record.pull.toFixed(1) + " s"],
    [labels[2], record.release.toFixed(1) + " s"],
    [labels[3], record.contact.toFixed(1) + " s"],
    [L("પેંચ", "Crossings"), record.crossings],
    [L("કાપ્યા", "Cuts"), cuts],
    [L("તૂટી", "Self-snaps"), record.snaps],
  ];
  return (
    (tip ? "<p>" + tip + "</p>" : "") +
    btn("review", L("ફરી જુઓ", "Replay")) +
    "<details><summary>" +
    L("વિગતો", "Match details") +
    '</summary><div class="numbers">' +
    stats
      .map(([name, val]) => "<span>" + name + " <b>" + val + "</b></span>")
      .join("") +
    "</div>" +
    record.events
      .map((e) => "<div>" + e.t.toFixed(1) + " s · " + labels[e.id] + "</div>")
      .join("") +
    "</details>"
  );
}
function end(win: boolean) {
  paused = true;
  if (mode === "lesson") {
    if (win && !save.lessons.includes(lesson.id)) {
      save.lessons.push(lesson.id);
      persist();
    }
    panel(
      "<h2>" +
        (win ? L("શાબાશ!", "Lesson complete") : reason) +
        "</h2><p>" +
        lessons[lesson.id][save.en ? 2 : 3] +
        "</p>" +
        btn("start", L("ફરી રમો", "Retry")) +
        (win && lesson.id < 7 ? btn("more", L("આગળ", "Next"), true) : "") +
        btn("school", L("પાઠ", "Lessons")),
    );
    return;
  }
  if (mode === "duel" || mode === "campaign") {
    save.career[win ? "wins" : "losses"]++;
    save.career.streak = win ? save.career.streak + 1 : 0;
    save.career.cuts += cuts;
    persist();
  }
  if (mode !== "campaign") {
    if (mode === "daily")
      save.daily = {
        day: today.day,
        best: Math.max(
          run.score,
          save.daily?.day === today.day ? save.daily.best : 0,
        ),
      };
    if (mode === "survival" || mode === "sprint")
      save[mode] = Math.max(cuts, save[mode]);
    const reward =
      mode === "survival" || mode === "sprint"
        ? Math.min(cuts * 10, 100)
        : mode === "daily"
          ? win
            ? 50
            : 0
          : mode === "rings"
            ? Math.min(100, run.score * 5)
            : mode === "duel" && win
              ? 25
              : 0;
    save.coins += reward;
    if (mode === "rings") save.best = Math.max(save.best, run.score);
    save.maxHeight = Math.max(save.maxHeight, Math.floor(run.peak));
    if (win && mode === "duel") save.duels++;
    persist();
    panel(
      "<h2>" +
        (win
          ? mode === "practice"
            ? L("ઉડાન પૂરી", "Flight complete")
            : mode === "rings"
              ? L("સમય પૂરો", "Time up")
              : L("તમે જીત્યા!", "You won!")
          : reason) +
        "</h2><p>" +
        (course()
          ? "◎ " + run.score + " · "
          : mode === "survival" || mode === "sprint"
            ? "⚔ " + cuts + " · "
            : "") +
        Math.floor(time) +
        " s · ↑ " +
        Math.floor(run.peak) +
        " m · ↻ " +
        run.turns +
        "</p>" +
        (reward ? "<p>+ 🪙 " + reward + "</p>" : "") +
        report(win) +
        btn("start", L("ફરી રમો", "Again"), true) +
        btn("arcade", L("મુક્ત રમત", "Arcade")),
    );
    return;
  }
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
      report(win) +
      btn("start", L("ફરી રમો", "Again")) +
      (win && level < 10 ? btn("next", L("આગળ", "Next"), true) : ""),
  );
}
ui.onclick = async (e) => {
  const id = (e.target as HTMLElement).closest("button")?.id || "";
  if (id === "skip" && freeze > 0) {
    freeze = dt;
    return;
  }
  if (id === "review") {
    review();
    return;
  }
  if (id === "done") {
    ui.className = "";
    ui.innerHTML = results;
    playing = false;
    return;
  }
  if (id === "toggle" && ui.className === "replay") {
    if (position >= record.frames.length - 1) position = 0;
    playing = !playing;
    return;
  }
  if (id === "rate") {
    rate = rate === 1 ? 0.5 : 1;
    el(id).textContent = rate + "×";
    return;
  }
  if (/^lesson[0-7]$/.test(id) || id === "more") {
    lesson = new Lesson(id === "more" ? lesson.id + 1 : +id.slice(-1));
    level = lesson.id >= 4 && lesson.id <= 6 ? 2 : 1;
    briefing();
    return;
  }
  if (id === "shop") preview = save.design;
  if (/^fabric[0-5]$/.test(id)) {
    preview = +id.slice(-1);
    shop();
    return;
  }
  if (id === "equip") {
    if (!save.designs.includes(preview)) {
      const price = preview === 5 ? 100 : 40;
      if (save.coins < price) return;
      save.coins -= price;
      save.designs.push(preview);
    }
    save.design = preview;
    persist();
    shop();
    return;
  }
  if (/^sky[0-2]$/.test(id) || /^wind[0-2]$/.test(id)) {
    const i = Number(id.slice(-1));
    if (id.startsWith("sky")) save.sky = [1, 5, 8][i];
    else save.weather = i + 1;
    persist();
    arcade();
    return;
  }
  if (
    id === "practice" ||
    id === "rings" ||
    id === "duel" ||
    id === "daily" ||
    id === "survival" ||
    id === "sprint"
  ) {
    mode = id;
    level = id === "duel" || id === "sprint" || id === "survival" ? 2 : 1;
    intro();
    return;
  }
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
  if (id === "classic") {
    const next = save.classic ? 2 : save.stable ? 0 : 1;
    save.classic = next === 1;
    save.stable = next === 2;
    persist();
    settings();
    return;
  }
  if (["low", "lang", "left", "reduced", "vibration", "toggle"].includes(id)) {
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
    zero = angle;
    if (el(id))
      el(id).textContent = tilt
        ? L("ફોન સમતલ રાખો", "Hold level")
        : L("સ્પર્શથી રમો", "Use touch");
    setTimeout(() => {
      if (tilt && !sensorReady && el("tilt"))
        el("tilt").textContent = L("સ્પર્શથી રમો", "Use touch");
    }, 1600);
  }
  const actions: Record<string, () => void> = {
    home,
    map,
    school,
    arcade,
    finish: () => end(true),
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
  record.capture(time, kites, hit, course() ? run.next : undefined);
  if (view === 2) orbit += dt * 0.48;
  if (freeze) {
    for (const k of kites) if (k.dead) k.step(breezeAt(time), 0, 0);
    if ((freeze -= dt) <= 0) {
      if (mutual) {
        spawn();
        return;
      }
      if (mode === "lesson") end(false);
      else if (mode === "survival") {
        if (kites[0].dead) end(false);
        else {
          kites[1] = new Kite(cuts % 2 ? -1 : 1);
          engaged[1] = 0;
          freeze = 0;
          hit = undefined;
          reset();
        }
      } else if (mode === "sprint") {
        if (cuts >= 3) end(true);
        else spawn();
      } else if (mode !== "campaign") end(cuts > 0);
      else if (cuts >= goals[level] && level > 1) end(true);
      else if (lost >= (level === 10 ? 2 : 3) || level === 1) end(false);
      else spawn();
    }
    return;
  }
  time += dt;
  if (mode === "sprint" && time >= 45) {
    reason = L("સમય પૂરો", "Time up");
    return end(false);
  }
  if (mode === "daily" && time >= 60) {
    reason = L("સમય પૂરો", "Time up");
    return end(run.score >= today.goal);
  }
  if (mode === "rings" && time >= 60) return end(true);
  if (mode === "campaign" && level === 1 && time >= 30) return end(true);
  if (level === 9 && time >= 180) {
    reason = L("સમય પૂરો", "Time up");
    return end(false);
  }
  const a = kites[0],
    w = breezeAt(time);
  let pad: Gamepad | null | undefined;
  try {
    pad = navigator.getGamepads?.()[0];
  } catch {
    pad = null;
  }
  const axis = pad?.axes[0] || 0;
  const raw =
    Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft")) ||
    drag ||
    (Math.abs(axis) > 0.15 ? axis : 0) ||
    (tilt ? tiltInput(angle, zero, save.zone, save.sens) : 0);
  const steer = (steering = filtered(
    steering,
    raw,
    save.smoothing,
    save.stable,
  ));
  swipe -= dt;
  buffer -= dt;
  const h = [...holds.values(), latch, buffer > 0 ? bufferCommand : ""];
  const action =
    swipe > 0 ||
    keys.has("Space") ||
    h.includes("pull") ||
    pad?.buttons[7]?.pressed
      ? 1
      : keys.has("KeyD") || h.includes("release") || pad?.buttons[6]?.pressed
        ? -1
        : 0;
  if (action) {
    used |= action > 0 ? 1 : 2;
    lastAction = action;
  }
  const turn =
    Number(pad?.buttons[5]?.pressed || keys.has("KeyE") || h.includes("cw")) -
    Number(pad?.buttons[4]?.pressed || keys.has("KeyQ") || h.includes("ccw"));
  a.step(w, steer, action, mode !== "lesson" && save.classic, turn);
  run.peak = Math.max(run.peak, a.peak);
  run.turns = a.turns;
  if (course() && run.check(a.p, time)) {
    save.vibration && navigator.vibrate?.(18);
    const ding = audio.createOscillator(),
      amp = audio.createGain();
    ding.frequency.value = 640 + Math.min(8, run.streak) * 60;
    amp.gain.value = 0.11 * save.volume;
    amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.28);
    ding.connect(amp).connect(audio.destination);
    ding.start();
    ding.stop(audio.currentTime + 0.29);
  }
  const previous = hit;
  hit = undefined;
  for (let i = 1; i < kites.length; i++) {
    const b = kites[i];
    if (mode === "duel" || mode === "survival" || mode === "sprint")
      b.step(
        w,
        ...duelPilot(
          mode === "duel" ? save.rival : wave(cuts),
          b,
          a,
          time,
          engaged[i],
          w,
        ),
      );
    else b.step(w, ...pilot(b, a, time, level, engaged[i]));
    const point = contact(a, b);
    engaged[i] = point ? engaged[i] + dt : 0;
    if (point) hit = point;
  }
  if (mode === "lesson" && lesson.tick(a, w, steer, !!hit)) return end(true);
  if (hit && !previous) save.vibration && navigator.vibrate?.(24);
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
    record.note(time, k === a ? 5 : 6);
    if (k === a && k.strain >= 1) record.snaps++;
    k.dead = 0.001;
    freeze = 1.65;
    sound(true);
    save.vibration && navigator.vibrate?.(90);
    if (k === a && k.wear >= 1 && kites.slice(1).some((b) => b.wear >= 1)) {
      for (const b of kites.slice(1)) if (b.wear >= 1) b.dead = 0.001;
      reason = L("બંને કપાયા · ફરી પેંચ", "Mutual cut · re-fly");
      mutual = true;
      break;
    }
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
  if (ui.className === "replay") {
    const max = record.frames.length - 1;
    if (playing)
      position = Math.min(
        max,
        position + Math.max(0, now - then) * 0.03 * rate,
      );
    if (position >= max) playing = false;
    const snap = record.frames[Math.floor(position)];
    const k = snap.kites[0];
    (el("seek") as HTMLInputElement).value = String(position);
    el("toggle").textContent = playing ? "II" : "▶";
    el("playStats").textContent =
      snap.t.toFixed(1) +
      " s · " +
      L("ઘસારો", "Wear") +
      " " +
      Math.min(100, Math.round(k.wear * 100)) +
      "% · " +
      (k.action > 0
        ? L("ખેંચ", "Pull")
        : k.action < 0
          ? L("ઢીલ", "Release")
          : L("રોકો", "Hold"));
    draw(
      snap.kites,
      snap.t,
      level,
      snap.contact,
      0,
      0,
      save.design,
      daylight(),
      snap.gate,
      save.reduced,
      breezeAt(snap.t),
      breezeAt(snap.t + 2),
    );
    then = now;
    requestAnimationFrame(frame);
    return;
  }
  const active = kites.length && !paused;
  if (audio && !active) breeze.gain.value = 0;
  if (audio) gain.gain.value = active ? 0.025 * save.volume : 0;
  if (active) {
    acc +=
      Math.min(0.1, (now - then) / 1000) *
      (freeze > 1.38 && !save.reduced ? 0.4 : 1);
    while (acc >= dt && !paused) {
      step();
      acc -= dt;
    }
    if (!paused) {
      const a = kites[0],
        w = breezeAt(time);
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
        w.length().toFixed(1) +
        " m/s · " +
        Math.round(a.length) +
        " m · ◆ " +
        (mode === "sprint"
          ? "∞"
          : (mode !== "campaign" ? 1 : level === 10 ? 2 : level === 1 ? 1 : 3) -
            lost);
      const ahead = breezeAt(time + 2);
      el("windArrow").style.transform =
        "rotate(" + Math.atan2(w.x, -w.z) + "rad)";
      const meter = el("tension") as HTMLMeterElement;
      meter.max = a.grade === 1 ? 2.5 : 3.1;
      meter.high = meter.max * 0.88;
      meter.value = a.tension;
      (el("wear") as HTMLMeterElement).value = a.wear;
      const forecast = el("forecast");
      forecast.hidden = !(
        ahead.length() > w.length() + 1.45 || ahead.x * w.x < -0.85
      );
      forecast.textContent =
        (ahead.x > 0 ? "↗ " : "↖ ") + ahead.length().toFixed(1) + " m/s · +2 s";
      for (const [id, key] of [
        ["ccw", "KeyQ"],
        ["cw", "KeyE"],
        ["pull", "Space"],
        ["release", "KeyD"],
      ]) {
        el(id).classList.toggle(
          "held",
          latch === id ||
            Array.from(holds.values()).includes(id) ||
            keys.has(key),
        );
      }
      ui.querySelector("aside")!.textContent =
        mode === "lesson"
          ? lessons[lesson.id][save.en ? 2 : 3] +
            " · " +
            Math.round(lesson.progress * 100) +
            "%"
          : mode === "survival"
            ? rivals[wave(cuts)][save.en ? 0 : 1] + " · ⚔ " + cuts
            : mode === "sprint"
              ? Math.ceil(45 - time) + " s · " + cuts + " / 3"
              : mode === "practice"
                ? Math.floor(time) +
                  " s · ↑ " +
                  Math.round(a.p.y) +
                  " m · ↻ " +
                  a.turns
                : course()
                  ? Math.ceil(60 - time) +
                    " s · ◎ " +
                    run.score +
                    (mode === "daily" ? "/" + today.goal : "") +
                    " · " +
                    (run.next.x > a.p.x ? "→" : "←") +
                    " " +
                    Math.ceil(a.p.distanceTo(run.next)) +
                    " m"
                  : level === 1
                    ? Math.ceil(30 - time) + " s"
                    : cuts +
                      " / " +
                      goals[level] +
                      (level === 9 ? " · " + Math.ceil(180 - time) + " s" : "");
      el("skip").hidden = freeze <= 0;
      const msg = ui.querySelector("strong")!;
      const dodge = level === 7 && birdPos(time + 0.55).distanceTo(a.p) < 6;
      const limit = a.length > 62 || a.length < 15;
      msg.hidden =
        !limit &&
        a.wear < 0.75 &&
        !dodge &&
        !freeze &&
        !hit &&
        !a.strain &&
        !a.stalled;
      msg.textContent = freeze
        ? reason
        : limit && !hit
          ? a.length > 62
            ? L("દોરી ઓછી · ખેંચો", "Low reserve · pull")
            : L("ઢીલ આપો", "Too close · release")
          : a.wear >= 0.75 && !hit
            ? L("દોરી નબળી", "Line worn")
            : dodge
              ? L("પક્ષી બચાવો!", "Bird ahead!")
              : hit
                ? L("પેંચ!", "Contact!") +
                  " " +
                  Math.min(
                    100,
                    Math.floor(
                      Math.max(
                        ...kites
                          .slice(1)
                          .map((k, i) => (engaged[i + 1] ? k.wear : 0)),
                      ) * 100,
                    ),
                  ) +
                  "%"
                : a.strain
                  ? L("તાણ ઘટાડો", "Ease off")
                  : L("લિફ્ટ ઓછી", "Stall");
    }
  }
  then = now;
  draw(
    kites,
    kites.length ? time : save.reduced ? 0 : now * 0.001,
    level,
    hit,
    view,
    orbit,
    ui.className === "shop" ? preview : save.design,
    daylight(),
    course() && kites.length ? run.next : undefined,
    save.reduced,
    kites.length ? breezeAt(time) : undefined,
    kites.length ? breezeAt(time + 2) : undefined,
    paused ? 1 : clamp(acc / dt, 0, 1),
  );
  requestAnimationFrame(frame);
}
window.onresize = () => resize(save.low);
resize(save.low);
home();
requestAnimationFrame(frame);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  void navigator.serviceWorker.register("/sw.js");
