import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { continueRender, delayRender, cancelRender } from 'remotion';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { clamp, color, hash, key3, useFilm } from './ctx.tsx';

const PRESETS: Record<string, string> = {
  contour: `float n=fbm(uv*vec2(res.x/res.y,1.)*2.2+t*.03); float l=abs(fract(n*14.)-.5)/fwidth(n*14.); float a=1.-smoothstep(.6,1.8,l); return vec4(mix(c0,c1,a*k),1.);`,
  halftone: `float s=res.y/54.; vec2 g=fract(px/s)-.5; float n=fbm(floor(px/s)*.05+t*.08); float r=smoothstep(.25,.75,n)*.48*k; float a=1.-smoothstep(r-.04,r+.04,length(g)); return vec4(mix(c0,c1,a),1.);`,
  flow: `vec2 p=uv*vec2(res.x/res.y,1.); float a=fbm(p*1.3+t*.05); float b=fbm(p*1.3+a*1.6-t*.03); vec3 c=mix(c0,c1,smoothstep(.25,.75,b)*k); c=mix(c,c2,smoothstep(.55,.95,a)*k*.6); return vec4(c,1.);`,
  lines: `float y=uv.y*res.y/34.; float n=fbm(vec2(uv.x*3.+t*.1,floor(y)*.13)); float a=smoothstep(.5,.0,abs(fract(y)-.5-(n-.5)*.7)*34./2.5*fwidth(y)*34.); a=1.-smoothstep(1.,2.2,abs(fract(y)-.5-(n-.5)*.6)/fwidth(y)); return vec4(mix(c0,c1,a*k),1.);`,
};
const HEAD = `#version 300 es
precision highp float; out vec4 o; uniform vec2 res; uniform float time,k; uniform vec3 c0,c1,c2,c3;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vnoise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec4 shade(vec2 uv, vec2 px, float t){ `;
const TAIL = ` }
void main(){ vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y); o=shade(px/res,px,time); o.rgb*=o.a; }`;
export const shaderSource = (l: any) => HEAD + (l.glsl ?? PRESETS[l.preset ?? 'flow']) + TAIL;
const rgb = (c: string) => { const k = new THREE.Color(); k.setStyle(c, THREE.LinearSRGBColorSpace); return [k.r, k.g, k.b]; };

export const ShaderLayer: React.FC<{ l: any; t: number; w: number; h: number }> = ({ l, t, w, h }) => {
  const { film: { theme } } = useFilm();
  const ref = useRef<HTMLCanvasElement>(null), st = useRef<any>(null);
  const cols = (l.colors ?? ['background', 'surface', 'accent', 'ink']).map((c: string) => rgb(color(c, theme)));
  useLayoutEffect(() => {
    const cv = ref.current!;
    if (!st.current) {
      const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: true });
      if (!gl) { cancelRender(new Error('WebGL2 is not available')); return; }
      const sh = (ty: number, src: string) => { const s = gl.createShader(ty)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) cancelRender(new Error(`Shader layer "${l.id}": ${gl.getShaderInfoLog(s)}`)); return s; };
      const p = gl.createProgram()!;
      gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, shaderSource(l)));
      gl.linkProgram(p); gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      st.current = { gl, p };
    }
    const { gl, p } = st.current, u = (n: string) => gl.getUniformLocation(p, n);
    gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(u('res'), cv.width, cv.height); gl.uniform1f(u('time'), t * (l.speed ?? 1)); gl.uniform1f(u('k'), l.intensity ?? 1);
    cols.forEach((c: number[], i: number) => gl.uniform3fv(u('c' + i), c));
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
  });
  return <canvas ref={ref} width={Math.round(w)} height={Math.round(h)} style={{ width: '100%', height: '100%', display: 'block' }} />;
};

