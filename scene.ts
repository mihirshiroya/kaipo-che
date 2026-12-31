import { atmosphere } from "./atmosphere";
import { patang } from "./patang";
import { birdPos } from "./flight";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Kite, wind } from "./flight";
const V = T.Vector3,
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(58, 1, 0.04, 400);
const renderer = new T.WebGLRenderer({ alpha: true, antialias: false });
document.body.prepend(renderer.domElement);
export function resize(low: boolean) {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(low ? 0.72 : Math.min(devicePixelRatio, 1.65));
  renderer.setSize(innerWidth, innerHeight);
}
const sun = new T.DirectionalLight(0xffdfac, 2.25),
  ambient = new T.HemisphereLight(0xfff7ee, 0xc38b89, 1.75);
sun.position.set(-10, 7, 4);
scene.add(sun, ambient, cam);
scene.fog = new T.FogExp2(0xffdab0, 0.013);
let seed = 123;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function group(parent: T.Object3D = scene) {
  const g = new T.Group();
  parent.add(g);
  return g;
}
const town = group();
function solid(
  g: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  round = false,
) {
  const m = new T.Mesh(
    round ? new T.CylinderGeometry(0.5, 0.5, 1, 16) : new T.BoxGeometry(),
    new T.MeshLambertMaterial({ color: c }),
  );
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  g.add(m);
  return m;
}
const ink = 0x25354b,
  cream = 0xffe6bb,
  gold = 0xffb20c,
  red = 0xe02721;
