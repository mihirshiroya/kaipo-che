import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

function scenery() {
  const pieces: T.BufferGeometry[] = [];
  function place(
    shape: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
  ) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    g.translate(x, y, z);
    const tint = new T.Color(c);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    pieces.push(g);
  }
  return {
    place,
    build: () =>
      new T.Mesh(
        mergeGeometries(pieces),
        new T.MeshLambertMaterial({ vertexColors: true }),
      ),
  };
}

export function arenas(scene: T.Scene) {
  const water = new T.Mesh(
    new T.PlaneGeometry(460, 240),
    new T.ShaderMaterial({
      uniforms: { clock: { value: 0 } },
      vertexShader: `varying vec3 wp;
 void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `varying vec3 wp;
 uniform float clock;
 void main(){
 vec3 v=normalize(wp-cameraPosition);
 vec2 p=wp.xz;
 float u=clock*.85;
 float wave=sin(p.y*6.+sin(.53*p.x+u)+u)+.6*sin(2.*p.x+p.y*14.-u)+.27*sin(p.x*5.-23.*p.y+u);
 float distanceFade=smoothstep(18.,180.,length(wp-cameraPosition));
 float ripple=wave*.066*(1.-distanceFade);
 float band=abs(v.x-.58+.11*ripple);
 float reflection=exp(-band*11.)*smoothstep(-.05,.1,wave);
 vec3 color=mix(vec3(.18,.32,.45),vec3(.82,.52,.49),.55+v.y+ripple);
 color+=vec3(.96,.68,.26)*reflection*.93+ripple;
 color=mix(color,vec3(1.,.55,.32),distanceFade*.85);
 gl_FragColor=vec4(color,1.);
 }`,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -3.6, -128);
  const structure = scenery();
  for (let i = -6; i <= 6; i++) {
    const x = i * 11,
      z = -51 + Math.sin(i * 0.28) * 5;
    structure.place(new T.BoxGeometry(11.5, 0.6, 3), 0xa96d4d, x, -0.43, z);
    structure.place(new T.BoxGeometry(1.6, 4, 2.4), 0x765242, x, -2.5, z);
    structure.place(
      new T.CylinderGeometry(0.07, 0.1, 3, 7),
      0x433745,
      x,
      1.4,
      z,
    );
    structure.place(new T.SphereGeometry(0.21, 7, 5), 0xffecaa, x, 2.97, z);
  }
  const bridge = structure.build();
  const fleet = scenery();
  for (let i = 0; i < 12; i++) {
    const x = Math.sin(i * 127) * 57,
      z = -24 - i * 6;
    fleet.place(
      new T.CylinderGeometry(1.75, 1, 0.7, 8).scale(1, 1, 0.41),
      0x542f2b,
      x,
      -3.23,
      z,
    );
    fleet.place(
      new T.CylinderGeometry(0.039, 0.057, 5, 6),
      0x553e29,
      x,
      -0.5,
      z,
    );
    const sheet = new T.BufferGeometry().setAttribute(
      "position",
      new T.Float32BufferAttribute([0, 0, 0, 2.18, 0.15, 0, 0, 4, 0], 3),
    );
    sheet.setAttribute(
      "uv",
      new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2),
    );
    sheet.computeVertexNormals();
    fleet.place(sheet, i % 2 ? 0xffbc6d : 0xffefda, x, -2.46, z);
  }
  const boats = fleet.build();
  const gardens = scenery();
  for (let i = 0; i < 55; i++) {
    const x = Math.cos(i * 83) * 36,
      z = -12 - (i % 11) * 2.95;
    const height = Math.sin(i * 13) * 1.4 + 1;
    gardens.place(
      new T.CylinderGeometry(0.21, 0.4, 10, 8),
      0x754b32,
      x,
      height - 6,
      z,
    );
    for (let j = 0; j < 4; j++)
      gardens.place(
        new T.IcosahedronGeometry(1.95, 1).scale(1, 1.17, 1),
        [0x747c34, 0x386345, 0x54803e, 0x91a643][j],
        x + Math.sin(j * 1.57),
        height + Math.sin(j),
        z + Math.cos(j * 1.57),
      );
  }
  const trees = gardens.build();
  const court = scenery();
  for (const s of [-1, 1]) {
    const x = s * 13;
    court.place(
      new T.CylinderGeometry(0.088, 0.11, 13, 10),
      0xffb838,
      x,
      3,
      -19,
    );
    court.place(new T.SphereGeometry(0.33, 10, 8), 0xffb838, x, 9.5, -19);
    court.place(new T.BoxGeometry(2.45, 7.8, 0.08), 0x770d26, x, 5, -19);
    for (const i of [-1, 1])
      court.place(
        new T.BoxGeometry(0.11, 7.8, 0.12),
        0xffbf35,
        x + i * 1.07,
        5,
        -19,
      );
    for (const i of [0, 1, 2])
      court.place(
        new T.BoxGeometry(0.92, 0.92, 0.15).rotateZ(0.785),
        0xffb52a,
        x,
        4 + 1.45 * i,
        -19,
      );
  }
  const banners = court.build();
  scene.add(water, bridge, boats, trees, banners);
  return (level: number, t: number) => {
    water.visible = level === 5 || level === 7;
    water.material.uniforms.clock.value = t;
    bridge.visible = level === 5;
    boats.visible = level === 7;
    boats.position.x = Math.sin(0.13 * t) * 3;
    boats.position.y = 0.08 * Math.cos(1.8 * t);
    trees.visible = level === 6;
    banners.visible = level === 10;
  };
}