function useTextures(ids: string[]) {
  const { assets } = useFilm();
  const [tx, set] = useState<Record<string, THREE.Texture> | null>(ids.length ? null : {});
  const [h] = useState(() => (ids.length ? delayRender('3D textures') : 0));
  useEffect(() => {
    if (!ids.length) return;
    const L = new THREE.TextureLoader(); L.setCrossOrigin('anonymous');
    Promise.all(ids.map(async (i) => { if (!assets[i]) throw new Error(`Missing asset "${i}"`); const x = await L.loadAsync(assets[i].url); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return [i, x] as const; }))
      .then((r) => { set(Object.fromEntries(r)); requestAnimationFrame(() => continueRender(h)); }).catch((e) => cancelRender(e));
  }, []);
  return tx;
}
const Env: React.FC<{ k: number }> = ({ k }) => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => { const g = new THREE.PMREMGenerator(gl); const e = g.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = e; (scene as any).environmentIntensity = k; return () => { e.dispose(); g.dispose(); }; }, [k]);
  return null;
};
const Cam: React.FC<{ c: any; t: number }> = ({ c, t }) => {
  const { camera, size } = useThree();
  useLayoutEffect(() => { const k = camera as THREE.PerspectiveCamera; k.fov = c.fov ?? 35; k.aspect = size.width / size.height; k.position.set(...(key3(c.position, t, [0, 0, 8]) as [number, number, number])); k.lookAt(...(key3(c.lookAt, t, [0, 0, 0]) as [number, number, number])); k.updateProjectionMatrix(); });
  return null;
};
function geometry(o: any): THREE.BufferGeometry {
  const s = o.size ?? [];
  switch (o.geometry) {
    case 'box': return new THREE.BoxGeometry(s[0] ?? 1, s[1] ?? 1, s[2] ?? 1);
    case 'rounded-box': return new RoundedBoxGeometry(s[0] ?? 1, s[1] ?? 1, s[2] ?? 1, 6, s[3] ?? 0.08);
    case 'sphere': return new THREE.SphereGeometry(s[0] ?? 0.5, 64, 48);
    case 'torus': return new THREE.TorusGeometry(s[0] ?? 0.6, s[1] ?? 0.18, 48, 128);
    case 'cylinder': return new THREE.CylinderGeometry(s[0] ?? 0.5, s[1] ?? s[0] ?? 0.5, s[2] ?? 1, 96);
    case 'icosahedron': return new THREE.IcosahedronGeometry(s[0] ?? 0.6, s[1] ?? 0);
    case 'extrude': {
      const shapes = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${(o.d ?? '').replace(/["<>]/g, '')}"/></svg>`).paths.flatMap((p) => SVGLoader.createShapes(p));
      const g = new THREE.ExtrudeGeometry(shapes, { depth: s[1] ?? 10, bevelEnabled: true, bevelThickness: s[2] ?? 1, bevelSize: s[2] ?? 1, bevelSegments: 5, curveSegments: 24 });
      g.center(); g.computeBoundingBox(); const b = g.boundingBox!, k = (s[0] ?? 2) / Math.max(b.max.x - b.min.x, b.max.y - b.min.y); g.scale(k, -k, k); return g;
    }
    default: return new THREE.PlaneGeometry(s[0] ?? 1.6, s[1] ?? 0.9);
  }
}
const Obj: React.FC<{ o: any; t: number; tx: Record<string, THREE.Texture> }> = ({ o, t, tx }) => {
  const { film: { theme } } = useFilm();
  const geo = useMemo(() => geometry(o), [JSON.stringify([o.geometry, o.size, o.d])]);
  const m = o.material ?? {}, col = color(m.color ?? (m.texture ? '#ffffff' : 'accent'), theme), op = m.opacity ?? 1;
  const mat = m.type === 'glass' ? <meshPhysicalMaterial color={col} roughness={m.roughness ?? 0.08} transmission={1} thickness={0.6} ior={1.45} transparent opacity={op} />
    : m.type === 'flat' ? <meshBasicMaterial color={col} map={tx[m.texture]} transparent opacity={op} toneMapped={false} side={THREE.DoubleSide} />
    : m.type === 'wire' ? <meshBasicMaterial color={col} wireframe transparent opacity={op} />
    : <meshStandardMaterial color={col} map={tx[m.texture]} roughness={m.roughness ?? (m.type === 'metal' ? 0.25 : 0.55)} metalness={m.metalness ?? (m.type === 'metal' ? 1 : 0)} emissive={color(m.emissive, theme, '#000000')} transparent={op < 1} opacity={op} side={THREE.DoubleSide} />;
  const [nx, ny, nz] = o.repeat?.count ?? [1, 1, 1], g = o.repeat?.gap ?? [0, 0, 0], st = o.repeat?.stagger ?? 0;
  const out = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
    const T = t - (i + j + k) * st, p = key3(o.position, T, [0, 0, 0]), r = key3(o.rotation, T, [0, 0, 0]).map((d) => (d * Math.PI) / 180), s = key3(o.scale, T, [1, 1, 1]);
    out.push(<mesh key={`${i}-${j}-${k}`} geometry={geo} position={[p[0] + (i - (nx - 1) / 2) * g[0], p[1] + (j - (ny - 1) / 2) * g[1], p[2] + (k - (nz - 1) / 2) * g[2]]} rotation={r as any} scale={s.map((v) => Math.max(v, 1e-4)) as any} castShadow receiveShadow>{mat}</mesh>);
  }
  return <>{out}</>;
};
export const ThreeLayer: React.FC<{ l: any; t: number; w: number; h: number }> = ({ l, t, w, h }) => {
  const { film: { theme } } = useFilm();
  const tx = useTextures([...new Set(l.objects.map((o: any) => o.material?.texture).filter(Boolean))] as string[]);
  const L = l.lights ?? {};
  if (!tx) return null;
  return <ThreeCanvas width={Math.round(w)} height={Math.round(h)} shadows gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }} style={{ width: '100%', height: '100%' }}>
    <Cam c={l.camera} t={t} /><Env k={L.environment ?? 0.45} /><ambientLight intensity={L.ambient ?? 0.25} />
    <directionalLight position={[4, 7, 6]} intensity={L.key ?? 2.2} color={color(L.keyColor, theme, '#ffffff')} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
    <directionalLight position={[-6, 2, -5]} intensity={L.rim ?? 1.2} color={color(L.rimColor, theme, '#ffffff')} />
    {l.objects.map((o: any, i: number) => <Obj key={o.id ?? i} o={o} t={t} tx={tx} />)}
  </ThreeCanvas>;
};
export { clamp, hash };