for (let i = 0; i < 84; i++) {
  const x = rand() * 150 - 75,
    z = -15 - rand() * 82,
    y = rand() * 10 - 7;
  const c = [0xd67854, 0xffce86, 0x70b4b4, 0xf7aa84, 0xffe1be, 0xb76d61][i % 6];
  solid(town, c, x, y - 12, z, 8, 24, 7);
  solid(town, cream, x, y, z, 8.4, 0.27, 7.4);
  solid(town, c, x, y + 0.44, z + 3.4, 8, 0.78, 0.24);
  if (i % 2) {
    solid(town, ink, x + 1, y + 1, z, 1.5, 2, 1.5, true);
    for (let j = 0; j < 3; j++)
      solid(
        town,
        0x495362,
        x + 1,
        y + 0.35 + j * 0.6,
        z,
        1.58,
        0.1,
        1.58,
        true,
      );
  }
  if (i % 3 === 0) solid(town, ink, x - 2, y + 2, z, 0.06, 5, 0.06);
  for (let j = -1; j <= 1; j++)
    for (let f = 0; f < 3; f++) {
      solid(town, ink, x + j * 2.4, y - 1.6 - f * 3, z + 3.51, 1.25, 1.6, 0.1);
      solid(town, c, x + j * 2.4, y - 0.72 - f * 3, z + 3.78, 1.65, 0.15, 0.72);
    }
}
solid(town, 0xce7850, 0, -2.1, -1, 28, 1, 12);
solid(town, 0xc85b3c, 0, -1.25, -6, 28, 0.88, 0.42);
solid(town, 0xffc079, 0, -0.78, -6, 28, 0.13, 0.55);
const flags = group();
for (const x of [-6, 6]) {
  solid(flags, ink, x, 2, -6, 0.055, 7, 0.055);
  for (let j = 0; j < 3; j++) {
    const a = x + j * 0.6;
    solid(town, [red, gold, 0x288587][j], a, -0.09, -5, 0.4, 1, 0.26);
    solid(town, 0xa65b36, a, 0.6, -5, 0.33, 0.4, 0.34, true);
    solid(town, ink, a, 0.8, -5, 0.38, 0.16, 0.36, true);
  }
}
for (let i = 0; i < 48; i++) {
  const x = i / 4 - 6,
    y = 5.1 - 0.6 * (1 - (x * x) / 36);
  solid(flags, ink, x, y, -6, 0.27, 0.013, 0.012).rotation.z = x * 0.05;
  solid(
    flags,
    [gold, red, 0x03828c][i % 3],
    x,
    y - 0.13,
    -6,
    0.19,
    0.26,
    0.025,
  ).rotation.z = x * 0.05;
}
function batch(town: T.Group) {
  town.updateMatrixWorld();
  const geo = mergeGeometries(
    town.children.map((o) => {
      const m = o as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
      const g = m.geometry.toNonIndexed().applyMatrix4(o.matrixWorld);
      const colors = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3)
        m.material.color.toArray(colors, i);
      g.setAttribute("color", new T.BufferAttribute(colors, 3));
      return g;
    }),
  );

  town.clear();
  town.add(new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true })));
}
batch(town);
batch(flags);
function thread(g: T.Object3D, color: number) {
  const l = new T.Line(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({ color }),
  );
  g.add(l);
  return l;
}
const weather = atmosphere(scene);
const farShape = new T.BufferGeometry();
farShape.setAttribute(
  "position",
  new T.Float32BufferAttribute(
    [
      0, 1, 0, -1, 0, 0, 0, -1, 0, 0, 1, 0, 0, -1, 0, 1, 0, 0, 0, -1, 0, -0.28,
      -1.38, 0, 0.28, -1.38, 0,
    ],
    3,
  ),
);
const sky = Array.from({ length: 56 }, (_, i) => {
  const g = new T.Mesh(
    farShape,
    new T.MeshBasicMaterial({
      color: [red, ink, gold, 0x118cad, 0xeb3377][i % 5],
      side: T.DoubleSide,
    }),
  );
  g.position.set(rand() * 144 - 72, rand() * 60 + 3, -55 - rand() * 30);
  g.userData.home = g.position.clone();
  scene.add(g);
  g.scale.setScalar(0.27 + rand() * 0.79);
  return g;
});
const sails = [patang(0), patang(1), patang(2)];
const models = sails.map((s) => s.frame);
scene.add(...models);
const strings = models.map((_, i) => thread(scene, i ? ink : 0xfffaf0));
const spark = solid(scene, red, 0, 0, 0, 0.48, 0.43, 0.48, true);
const reel = group(cam);
for (const [x, w, h, c] of [
  [0, 0.62, 0.04, 0x753318],
  [0, 0.32, 0.18, red],
  [-0.17, 0.025, 0.27, gold],
  [0.17, 0.025, 0.27, gold],
]) {
  solid(reel, c, x, 0, 0, h, w, h, true).rotation.z = Math.PI / 2;
}
for (let i = 0; i < 8; i++)
  solid(
    reel,
    cream,
    i * 0.04 - 0.14,
    0,
    0,
    0.182,
    0.006,
    0.182,
    true,
  ).rotation.z = Math.PI / 2;
for (const s of [-1, 1]) {
  solid(
    cam,
    0xad5433,
    s * 0.31,
    -0.45,
    -0.82,
    0.13,
    0.29,
    0.14,
    true,
  ).rotation.z = s * 0.4;
  for (let j = 0; j < 4; j++)
    solid(
      cam,
      0xd88352,
      s * (0.22 + j * 0.022),
      -0.33,
      -0.82,
      0.026,
      0.09,
      0.072,
      true,
    );
}
reel.position.set(0, -0.315, -0.82);
reel.rotation.z = 0.08;
const hazard = group();
solid(hazard, ink, 0, 0, 0, 0.16, 37, 0.16);
for (let i = 0; i < 3; i++) solid(hazard, ink, 0, 18 - i, 0, 3, 0.12, 0.13);
hazard.position.set(6, 0, -22);
const bird = group();
for (const s of [-1, 1])
  solid(bird, ink, s * 0.53, 0, 0, 1.2, 0.11, 0.43).rotation.z = s * 0.35;
