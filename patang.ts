import * as T from "three";
import type { Kite } from "./flight";
const V = T.Vector3;
export const fabrics = [
  ["#e32914", "#ffb808", "#86111b"],
  ["#043999", "#4ee3e9", "#0b1a48"],
  ["#ac1169", "#fba130", "#601351"],
  ["#04776e", "#94f1bf", "#003846"],
  ["#472376", "#fc8acb", "#170c46"],
  ["#192738", "#ffb823", "#060d18"],
];
function paper(index: number) {
  const [base, edge, shade] = fabrics[index];
  const surface = document.createElement("canvas");
  surface.width = surface.height = 768;
  const c = surface.getContext("2d")!;
  c.translate(384, 384);
  c.fillStyle = base;
  c.fillRect(-384, -384, 768, 768);
  c.fillStyle = shade;
  c.beginPath();
  c.moveTo(-380, 0);
  c.lineTo(380, 0);
  c.lineTo(0, 364);
  c.fill();
  c.fillStyle = edge;
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    for (const [y, size] of [
      [-155, 96],
      [210, 65],
      [172, 14],
    ]) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(384, y - 367);
      c.lineTo(384, y + size - 367);
      c.lineTo(0, y + size);
      c.fill();
    }
    c.restore();
  }
  c.strokeStyle = "#ffefaf";
  c.lineWidth = 5;
  for (const size of [355, 367]) {
    c.beginPath();
    c.moveTo(-size, 0);
    c.lineTo(0, -size);
    c.lineTo(size, 0);
    c.lineTo(0, size);
    c.closePath();
    c.stroke();
  }
  c.save();
  c.translate(0, -61);
  const petals = [24, 8, 18, 12, 6, 16][index];
  for (let i = 0; i < petals; i++) {
    c.rotate((Math.PI * 2) / petals);
    c.beginPath();
    c.moveTo(-240 / petals, -61);
    c.quadraticCurveTo(-15, -96, 0, -(i % 2 ? 136 : 171));
    c.quadraticCurveTo(15, -96, 240 / petals, -61);
    c.fillStyle = i % 2 ? "#fff1bc" : edge;
    c.fill();
  }
  for (const [i, r] of [81, 70, 62].entries()) {
    c.fillStyle = [shade, "#ffefb3", edge][i];
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
  // Fibres, fold shadows, and glued paper seams
  let seed = 553;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 12000; i++) {
    c.fillStyle = i % 2 ? "#fff5b31d" : "#3f132011";
    c.fillRect(random() * 768 - 384, random() * 768 - 384, random() * 6, 1);
  }
  for (let i = 0; i < 80; i++) {
    c.beginPath();
    c.moveTo(0, random() * 580 - 290);
    c.lineTo(i % 2 ? -360 : 360, random() * 220 - 110);
    c.lineWidth = random() * 2;
    c.strokeStyle = i % 2 ? "#ffffff18" : "#5311171a";
    c.stroke();
  }
  c.fillStyle = "#ffedb52f";
  c.fillRect(-8, -384, 16, 768);
  const map = new T.CanvasTexture(surface);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
const prints = new Map<number, T.CanvasTexture>();
function print(i: number) {
  if (!prints.has(i)) prints.set(i, paper(i));
  return prints.get(i)!;
}

export function patang(index: number) {
  const frame = new T.Group();
  const skin = new T.PlaneGeometry(2, 2, 32, 32);
  const position = skin.attributes.position;
  const depth = (x: number, y: number) =>
    0.17 * (1 - y * y) - 0.32 * x * x - 0.045 * Math.abs(x);
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i),
      v = position.getY(i),
      x = (u - v) * 0.5,
      y = (u + v) * 0.5;
    position.setXYZ(
      i,
      x,
      y * 1.08,
      depth(x, y) + 0.009 * Math.sin(y * 42 + x * 15) * Math.abs(x),
    );
    skin.attributes.uv.setXY(i, 0.5 + x * 0.5, 0.5 + y * 0.5);
  }
  skin.computeVertexNormals();
  const material = new T.MeshLambertMaterial({
    map: print(index),
    emissiveMap: print(index),
    emissive: 0xffffff,
    emissiveIntensity: 0.21,
    side: T.DoubleSide,
  });
  const body = new T.Mesh(skin, material);
  frame.add(body);
  function rib(points: T.Vector3[], color: number, r: number) {
    const tube = new T.TubeGeometry(new T.CatmullRomCurve3(points), 32, r, 5);
    frame.add(new T.Mesh(tube, new T.MeshLambertMaterial({ color })));
  }
  const samples = Array.from({ length: 33 }, (_, i) => i / 16 - 1);
  rib(
    samples.map((y) => new V(0, y * 1.08, depth(0, y) + 0.012)),
    0xb56726,
    0.009,
  );
  rib(
    samples.map((x) => {
      const y = 0.46 * (1 - x * x);
      return new V(x, y * 1.08, depth(x, y) + 0.018);
    }),
    0x824716,
    0.007,
  );
  rib(
    [new V(0, 0.48, 0.16), new V(0, 0, 0.52), new V(0, -0.61, 0.13)],
    0xefe2ba,
    0.003,
  );
  const tails = [-1, 0, 1].map((s) => {
    const geo = new T.PlaneGeometry(1, 1, 1, 22);
    geo.translate(0, -0.5, 0);
    const strip = new T.Mesh(
      geo,
      new T.MeshLambertMaterial({
        color: s ? 0xffb91f : 0xcc2917,
        side: T.DoubleSide,
      }),
    );
    strip.frustumCulled = false;
    frame.add(strip);
    return strip;
  });
  const knot = new T.ConeGeometry(0.265, 0.32, 3);
  const tip = new T.Mesh(
    knot,
    new T.MeshLambertMaterial({ color: 0xfdb126, side: T.DoubleSide }),
  );
  tip.position.y = -1.11;
  tip.scale.z = 0.23;
  frame.add(tip);
  function animate(t: number, k?: Kite, design = index) {
    if (design !== index) {
      index = design;
      material.map = material.emissiveMap = print(index);
    }
    const air = k?.airspeed ?? 9;
    const flex = 0.92 + 0.016 * air + 0.06 * Math.sin(t * 8);
    body.scale.z = flex;
    material.emissiveIntensity = 0.25 + Math.min(0.35, air * 0.013);
    tails.forEach((tail, j) => {
      const p = tail.geometry.attributes.position;
      const s = j - 1;
      for (let i = 0; i < p.count; i++) {
        const u = Math.floor(i / 2) / 22;
        const wave = t * 5 - u * 7 + s * 0.47;
        const dx =
          0.21 * s + u * (0.17 * Math.sin(wave) - 0.085 * (k?.spin ?? -1));
        const width = ((i % 2) - 0.5) * (0.065 - 0.04 * u);
        p.setXYZ(
          i,
          dx + width,
          -1.21 - u * (s ? 0.83 : 1.14),
          -0.1 * u + u * 0.12 * Math.cos(wave) + width * Math.sin(wave),
        );
      }
      p.needsUpdate = true;
      tail.geometry.computeVertexNormals();
    });
  }
  return { frame, animate };
}
