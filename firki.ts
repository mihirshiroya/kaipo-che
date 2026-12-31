import * as T from "three";
import type { Kite } from "./flight";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

function winding() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#b4201d";
  c.fillRect(0, 0, 1024, 512);
  for (let j = -12; j < 540; j += 2) {
    c.strokeStyle = ["#ff6732", "#811c15", "#ffedc3", "#dd3916"][
      Math.abs(j / 2) % 4
    ];
    c.globalAlpha = 0.22 + 0.26 * Math.cos(j * 0.13) ** 2;
    c.beginPath();
    c.moveTo(0, j);
    c.lineTo(1024, j + (j % 10) * 2);
    c.stroke();
  }
  for (let j = 0; j < 6; j++) {
    c.fillStyle = "#ffe894";
    c.globalAlpha = 0.88;
    c.fillRect(0, 25 + j * 90, 1024, 4);
  }
  const gradient = c.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, "#2a0800bb");
  gradient.addColorStop(0.22, "#a5110000");
  gradient.addColorStop(0.79, "#a5110000");
  gradient.addColorStop(1, "#2a0800bb");
  c.fillStyle = gradient;
  c.fillRect(0, 0, 1024, 512);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
const V = T.Vector3;
export function firki(cam: T.Camera) {
  const holder = new T.Group(),
    spool = new T.Group();
  cam.add(holder);
  holder.add(spool);
  const cylinder = (r: number, len: number, x: number, color: number) => {
    const m = new T.Mesh(
      new T.CylinderGeometry(r, r, len, 40),
      new T.MeshStandardMaterial({ color, roughness: 0.52 }),
    );
    m.rotation.z = Math.PI / 2;
    m.position.x = x;
    spool.add(m);
    return m;
  };
  cylinder(0.024, 0.72, 0, 0x653423);
  const fibre = cylinder(0.093, 0.31, 0, 0xffffff);
  fibre.material.map = winding();
  for (const s of [-1, 1]) {
    cylinder(0.133, 0.017, 0.163 * s, 0x853910);
    cylinder(0.134, 0.009, 0.165 * s, 0xffae27);
    cylinder(0.119, 0.004, 0.174 * s, 0xe29a3a);
    cylinder(0.059, 0.012, 0.18 * s, 0x803119);
    cylinder(0.039, 0.023, 0.19 * s, 0xffcd64);
    cylinder(0.03, 0.024, 0.35 * s, 0xcf711c);
    for (let j = 0; j < 10; j++) {
      const peg = cylinder(0.008, 0.005, 0.178 * s, 0x712d09);
      peg.position.y = 0.094 * Math.cos(0.6283 * j);
      peg.position.z = 0.094 * Math.sin(0.6283 * j);
    }
  }
  // Batch the wooden cheeks and pegs into one draw call.
  const parts: T.BufferGeometry[] = [];
  function piece(
    g: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    rx = 0,
    rz = 0,
  ) {
    const mesh = g.index ? g.toNonIndexed() : g;
    mesh.rotateX(rx).rotateZ(rz).translate(x, y, z);
    const colors = new Float32Array(mesh.attributes.position.count * 3);
    const color = new T.Color(c);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    mesh.setAttribute("color", new T.BufferAttribute(colors, 3));
    parts.push(mesh);
  }
  for (const item of [...spool.children]) {
    if (item === fibre) continue;
    const m = item as T.Mesh<T.CylinderGeometry, T.MeshStandardMaterial>;
    piece(
      m.geometry,
      m.material.color.getHex(),
      m.position.x,
      m.position.y,
      m.position.z,
      0,
      m.rotation.z,
    );
    spool.remove(item);
  }
  spool.add(
    new T.Mesh(
      mergeGeometries(parts),
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.56 }),
    ),
  );
  parts.length = 0;
  const oval = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    rx = 0,
    rz = 0,
  ) =>
    piece(new T.SphereGeometry(1, 14, 10).scale(w, h, d), c, x, y, z, rx, rz);
  for (const s of [-1, 1]) {
    const skin = 0xad5934;
    const x = s * 0.273;
    oval(x, -0.039, -0.012, 0.071, 0.073, 0.047, skin, -0.34, s * 0.08);
    piece(
      new T.CylinderGeometry(0.052, 0.077, 0.3, 18),
      skin,
      s * 0.346,
      -0.206,
      0,
      0,
      s * 0.44,
    );
    piece(
      new T.CylinderGeometry(0.075, 0.084, 0.18, 20),
      0x115468,
      s * 0.389,
      -0.28,
      0,
      0,
      s * 0.44,
    );
    for (let i = 0; i < 4; i++) {
      const dist = 0.133 + i * 0.009;
      piece(
        new T.CylinderGeometry(0.065, 0.065, 0.008, 24),
        [0xe64c18, 0xffbc43, 0xa71811, 0xe64c18][i],
        s * (0.25 + dist * 0.47),
        -dist,
        0,
        0,
        s * 0.44,
      );
    }
    for (let i = 0; i < 4; i++) {
      const fx = s * (0.225 + 0.032 * i);
      const lift = 0.012 - Math.abs(i - 1) * 0.005;
      oval(fx, lift - 0.014, -0.03, 0.018, 0.048, 0.022, skin, -0.35);
      oval(fx, lift + 0.012, 0, 0.018, 0.022, 0.04, 0xbd653d, 0.22);
      oval(fx, lift - 0.006, 0.031, 0.017, 0.031, 0.017, 0xc26b43, -0.28);
      oval(fx, lift - 0.019, 0.045, 0.011, 0.013, 0.004, 0xdd956e, -0.27);
    }
    oval(
      s * 0.239,
      -0.026,
      0.053,
      0.027,
      0.058,
      0.025,
      0xbd643c,
      0.15,
      -s * 0.62,
    );
    oval(
      s * 0.222,
      0.001,
      0.068,
      0.015,
      0.019,
      0.008,
      0xe4a37d,
      0.23,
      -s * 0.57,
    );
  }
  holder.add(
    new T.Mesh(
      mergeGeometries(parts),
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }),
    ),
  );
  holder.position.set(0, -0.337, -0.89);
  return (k: Kite, t: number) => {
    holder.position.y = -0.337 + 0.009 * Math.sin(t * 2.6) + k.pitch * 0.073;
    holder.position.x = 0.026 * Math.sin(k.heading);
    holder.rotation.set(
      -0.11,
      0.22 + k.bank * 0.18,
      0.1 + Math.sin(t * 1.7) * 0.025 - 0.09 * Math.sin(k.heading),
    );
    spool.rotation.x = k.length * 6;
    fibre.scale.x = fibre.scale.z = 1.08 - k.length * 0.0023;
  };
}
