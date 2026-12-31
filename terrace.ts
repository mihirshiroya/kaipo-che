import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export function terrace(scene: T.Scene) {
  let seed = 8;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const parts: T.BufferGeometry[] = [],
    windows: T.BufferGeometry[] = [];
  function add(
    g: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    lit = false,
  ) {
    const geo = g.index ? g.toNonIndexed() : g;
    geo.translate(x, y, z);
    const rgb = new T.Color(c).multiplyScalar(0.85 + rnd() * 0.15);
    const colors = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    (lit ? windows : parts).push(geo);
  }
  function box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    lit = false,
  ) {
    add(new T.BoxGeometry(w, h, d), c, x, y, z, lit);
  }
  const cream = 0xffdda5,
    metal = 0x343542;
  // Rooftop rooms, drying saris, satellite dishes, garden pots and railings
  for (const [x, y, z] of [
    [-14, 0.3, -24],
    [17, 0.2, -25],
    [-4, -2, -18],
    [3, -1, -24],
    [27, 2, -32],
    [-23, 3, -32],
  ]) {
    const color = [0xe5905d, 0x65a39e, 0xd9b283][Math.floor(rnd() * 3)];
    box(color, x, y - 7, z, 8, 14, 6);
    box(cream, x, y, z, 8.4, 0.28, 6.3);
    box(color, x - 1.6, y + 1.42, z - 1, 3.7, 2.84, 3);
    box(cream, x - 1.6, y + 2.87, z - 1, 4.1, 0.18, 3.4);
    for (let j = 0; j < 3; j++) {
      box(
        metal,
        x - 2.75 + j * 1.1,
        y + 1.5,
        z + 0.51,
        0.86,
        1.56,
        0.11,
        rnd() > 0.45,
      );
      box(cream, x - 2.75 + j * 1.1, y + 1.5, z + 0.6, 0.04, 1.58, 0.04);
    }
    for (let i = 0; i < 8; i++) {
      const u = x - 3.5 + i;
      box(metal, u, y + 0.51, z + 3, 0.047, 1, 0.047);
      box(cream, u, y - 1.6, z + 3.06, 0.73, 1.95, 0.15);
      box(metal, u, y - 1.6, z + 3.15, 0.56, 1.8, 0.06, rnd() > 0.64);
    }
    for (let i = 0; i < 3; i++)
      box(metal, x, y + 0.49 + i * 0.26, z + 3, 8, 0.037, 0.044);
    box(metal, x + 2, y + 1.1, z, 0.046, 2.2, 0.046);
    box(metal, x + 0.5, y + 2.1, z, 3, 0.025, 0.03);
    for (let j = 0; j < 4; j++) {
      box(
        [0xc82d19, cream, 0x17697c, 0xf5ad14][j],
        x + 0.64 * j,
        y + 1.58,
        z,
        0.52,
        0.98,
        0.026,
      );
    }
    add(
      new T.SphereGeometry(0.62, 14, 8)
        .scale(1, 0.16, 1)
        .rotateX(-0.75)
        .rotateZ(0.5),
      0xefdecd,
      x - 1,
      y + 3.55,
      z,
    );
    box(metal, x - 1, y + 3.2, z, 0.052, 0.8, 0.052);
    for (let i = 0; i < 4; i++) {
      const u = x - 3.5 + rnd() * 7;
      add(
        new T.CylinderGeometry(0.22, 0.13, 0.4, 9),
        0xa74725,
        u,
        y + 0.31,
        z + 2.4,
      );
      for (let j = 0; j < 6; j++)
        add(
          new T.SphereGeometry(0.18, 5, 4)
            .scale(0.63, 2, 0.5)
            .rotateZ(rnd() * 2 - 1),
          0x407250,
          u,
          y + 0.67,
          z + 2.4,
        );
    }
  }
  // Towers and cupolas in the old town
  for (const x of [-37, -29, 42]) {
    const z = x < 0 ? -54 : -64;
    add(new T.CylinderGeometry(1.22, 1.75, 19, 12), 0xc2824d, x, 1, z);
    for (let j = 0; j < 4; j++) {
      const y = 2 + j * 2.67;
      add(new T.CylinderGeometry(1.87, 1.56, 0.48, 12), cream, x, y, z);
      for (let i = 0; i < 12; i++)
        box(
          0x693931,
          x + Math.cos(i * 0.524) * 1.49,
          y + 0.76,
          z + Math.sin(i * 0.524) * 1.49,
          0.42,
          1,
          0.38,
        );
    }
    add(new T.CylinderGeometry(1.94, 1.94, 0.36, 12), cream, x, 11.8, z);
    add(new T.SphereGeometry(1.42, 16, 10), 0xcda364, x, 12, z);
    add(new T.ConeGeometry(0.18, 2, 8), 0xf7c862, x, 14, z);
  }
  // More distant quarters behind the camera for orbit view
  for (let i = 0; i < 156; i++) {
    const x = rnd() * 170 - 85,
      z = rnd() * 98 + 10,
      y = rnd() * 10 - 5;
    box(
      [0xe8b095, 0xd29268, 0xdcc391, 0x83a9a3][i % 4],
      x,
      y - 11,
      z,
      8,
      22,
      7,
    );
    box(cream, x, y, z, 8.4, 0.32, 7.4);
    box(metal, x + 1, y + 0.73, z, 1.4, 1.46, 1.4);
  }
  const roads = document.createElement("canvas");
  roads.width = roads.height = 512;
  const ctx = roads.getContext("2d")!;
  ctx.fillStyle = "#796559";
  ctx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 4; x++)
    for (let y = 0; y < 4; y++) {
      ctx.fillStyle = ["#b68668", "#9d765e", "#b69172"][Math.floor(rnd() * 3)];
      ctx.fillRect(x * 128 + 8, y * 128 + 8, 106, 106);
      for (let j = 0; j < 9; j++) {
        ctx.fillStyle = "#484d35";
        ctx.beginPath();
        ctx.arc(
          x * 128 + 15 + rnd() * 77,
          y * 128 + 10 + rnd() * 90,
          3 + rnd() * 9,
          0,
          7,
        );
        ctx.fill();
      }
    }
  const map = new T.CanvasTexture(roads);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(6, 6);
  map.colorSpace = T.SRGBColorSpace;
  const ground = new T.Mesh(
    new T.PlaneGeometry(420, 420),
    new T.MeshLambertMaterial({ map }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -11;
  scene.add(ground);
  const wall = new T.Mesh(
    mergeGeometries(parts),
    new T.MeshLambertMaterial({ vertexColors: true }),
  );
  const light = new T.Mesh(
    mergeGeometries(windows),
    new T.MeshBasicMaterial({ color: metal }),
  );
  scene.add(wall, light);
  const lanterns = new T.InstancedMesh(
    new T.CylinderGeometry(0.39, 0.25, 0.86, 8),
    new T.MeshBasicMaterial({ color: 0xffb028, fog: false }),
    42,
  );
  scene.add(lanterns);
  const matrix = new T.Matrix4();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const c = canvas.getContext("2d")!;
  const gradient = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "#fff6aa");
  gradient.addColorStop(0.23, "#ff852264");
  gradient.addColorStop(1, "#ff6b0000");
  c.fillStyle = gradient;
  c.fillRect(0, 0, 64, 64);
  const points = new T.BufferGeometry();
  const centers = new T.BufferAttribute(
    new Float32Array(3 * lanterns.count),
    3,
  );
  points.setAttribute("position", centers);
  const glow = new T.Points(
    points,
    new T.PointsMaterial({
      size: 5,
      map: new T.CanvasTexture(canvas),
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      fog: false,
    }),
  );
  glow.frustumCulled = false;
  scene.add(glow);
  return (t: number, night: boolean, waterside: boolean) => {
    wall.visible = light.visible = !waterside;
    glow.visible = night;
    light.material.color.set(night ? 0xffb950 : metal);
    lanterns.visible = night;
    if (night) {
      for (let i = 0; i < lanterns.count; i++)
        lanterns.setMatrixAt(
          i,
          matrix.makeTranslation(
            38 * Math.sin(76 * i) + Math.sin(i + t),
            2 + ((i * 17 + t * 0.8) % 42),
            -44 - 13 * Math.cos(i),
          ),
        );
      for (let i = 0; i < lanterns.count; i++) {
        lanterns.getMatrixAt(i, matrix);
        centers.setXYZ(
          i,
          matrix.elements[12],
          matrix.elements[13],
          matrix.elements[14],
        );
      }
      centers.needsUpdate = true;
      lanterns.instanceMatrix.needsUpdate = true;
    }
  };
}