export function draw(ks: Kite[], t: number, level: number, hit?: T.Vector3) {
  const play = ks.length > 0,
    night = level === 8 && play;
  flags.visible = !play;
  ambient.intensity = night ? 0.68 : 1.42;
  sun.color.set(level >= 5 && play ? 0xff996a : 0xffe4b9);
  sun.position.set(9, 6, 4);
  ambient.color.set(night ? 0x99bfff : 0xdaecff);
  ambient.groundColor.set(0xe1a28b);
  sun.intensity = night ? 0.29 : 2.55;
  scene.fog!.color.set(night ? 0x394165 : 0xffdab0);
  cam.children.forEach((o) => (o.visible = play));
  hazard.visible = play && level === 4;
  bird.visible = play && level === 7;
  bird.position.copy(birdPos(t));
  const p = ks[0]?.p;
  cam.position.set(0, 0, play ? 2 : 0);
  cam.rotation.order = "YXZ";
  cam.rotation.x = play ? Math.atan2(p.y, 2 - p.z) * 0.67 : 0.185;
  cam.rotation.y = play ? -Math.atan2(p.x, 2 - p.z) * 0.8 : 0;
  const fallen = ks.find((k) => k.dead);
  cam.zoom = 1;
  if (fallen) {
    const weight = Math.sin(Math.min(1, fallen.dead / 1.65) * Math.PI);
    cam.rotation.x +=
      (Math.atan2(fallen.p.y, 2 - fallen.p.z) - cam.rotation.x) * weight;
    cam.rotation.y +=
      (-Math.atan2(fallen.p.x, 2 - fallen.p.z) - cam.rotation.y) * weight;
    cam.zoom += weight * 0.9;
  }
  cam.updateProjectionMatrix();
  reel.rotation.x = (ks[0]?.length || 0) * 6;
  spark.visible = !!hit && !ks.some((k) => k.dead);
  spark.scale.setScalar(
    0.27 + ks.reduce((v, k) => Math.max(k.wear, v), 0) * 0.63,
  );
  spark.material.emissive.set(0xff3200);
  spark.material.emissiveIntensity = 1 + Math.sin(t * 26) * 0.6;
  if (hit) spark.position.copy(hit);
  sky.forEach((g, i) => {
    g.rotation.z = Math.sin(t + i) * 0.52;
    g.position.y = g.userData.home.y + 1.4 * Math.sin(i + t * 0.67);
    g.position.x =
      g.userData.home.x + 3 * Math.sin(i + t * 0.31) + wind(t, level).x;
    g.visible = !play || level === 9 || i < 17;
  });
  models.forEach((g, i) => {
    const k = ks[i],
      line = strings[i];
    line.visible = g.visible = !!k || (!play && !i);
    if (!g.visible) return;
    sails[i].animate(t, k);
    if (k) {
      g.position.copy(k.p);
      g.scale.set(k.shape ? 2.35 : 1.82, 1.85, 1.9);
      g.rotation.set(
        k.dead ? k.dead * 3 : 0.53 + k.pitch + 0.025 * Math.sin(6 * t),
        k.bank,
        -k.heading + 0.07 * Math.sin(t * 5),
      );
      line.geometry.setFromPoints(k.line);
      const bridle = g.localToWorld(new V(0, 0, 0.52));
      line.geometry.attributes.position.setXYZ(
        32,
        bridle.x,
        bridle.y,
        bridle.z,
      );
    } else {
      g.position.set(
        cam.aspect < 1 ? 1 : 3 * cam.aspect,
        (cam.aspect < 1 ? 5.5 : 3.45) + 0.2 * Math.sin(t),
        -11,
      );
      g.scale.setScalar(Math.min(2.8, cam.aspect * 2));
      g.rotation.set(0.14, 0.23 * Math.sin(t), -0.42 + 0.09 * Math.sin(t));
      line.geometry.setFromPoints(
        new T.QuadraticBezierCurve3(
          g.localToWorld(new V(0, 0, 0.52)),
          new V(1, -2, -10),
          new V(-9, -5, -6),
        ).getPoints(32),
      );
    }
    line.frustumCulled = false;
  });
  weather(t, play ? level : 0, cam);
  renderer.render(scene, cam);
}
