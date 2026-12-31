import * as T from "three";
import { localAir } from "./flight";

export function pennant(
  scene: T.Scene,
  x: number,
  y: number,
  z: number,
  c: number,
) {
  const pole = new T.Mesh(
    new T.CylinderGeometry(0.037, 0.047, 4, 8),
    new T.MeshLambertMaterial({ color: 0x49352b }),
  );
  pole.position.set(x, y - 1.83, z);
  const flag = new T.Mesh(
    new T.PlaneGeometry(3, 1, 18, 3),
    new T.MeshLambertMaterial({
      color: c,
      emissive: c,
      emissiveIntensity: 0.14,
      side: T.DoubleSide,
    }),
  );
  flag.frustumCulled = false;
  flag.position.set(x, y, z);
  scene.add(flag, pole);
  return (time: number, wind: T.Vector3, visible = true) => {
    flag.visible = pole.visible = visible;
    if (!visible) return;
    const w = localAir(wind, flag.position),
      v = w.length();
    const attr = flag.geometry.attributes.position;
    for (let i = 0; i < attr.count; i++) {
      const u = (i % 19) / 18,
        row = Math.floor(i / 19) / 3;
      const flutter = Math.sin(u * 9 - time * 8 + x + row * 0.45) * u * 0.33;
      attr.setXYZ(
        i,
        u * w.x * 0.31 + flutter,
        -row * (1 - 0.77 * u) + flutter * 0.5 - (u * 2) / Math.max(1, v),
        u * w.z * 0.35,
      );
    }
    attr.needsUpdate = true;
    flag.geometry.computeVertexNormals();
  };
}
