import * as T from "three";

// Tileable fractal noise is baked once. Two independently moving layers
// keep the fragment shader light enough for mobile.
function cloudBank() {
  const width = 512;
  const map = new Float32Array(width * width);
  let seed = 37;
  for (let n = 4; n <= width; n *= 2) {
    const grid = Float32Array.from(
      { length: n * n },
      () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5,
    );
    const lerp = (a: number, b: number, f: number) =>
      a + (b - a) * f * f * (3 - 2 * f);
    const weight = 0.69 * (4 / n) ** 0.68;
    for (let y = 0; y < width; y++) {
      const v = (y * n) / width,
        j = Math.floor(v),
        row = j * n,
        next = ((j + 1) % n) * n;
      for (let x = 0; x < width; x++) {
        const u = (x * n) / width,
          i = Math.floor(u),
          k = (i + 1) % n;
        map[x + y * width] +=
          weight *
          lerp(
            lerp(grid[row + i], grid[row + k], u - i),
            lerp(grid[next + i], grid[next + k], u - i),
            v - j,
          );
      }
    }
  }
  const texture = new T.DataTexture(
    Uint8Array.from(map, (x) => 255 * T.MathUtils.clamp(x + 0.5, 0, 1)),
    width,
    width,
    T.RedFormat,
  );
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function atmosphere(scene: T.Scene) {
  const uniforms = {
    clock: { value: 0 },
    cloud: { value: cloudBank() },
    dusk: { value: 0 },
    night: { value: 0 },
  };
  const shader = new T.ShaderMaterial({
    uniforms,
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
 varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,
    fragmentShader: `
 varying vec3 dir;
 uniform sampler2D cloud;
 uniform float clock, dusk,night;
 void main(){
 vec3 d=normalize(dir);
 float y=max(0.,d.y);
 float f=smoothstep(-.04,.78,y);
 vec3 sun=normalize(vec3(.72,.18-.09*dusk+.22*night,-1.));
 float dist=distance(d,sun);
 vec3 horizon=mix(vec3(1.,.813,.635),vec3(1.,.53,.26),dusk);
 vec3 top=mix(vec3(.08,.39,.72),vec3(.22,.18,.47),dusk);
 vec3 air=mix(horizon,mix(vec3(.39,.76,.93),vec3(.93,.34,.29),dusk),smoothstep(.01,.32,y));
 air=mix(air,top,f);
 air=mix(air,mix(vec3(.48,.29,.47),vec3(.029,.043,.145),smoothstep(0.,.52,y)),night);
 vec2 uv=d.xz/(y+.09)*.15;
 vec2 shift=vec2(clock*.0023,clock*.0014);
 float density=.69*texture2D(cloud,uv+shift).r+.31*texture2D(cloud,uv*3.45+shift*2.).r;
 float cover=smoothstep(.53,.73,density)*smoothstep(.014,.14,y);
 vec3 vapor=mix(vec3(1.,.987,.925),vec3(1.,.71,.44),dusk)-vec3(.3,.23,.16)*smoothstep(.58,.88,density);
 vapor=mix(vapor,vec3(.23,.215,.39),night);
 air=mix(air,vapor,cover*.83);
 float glow=exp(-dist*4.)*.68+exp(-dist*18.)*.58;
 air+=mix(vec3(.89,.55,.22),vec3(.18,.26,.39),night)*glow;
 air=mix(air,vec3(1.,.995,.91),1.-smoothstep(.025,.029,dist));
 vec2 stars=floor(d.xy*520.);
 float sparkle=fract(sin(dot(stars,vec2(127.1,311.7)))*43758.5453);
 air+=night*step(.997,sparkle)*(.65+.25*sin(clock+stars.x))*(1.-cover);
 gl_FragColor=vec4(air,1.);
 }`,
  });
  const dome = new T.Mesh(new T.SphereGeometry(260, 40, 24), shader);
  scene.add(dome);
  return (t: number, level: number, cam: T.Camera) => {
    dome.position.copy(cam.position);
    uniforms.clock.value = t;
    uniforms.night.value = Number(level === 8);
    uniforms.dusk.value = level >= 5 ? 1 : level === 0 ? 0.27 : 0;
  };
}
