import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useFrame, useThree } from '@react-three/fiber';
import { continueRender, delayRender, cancelRender } from 'remotion';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { clamp, color, fontCss, hash, key, key3, role, useFilm } from './ctx.tsx';
import { LOOKS, MODELS } from '../kit.ts';

const PRESETS: Record<string, string> = {
  contour: `float n=fbm(uv*vec2(res.x/res.y,1.)*2.2+t*.03); float l=abs(fract(n*14.)-.5)/fwidth(n*14.); float a=1.-smoothstep(.6,1.8,l); return vec4(mix(c0,c1,a*k),1.);`,
  halftone: `float s=res.y/54.; vec2 g=fract(px/s)-.5; float n=fbm(floor(px/s)*.05+t*.08); float r=smoothstep(.25,.75,n)*.48*k; float a=1.-smoothstep(r-.04,r+.04,length(g)); return vec4(mix(c0,c1,a),1.);`,
  flow: `vec2 p=uv*vec2(res.x/res.y,1.); float a=fbm(p*1.3+t*.05); float b=fbm(p*1.3+a*1.6-t*.03); vec3 c=mix(c0,c1,smoothstep(.25,.75,b)*k); c=mix(c,c2,smoothstep(.55,.95,a)*k*.6); return vec4(c,1.);`,
  lines: `float y=uv.y*res.y/34.; float n=fbm(vec2(uv.x*3.+t*.1,floor(y)*.13)); float a=smoothstep(.5,.0,abs(fract(y)-.5-(n-.5)*.7)*34./2.5*fwidth(y)*34.); a=1.-smoothstep(1.,2.2,abs(fract(y)-.5-(n-.5)*.6)/fwidth(y)); return vec4(mix(c0,c1,a*k),1.);`,
};
Object.assign(PRESETS, {
  // Light you can see: these four are clear where there is no light, so they sit over any background.
  beam: `float cx=p4(0,.5),bw=p4(1,.15),len=p4(2,1.15),tl=p4(3,0.); vec2 p=vec2((uv.x-cx-tl*uv.y)*res.x/res.y,uv.y); float w=bw*(.5+uv.y*1.7), x=p.x/w; float core=exp(-x*x*1.7), wide=exp(-x*x*.22)*.42; float ray=.72+.4*fbm(vec2(p.x/(.35+uv.y)*7.,t*.1))+.12*sin(p.x/(.35+uv.y)*26.+t*.4); float f=pow(clamp(1.-uv.y/len,0.,1.),1.3); float d=.975+.05*h21(floor(px*.8)+floor(t*24.)); return vec4(mix(c1,c0,core*f),clamp((core*.8+wide)*f*ray*d*k,0.,1.));`,
  horizon: `float cx=p4(0,.5),top=p4(1,.72),r=p4(2,.9),h=p4(3,1.); vec2 p=vec2((uv.x-cx)*res.x/res.y,uv.y-top-r); float s=length(p)-r; vec2 n=normalize(p+1e-5); float up=pow(clamp(-n.y,0.,1.),2.4); float rim=exp(-abs(s)*210.), near=exp(-max(s,0.)*17./h), far=exp(-max(s,0.)*4.6/h); vec3 g=mix(c1,c2,smoothstep(-.5,.7,n.x)); if(s<0.){ float in1=exp(s*15.); vec3 b=mix(c3,g,in1*.75*up); b+=c0*exp(s*60.)*.55*up; return vec4(b,1.); } vec3 c=mix(g,c0,clamp(rim+near*.35,0.,1.)); return vec4(c,clamp((rim*1.2+near*.75+far*.6)*up*k,0.,1.));`,
  crescent: `float cx=p4(0,.5),cy=p4(1,-.1),r=p4(2,.95),th=p4(3,.16); vec2 p=vec2((uv.x-cx)*res.x/res.y,uv.y-cy); float s=length(p)-r; float a=atan(p.y,p.x); float v=.62+.38*sin(a*1.5+1.2+t*.25)*cos(a*.7-t*.13); float out1=exp(-max(s,0.)/th), in1=exp(min(s,0.)/(th*.22)); float l=out1*in1*v; float hot=exp(-abs(s-th*.12)/(th*.4)); vec3 c=mix(c2,c1,smoothstep(.05,.5,l)); c=mix(c,c0,hot*l*.8); return vec4(c,clamp(l*1.15*k,0.,1.));`,
  dust: `float cell=p4(0,90.)*res.y/1080., sz=p4(1,1.6)*res.y/1080., up=p4(2,14.); float a=0.; for(int i=0;i<3;i++){ float f=1.+float(i)*.7; vec2 q=(px+vec2(sin(t*.3+float(i))*9.,t*up*f))/(cell*f); vec2 g=floor(q), m=fract(q)-.5; float h=h21(g+float(i)*17.), h2=h21(g+float(i)*31.+4.); vec2 o2=vec2(h-.5,h2-.5)*.8; float d=length(m-o2)*cell*f; a+=smoothstep(sz*(.4+h2),0.,d-sz*.3)*step(.45,h)*(.35+.65*(.5+.5*sin(t*(1.+h*3.)+h2*40.))); } return vec4(c0,clamp(a*k,0.,1.));`,
  grid: `float cell=p4(0,120.)*res.y/1080., w=p4(1,1.)*res.y/1080., rad=p4(2,.8); vec2 q=abs(fract((px-res*.5)/cell+.5)-.5)*cell; float l=1.-smoothstep(w*.5,w*.5+1.,min(q.x,q.y)); float f=1.-smoothstep(rad*.25,rad,length((uv-.5)*vec2(res.x/res.y,1.))); return vec4(c0,l*f*k);`,
  // Two full backgrounds: soft pools of colour, and folded silk.
  mesh: `float as=res.x/res.y, z=p4(0,1.); vec2 p=vec2(uv.x*as,uv.y); p+=.16*vec2(fbm(p*1.1+t*.07)-.5,fbm(p*1.1+7.-t*.06)-.5)*2.; vec2 a=vec2(as*(.16+.1*sin(t*.21)),.9+.08*cos(t*.17)), b=vec2(as*(.86+.08*cos(t*.19)),.12+.1*sin(t*.23)), d=vec2(as*(.55+.16*sin(t*.13+2.)),1.05); vec3 c=c0; c=mix(c,c1,exp(-dot(p-a,p-a)*2.1/z)*k); c=mix(c,c2,exp(-dot(p-b,p-b)*2.4/z)*k); c=mix(c,c3,exp(-dot(p-d,p-d)*4.2/z)*k*.85); return vec4(c,1.);`,
  silk: `float z=p4(0,1.); vec2 p=vec2(uv.x*res.x/res.y,uv.y)*z; p=mat2(.86,-.5,.5,.86)*p; vec2 q=vec2(vnoise(p*1.1+t*.06),vnoise(p*1.1+5.2-t*.05)); float f=vnoise(p*vec2(.6,1.5)+q*1.9+t*.03); float e=.5+.5*sin(f*11.+p.y*2.2+q.x*3.); vec3 c=mix(c0,c1,smoothstep(.15,.85,e)*smoothstep(.1,.75,f)); c=mix(c,c2,smoothstep(.45,1.,e)*smoothstep(.35,.8,q.y)); c+=c3*pow(e,9.)*.42*smoothstep(.3,.8,f); return vec4(mix(c0,c,k),1.);`,
} as Record<string, string>);
const HEAD = `#version 300 es
precision highp float; out vec4 o; uniform vec2 res; uniform float time,k,P[4]; uniform vec3 c0,c1,c2,c3;
float p4(int i,float d){return P[i]<-9998.?d:P[i];}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vnoise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec4 shade(vec2 uv, vec2 px, float t){ `;
const TAIL = ` }
void main(){ vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y); o=shade(px/res,px,time); o.rgb*=o.a; o+=vec4(vec3(h21(px+fract(time)*61.)-.5)*1.6/255.*o.a,0.); }`;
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
    gl.uniform1fv(u('P'), [0, 1, 2, 3].map((i) => { const v = l.params?.[i]; return v == null ? -9999 : typeof v === 'number' ? v : key(v, t, 0); }));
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
/* ---------- studio light ----------
   Every frame is drawn many times with the lamps, the lens and the clock moved a little, and averaged. That gives what a real studio gives:
   shadows that soften with distance, dark contact under objects, lens blur and true motion blur. The sample order is fixed, so a frame always looks the same. */
const halton = (i: number, b: number) => { let f = 1, r = 0; for (i++; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
/** What shiny things reflect: big soft boxes in a dark room, tinted like the scene's lamps. */
function softboxes(key: THREE.Color, rim: THREE.Color, room: THREE.Color) {
  const s = new THREE.Scene(), put = (c: THREE.Color, k: number, p: number[], w: number, h: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(p[0], p[1], p[2]); m.lookAt(0, 0, 0); s.add(m); };
  const shell = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { c: { value: room } }, vertexShader: 'varying float y;void main(){y=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying float y;void main(){gl_FragColor=vec4(c*mix(.25,1.1,smoothstep(-.6,.9,y)),1.);}' })); s.add(shell);
  put(key, 9, [5, 9, 6], 7, 4); put(key, 5, [-9, 4, 5], 2.2, 9); put(rim, 7, [9, 3, -5], 1.6, 9); put(rim, 5, [-6, 6, -8], 6, 1.4); put(key, 1.6, [0, 1, 13], 9, 5); return s;
}
const Env: React.FC<{ k: number; keyC: string; rimC: string; room: string }> = ({ k, keyC, rimC, room }) => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => { const g = new THREE.PMREMGenerator(gl), e = g.fromScene(softboxes(new THREE.Color(keyC), new THREE.Color(rimC), new THREE.Color(room)), 0.015).texture; scene.environment = e; (scene as any).environmentIntensity = k; return () => { e.dispose(); g.dispose(); }; }, [k, keyC, rimC, room]);
  return null;
};
const V3 = (a: number[]) => a as [number, number, number];
/** Is this picture worked out without a graphics chip? Then every triangle and every sample counts. */
let soft: boolean | undefined;
const software = () => (soft ??= (() => { const x = document.createElement('canvas').getContext('webgl2'), e = x?.getExtension('WEBGL_debug_renderer_info'), on = !!e && /swiftshader|llvmpipe|software/i.test(String(x!.getParameter(e.UNMASKED_RENDERER_WEBGL))); x?.getExtension('WEBGL_lose_context')?.loseContext(); return on; })());
function geometry(o: any): THREE.BufferGeometry {
  const fine = software() ? 0.5 : 1;
  const s = o.size ?? [], pts = (o.points ?? []) as number[][];
  switch (o.geometry) {
    case 'box': return new THREE.BoxGeometry(s[0] ?? 1, s[1] ?? 1, s[2] ?? 1);
    case 'rounded-box': { const g = new RoundedBoxGeometry(s[0] ?? 1, s[1] ?? 1, s[2] ?? 1, 10 * fine, s[3] ?? 0.08), k = s[4]; if (k !== undefined) { const p = g.attributes.position, h = (s[1] ?? 1) / 2; for (let i = 0; i < p.count; i++) { const f = 1 + (k - 1) * ((p.getY(i) + h) / (2 * h)); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } } return g; }
    case 'sphere': return new THREE.SphereGeometry(s[0] ?? 0.5, 96 * fine, 64 * fine);
    case 'torus': return new THREE.TorusGeometry(s[0] ?? 0.6, s[1] ?? 0.18, 64 * fine, 192 * fine, s[2] ? (s[2] * Math.PI) / 180 : undefined);
    case 'cylinder': return new THREE.CylinderGeometry(s[0] ?? 0.5, s[1] ?? s[0] ?? 0.5, s[2] ?? 1, 128 * fine);
    case 'capsule': return new THREE.CapsuleGeometry(s[0] ?? 0.2, s[1] ?? 1, 24 * fine, 64 * fine);
    // A thin bent blade: leaves and petals. [length, width, curl, fold, roundness of the tip]
    case 'leaf': {
      const L = s[0] ?? 1, W = s[1] ?? 0.45, curl = s[2] ?? 0.5, fold = s[3] ?? 0.35, tip = s[4] ?? 1, N = 24, K = 10, v: number[] = [], uv: number[] = [], ix: number[] = [];
      for (let i = 0; i <= N; i++) { const u = i / N, w = (W / 2) * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.72 / Math.sqrt(tip))), 0.75 / tip), a = curl * u; for (let j = 0; j <= K; j++) { const q = (j / K) * 2 - 1, x = q * w, z = Math.abs(q) * w * fold + Math.sin(u * 19 + Math.abs(q) * 3) * 0.012 * L * Math.abs(q); v.push(x, (Math.sin(a) / Math.max(curl, 1e-3)) * L - z * Math.sin(a), ((1 - Math.cos(a)) / Math.max(curl, 1e-3)) * L + z * Math.cos(a)); uv.push(j / K, u); if (i < N && j < K) { const p = i * (K + 1) + j; ix.push(p, p + 1, p + K + 1, p + 1, p + K + 2, p + K + 1); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); g.translate(0, -L / 2, 0); return g;
    }
    // Flat pieces with rounded corners and soft edges: phones, cards, keys. [width, height, thickness, corner, edge]
    case 'slab': case 'panel': {
      const w = s[0] ?? 1, h = s[1] ?? 1, pan = o.geometry === 'panel', e = pan ? 0 : s[4] ?? 0.01, r = Math.max(1e-4, Math.min(w, h) / 2 - 1e-4, 0) && Math.min((pan ? s[2] : s[3]) ?? 0.05, Math.min(w, h) / 2 - 1e-4), x = w / 2 - e, y = h / 2 - e, q = Math.max(1e-4, r - e), S = new THREE.Shape();
      S.moveTo(-x + q, -y); S.lineTo(x - q, -y); S.absarc(x - q, -y + q, q, -Math.PI / 2, 0, false); S.lineTo(x, y - q); S.absarc(x - q, y - q, q, 0, Math.PI / 2, false); S.lineTo(-x + q, y); S.absarc(-x + q, y - q, q, Math.PI / 2, Math.PI, false); S.lineTo(-x, -y + q); S.absarc(-x + q, -y + q, q, Math.PI, Math.PI * 1.5, false);
      // A bent panel is a grid whose rows follow the rounded corners. [width, height, corner, bend: 0.4 gentle, 1 strong]
      if (pan && s[3]) { const c = Math.max(1e-3, s[2] ?? 0.05), k = s[3], ys: number[] = []; for (let i = 0; i <= 10; i++) ys.push(-h / 2 + c * (1 - Math.cos((i / 10) * Math.PI / 2))); for (let i = 1; i < 6; i++) ys.push(-h / 2 + c + (h - 2 * c) * (i / 6)); for (let i = 10; i >= 0; i--) ys.push(h / 2 - c * (1 - Math.cos((i / 10) * Math.PI / 2))); const NX = 40, v: number[] = [], uv: number[] = [], ix: number[] = []; ys.forEach((yy, j) => { const over = Math.max(0, Math.abs(yy) - (h / 2 - c)), hw = w / 2 - (c - Math.sqrt(Math.max(0, c * c - over * over))); for (let i = 0; i <= NX; i++) { const xx = -hw + (2 * hw * i) / NX; v.push(Math.sin(xx * k) / k, yy, (Math.cos(xx * k) - 1) / k); uv.push(xx / w + 0.5, yy / h + 0.5); if (i < NX && j < ys.length - 1) { const p = j * (NX + 1) + i; ix.push(p, p + 1, p + NX + 1, p + 1, p + NX + 2, p + NX + 1); } } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }
      if (pan) { const g = new THREE.ShapeGeometry(S, 16), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / w + 0.5, P.getY(i) / h + 0.5); return g; }
      const d = Math.max(1e-4, (s[2] ?? 0.1) - e * 2), g = new THREE.ExtrudeGeometry(S, { depth: d, bevelEnabled: e > 0, bevelThickness: e, bevelSize: e, bevelSegments: 5, curveSegments: 16 }); g.translate(0, 0, -d / 2); return toCreasedNormals(g, 0.55);
    }
    case 'icosahedron': return new THREE.IcosahedronGeometry(s[0] ?? 0.6, s[1] ?? 0);
    // Turned on a lathe from [radius, height, corner radius?] points: cups, bottles, lamps, dials. Corners are rounded so they catch light.
    case 'lathe': { const v: THREE.Vector2[] = []; pts.forEach((p, i) => { const a = pts[i - 1], b = pts[i + 1], r = p[2] ?? s[0] ?? 0.04; if (!a || !b || r <= 0) { v.push(new THREE.Vector2(Math.max(0, p[0]), p[1])); return; } const P = new THREE.Vector2(p[0], p[1]), A = new THREE.Vector2(a[0], a[1]).sub(P), B = new THREE.Vector2(b[0], b[1]).sub(P), q = Math.min(r, A.length() * 0.49, B.length() * 0.49); A.setLength(q); B.setLength(q); for (let k = 0; k <= 8; k++) { const t = k / 8, x = P.clone().add(A.clone().multiplyScalar((1 - t) ** 2)).add(B.clone().multiplyScalar(t * t)); x.x = Math.max(0, x.x); v.push(x); } }); return new THREE.LatheGeometry(v, 160); }
    // A smooth body through cross-sections along x: shoes, cars, mice, boats. points: [x, bottom, top, half width, squareness: 2 round, 5 boxy]
    case 'loft': {
      const N = 72, K = 64, v: number[] = [], uv: number[] = [], ix: number[] = [], cr = (a: number, b: number, c: number, d: number, u: number) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3), at = (u: number) => { const q = Math.min(pts.length - 1.0001, u * (pts.length - 1)), i = Math.floor(q), f = q - i, P = (k: number) => pts[Math.min(pts.length - 1, Math.max(0, k))]; return [0, 1, 2, 3, 4].map((k) => cr(P(i - 1)[k] ?? 2.6, P(i)[k] ?? 2.6, P(i + 1)[k] ?? 2.6, P(i + 2)[k] ?? 2.6, f)); };
      // Both ends close with a rounded cap.
      const rows: number[][] = [], round = 7; for (let i = 0; i < round; i++) { const a = (i / round) * Math.PI / 2, r = at(0), h = (r[2] - r[1]) / 2, m = (r[2] + r[1]) / 2, k = Math.sin(a); rows.push([r[0] - Math.min(h, r[3]) * (s[0] ?? 0.6) * Math.cos(a), m - h * k, m + h * k, r[3] * k, r[4]]); } for (let i = 0; i <= N; i++) rows.push(at(i / N)); for (let i = round - 1; i >= 0; i--) { const a = (i / round) * Math.PI / 2, r = at(1), h = (r[2] - r[1]) / 2, m = (r[2] + r[1]) / 2, k = Math.sin(a); rows.push([r[0] + Math.min(h, r[3]) * (s[0] ?? 0.6) * Math.cos(a), m - h * k, m + h * k, r[3] * k, r[4]]); }
      rows.forEach((r, i) => { for (let j = 0; j <= K; j++) { const a = (j / K) * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), e = 2 / Math.max(1, r[4]); v.push(r[0], (r[1] + r[2]) / 2 + ((r[2] - r[1]) / 2) * Math.sign(n) * Math.abs(n) ** e, r[3] * Math.sign(c) * Math.abs(c) ** e); uv.push(i / (rows.length - 1) * 2, j / K); if (i < rows.length - 1 && j < K) { const p = i * (K + 1) + j; ix.push(p, p + 1, p + K + 1, p + 1, p + K + 2, p + K + 1); } } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const q = g.attributes.normal, w = K + 1; for (let i = 0; i < rows.length; i++) { const a = i * w, b = a + K, n = new THREE.Vector3(q.getX(a) + q.getX(b), q.getY(a) + q.getY(b), q.getZ(a) + q.getZ(b)).normalize(); q.setXYZ(a, n.x, n.y, n.z); q.setXYZ(b, n.x, n.y, n.z); } return g;
    }
    // A round bar bent along points: handles, cables, wires, stems.
    case 'tube': return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2] ?? 0)), !!o.closed, 'catmullrom', 0.5), 200, s[0] ?? 0.05, 32, !!o.closed);
    case 'extrude': {
      const shapes = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${(o.d ?? '').replace(/["<>]/g, '')}"/></svg>`).paths.flatMap((p) => SVGLoader.createShapes(p));
      const g = new THREE.ExtrudeGeometry(shapes, { depth: s[1] ?? 10, bevelEnabled: true, bevelThickness: s[2] ?? 1, bevelSize: s[2] ?? 1, bevelSegments: 5, curveSegments: 24 });
      g.center(); g.computeBoundingBox(); const b = g.boundingBox!, k = (s[0] ?? 2) / Math.max(b.max.x - b.min.x, b.max.y - b.min.y); g.scale(k, -k, k); /* the flip turns faces inside out: turn them back */ const q = g.toNonIndexed(), P = q.attributes.position.array as Float32Array, U = q.attributes.uv.array as Float32Array; for (let i = 0; i < P.length / 9; i++) { for (let j = 0; j < 3; j++) { const x = P[i * 9 + 3 + j]; P[i * 9 + 3 + j] = P[i * 9 + 6 + j]; P[i * 9 + 6 + j] = x; } for (let j = 0; j < 2; j++) { const x = U[i * 6 + 2 + j]; U[i * 6 + 2 + j] = U[i * 6 + 4 + j]; U[i * 6 + 4 + j] = x; } } q.deleteAttribute('normal'); q.deleteAttribute('uv'); const w = mergeVertices(toCreasedNormals(q, 0.6), 1e-5); w.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: w.attributes.position.count }, (_, i) => [w.attributes.position.getX(i) / (s[0] ?? 2) + 0.5, w.attributes.position.getY(i) / (s[0] ?? 2) + 0.5]).flat(), 2)); return w;
    }
    default: return new THREE.PlaneGeometry(s[0] ?? 1.6, s[1] ?? 0.9);
  }
}
/** The room lights surfaces only through what they mirror. Soft light comes from the sky lamp, which is the first lamp in the scene, casts shadows and leaves no highlight of its own. */
const studioLight = (sh: { fragmentShader: string }) => {
  const b = THREE.ShaderChunk.lights_fragment_begin, at = b.indexOf('getDirectionalLightInfo( directionalLight, directLight )'), i = b.indexOf('RE_Direct(', at), j = b.indexOf(';', i) + 1;
  const begin = `${b.slice(0, i)}{\nvec3 dS=reflectedLight.directSpecular;\n#ifdef USE_CLEARCOAT\nvec3 cS=clearcoatSpecularDirect;\n#endif\n${b.slice(i, j)}\n#if UNROLLED_LOOP_INDEX == 0\nreflectedLight.directSpecular=dS;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularDirect=cS;\n#endif\n#endif\n}\n${b.slice(j)}`;
  const maps = THREE.ShaderChunk.lights_fragment_maps.replace(/(rradiance \+= getIBLIrradiance\( geometryNormal \))/, '$1 * 0.05'); if (i < at || at < 0 || !maps.includes('* 0.05')) cancelRender(new Error('The 3D library changed: update studioLight in Gl.tsx'));
  sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', begin).replace('#include <lights_fragment_maps>', maps);
};
/** Fine surface structure, drawn once from fixed noise. */
const grains = new Map<string, THREE.DataTexture>();
function grain(kind: string): THREE.DataTexture {
  const hit = grains.get(kind); if (hit) return hit; const N = 512, d = new Uint8Array(N * N * 4), n = (x: number, y: number, fx: number, fy: number) => { const X = (x / N) * fx, Y = (y / N) * fy, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (p: number, q: number) => { const z = Math.sin(((p + fx) % fx) * 127.1 + ((q + fy) % fy) * 311.7 + fx) * 43758.5453; return z - Math.floor(z); }; return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0.5; if (kind === 'brushed') v = 0.4 + 0.2 * (0.6 * n(x, y, 3, 256) + 0.4 * n(x, y, 5, 180)) + 0.1 * n(x, y, 2, 60); else if (kind === 'leather') { const c = Math.abs(n(x, y, 48, 48) - 0.5) * 2, e = Math.abs(n(x, y, 90, 90) - 0.5) * 2; v = Math.min(1, 0.25 + 0.6 * Math.sqrt(c) + 0.25 * Math.sqrt(e)); } else if (kind === 'fabric') v = 0.5 + 0.25 * Math.sin((x / N) * Math.PI * 128) * Math.sign(Math.sin((y / N) * Math.PI * 64)) + 0.25 * (n(x, y, 128, 128) - 0.5); else if (kind === 'wood') { const w = n(x, y, 2, 6) * 3 + (y / N) * 16; v = 0.8 + 0.09 * Math.sin(w * Math.PI) + 0.16 * (n(x, y, 6, 256) - 0.5); } else v = 0.5 * n(x, y, 64, 64) + 0.5 * n(x, y, 160, 160);
    const o = (y * N + x) * 4, g = Math.max(0, Math.min(255, Math.round(v * 255))); d[o] = d[o + 1] = d[o + 2] = g; d[o + 3] = 255;
  }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 16; t.needsUpdate = true; grains.set(kind, t); return t;
}
const KIND: Record<string, any> = {
  standard: { roughness: 0.5 }, plastic: { roughness: 0.32, clearcoat: 0.35, clearcoatRoughness: 0.3 }, clay: { roughness: 0.75, sheen: 0.5, sheenRoughness: 0.6 }, gloss: { roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.04 },
  metal: { roughness: 0.24, metalness: 1 }, satin: { roughness: 0.42, metalness: 1 }, brushed: { roughness: 0.36, metalness: 1, anisotropy: 0.75, grain: 'brushed', bump: 0.35 },
  leather: { roughness: 0.62, grain: 'leather', bump: 1.6, sheen: 0.25, sheenRoughness: 0.5 }, fabric: { roughness: 0.95, grain: 'fabric', bump: 1.4, sheen: 0.8, sheenRoughness: 0.8 }, wood: { roughness: 0.55, grain: 'wood', bump: 0.4, tint: true }, ceramic: { roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.12 }, skin: { roughness: 0.55, sheen: 0.6, sheenRoughness: 0.4, clearcoat: 0.15 },
  water: { roughness: 0.02, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.01 }, screen: { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02 }, glass: { roughness: 0.03, transmission: 1, thickness: 0.35, ior: 1.46 }, liquid: { roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 },
};
/** A colour that changes during the shot. */
const tone = (m: any, t: number, theme: any, fb: string) => { let c = color(m.color ?? fb, theme); for (const [at, to, d] of m.recolor ?? []) { if (t < at) break; const p = clamp((t - at) / Math.max(1e-3, d ?? 0.35)), b = color(to, theme); c = p >= 1 || !/^#/.test(c) || !/^#/.test(b) ? b : `#${new THREE.Color(c).lerp(new THREE.Color(b), p * p * (3 - 2 * p)).getHexString()}`; } return c; };
const Obj: React.FC<{ o: any; t: number; tx: Record<string, THREE.Texture> }> = ({ o, t, tx }) => {
  const { film: { theme } } = useFilm();
  const geo = useMemo(() => geometry(o), [JSON.stringify([o.geometry, o.size, o.d, o.points, o.closed])]);
  const raw = o.material ?? {}, m = raw.swap ? { ...raw, texture: raw.swap.reduce((q: any, x: any) => (t >= x[0] ? x[1] : q), raw.texture ?? raw.swap[0][1]) } : raw, k = KIND[m.type] ?? KIND.standard, col = tone(m, t, theme, m.texture ? '#ffffff' : 'accent'), solid01 = o.solid ?? 1, op = m.opacity ?? 1, rough = m.roughness ?? k.roughness, metal = m.metalness ?? k.metalness ?? 0;
  const kind = m.grain ?? k.grain, rep = m.repeat ?? [2, 2], gr = useMemo(() => { if (!kind) return null; const x = grain(kind).clone(); x.repeat.set(rep[0], rep[1]); if (m.turn) { x.center.set(0.5, 0.5); x.rotation = (m.turn * Math.PI) / 180; } x.needsUpdate = true; return x; }, [kind, rep[0], rep[1], m.turn]);
  const lit = m.type === 'screen' && tx[m.texture], mat = m.type === 'flat' ? <meshBasicMaterial color={col} map={tx[m.texture]} transparent opacity={op} side={THREE.DoubleSide} depthWrite={!m.alpha} />
    : m.type === 'wire' ? <meshBasicMaterial color={col} wireframe transparent opacity={op} />
    : <meshPhysicalMaterial key={solid01 < 1 ? 'forming' : 'whole'} alphaHash={solid01 < 1} onBeforeCompile={studioLight} color={lit ? '#000000' : col} emissiveMap={lit || null} map={lit ? null : tx[m.texture] ?? (k.tint ? gr : null)} roughness={rough} metalness={metal} envMapIntensity={(m.reflect ?? 1) * (metal > 0.5 || k.transmission ? 1 : 0.42)}
      clearcoat={m.clearcoat ?? k.clearcoat ?? 0} clearcoatRoughness={k.clearcoatRoughness ?? 0.1} sheen={m.sheen ?? k.sheen ?? 0} sheenRoughness={k.sheenRoughness ?? 0.5} sheenColor={col} anisotropy={k.anisotropy ?? 0} anisotropyRotation={((m.turn ?? 0) * Math.PI) / 180}
      transmission={m.transmission ?? k.transmission ?? 0} thickness={m.thickness ?? k.thickness ?? 0} ior={m.ior ?? k.ior ?? 1.5} attenuationColor={k.transmission ? col : '#ffffff'} attenuationDistance={k.transmission ? m.depth ?? 0.8 : Infinity}
      bumpMap={gr} bumpScale={(m.bump ?? k.bump ?? 0)} roughnessMap={kind === 'brushed' ? gr : null} emissive={lit ? '#ffffff' : color(m.emissive, theme, '#000000')} emissiveIntensity={m.glow ?? (lit ? 0.86 : 1)} transparent={solid01 >= 1 && (op < 1 || !!m.alpha)} opacity={op * solid01} side={k.transmission ? THREE.FrontSide : THREE.DoubleSide} />;
  const [nx, ny, nz] = o.repeat?.count ?? [1, 1, 1], g = o.repeat?.gap ?? [0, 0, 0], st = o.repeat?.stagger ?? 0;
  const out = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let q = 0; q < nz; q++) {
    // Placed for the exact moment of each sample, not once a frame.
    const place = (x: THREE.Object3D, now: number) => { const T = now - (i + j + q) * st, p = key3(o.position, T, [0, 0, 0]), r = key3(o.rotation, T, [0, 0, 0]), s = key3(o.scale, T, [1, 1, 1]); x.position.set(p[0] + (i - (nx - 1) / 2) * g[0], p[1] + (j - (ny - 1) / 2) * g[1], p[2] + (q - (nz - 1) / 2) * g[2]); x.rotation.set((r[0] * Math.PI) / 180, (r[1] * Math.PI) / 180, (r[2] * Math.PI) / 180); x.scale.set(Math.max(s[0], 1e-4), Math.max(s[1], 1e-4), Math.max(s[2], 1e-4)); };
    const solid = m.type !== 'flat' && m.type !== 'wire';
    if (o.scatter) return <Swarm geo={geo} s={o.scatter} at={o} part={o.part} cast={o.shadow ?? (solid && !k.transmission && op > 0.5)} receive={solid} t={t}>{mat}</Swarm>;
    if (o.part) { const a = o.part; if (solid01 <= 0) return null; out.push(<mesh key="p" geometry={geo} userData={o.move ? { place: o.move } : {}} position={a.at ?? [0, 0, 0]} rotation={(a.turn ?? [0, 0, 0]).map((d: number) => (d * Math.PI) / 180) as any} scale={a.grow ?? [1, 1, 1]} castShadow={a.shadow ?? (solid && !k.transmission)} receiveShadow={solid}>{mat}</mesh>); return <>{out}</>; }
    out.push(<mesh key={`${i}-${j}-${q}`} geometry={geo} userData={{ place }} castShadow={o.shadow ?? (solid && !k.transmission && op > 0.5)} receiveShadow={solid}>{mat}</mesh>);
  }
  return <>{out}</>;
};
/** Many copies in one draw: seeds, leaves, drops, smoke. Every copy keeps its own place, turn, size and speed for the whole film. */
const Swarm: React.FC<{ geo: THREE.BufferGeometry; s: any; at: any; part?: any; cast: boolean; receive: boolean; t: number; children: React.ReactNode }> = ({ geo, s, at, part, cast, receive, children }) => {
  const home = useMemo(() => Array.from({ length: s.count }, (_, i) => {
    const r = (k: number) => hash(i * 7.31 + k * 1.77 + (s.seed ?? 1) * 13.7), a = r(1) * Math.PI * 2, y = r(2) * 2 - 1, q = Math.sqrt(1 - y * y), h = s.shell ?? 0, d = h + (1 - h) * Math.cbrt(r(3)), v = [Math.cos(a) * q * d * s.area[0], y * d * s.area[1], Math.sin(a) * q * d * s.area[2]], n = Math.hypot(v[0], v[1], v[2]), out = s.hollow && n < s.hollow ? s.hollow / Math.max(n, 1e-3) : 1, z = s.sizes ?? [0.7, 1.3];
    return { p: v.map((x) => x * out), e: [r(4) * 6.283, r(5) * 6.283, r(6) * 6.283], w: [r(7) * 2 - 1, r(8) * 2 - 1, r(9) * 2 - 1], k: z[0] + (z[1] - z[0]) * r(10) ** 1.6, f: 0.7 + 0.6 * r(11) };
  }), [JSON.stringify(s)]);
  const own = useMemo(() => new THREE.Matrix4().compose(new THREE.Vector3(...V3(part?.at ?? [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...V3((part?.turn ?? [0, 0, 0]).map((d: number) => (d * Math.PI) / 180)))), new THREE.Vector3(...V3(part?.grow ?? [1, 1, 1]))), [part]);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), k: new THREE.Vector3(), g: new THREE.Matrix4() }), []);
  const place = (x: THREE.Object3D, now: number) => {
    const mesh = x as THREE.InstancedMesh, P = key3(at.position, now, [0, 0, 0]), R = key3(at.rotation, now, [0, 0, 0]), S = key3(at.scale, now, [1, 1, 1]), open = s.spread ? key3(s.spread.map((k: any) => [k[0], [k[1], 0, 0], k[2]]), now, [1, 0, 0])[0] : 1, D = s.drift ?? [0, 0, 0], sp = ((s.spin ?? 40) * Math.PI) / 180, sw = ((s.swirl ?? 0) * Math.PI * now) / 180, c = Math.cos(sw), n = Math.sin(sw);
    tmp.g.compose(tmp.p.set(P[0], P[1], P[2]), tmp.q.setFromEuler(tmp.e.set((R[0] * Math.PI) / 180, (R[1] * Math.PI) / 180, (R[2] * Math.PI) / 180)), tmp.k.set(1, 1, 1));
    home.forEach((h, i) => { const X = h.p[0] * open * h.f, Z = h.p[2] * open * h.f; tmp.p.set(X * c - Z * n + D[0] * now * h.f, h.p[1] * open * h.f + D[1] * now * h.f, X * n + Z * c + D[2] * now * h.f); tmp.e.set(h.e[0] + h.w[0] * sp * now, h.e[1] + h.w[1] * sp * now, h.e[2] + h.w[2] * sp * now); tmp.m.compose(tmp.p, tmp.q.setFromEuler(tmp.e), tmp.k.set(S[0] * h.k, S[1] * h.k, S[2] * h.k)); mesh.setMatrixAt(i, tmp.m.premultiply(tmp.g).multiply(own)); });
    mesh.instanceMatrix.needsUpdate = true;
  };
  return <instancedMesh args={[geo, undefined as any, s.count]} userData={{ place }} frustumCulled={false} castShadow={cast} receiveShadow={receive}>{children}</instancedMesh>;
};
const keyed = (ks: any, t: number, fb: number) => (typeof ks === 'number' ? ks : ks ? key(ks, t, fb) : fb);
/** Where every part goes when the object is taken apart. Parts without a place of their own spread upwards in the order they are stacked. */
const apartAt = (parts: any[]) => { if (parts.some((p) => p.out)) return parts.map((p) => p.out ?? [0, 0, 0]); const y = parts.map((p) => (p.at?.[1] ?? 0) + (p.points && p.geometry === 'lathe' ? (p.points[0][1] + p.points[p.points.length - 1][1]) / 2 : 0)), levels = [...new Set(y.map((v) => Math.round(v * 8)))].sort((a, b) => a - b); return y.map((v) => [0, levels.indexOf(Math.round(v * 8)) * 0.45, 0]); };
/** The object as thousands of grains that fly in and settle on its surface. */
const Dust: React.FC<{ o: any; parts: any[]; col: (c: string) => string }> = ({ o, parts, col }) => {
  const n = Math.round((o.dust?.count ?? 14000) * (software() ? 0.35 : 1)), size = o.dust?.size ?? 0.016, wide = o.dust?.spread ?? [7, 5, 4];
  const kit = useMemo(() => {
    const bits = parts.filter((p) => p.shadow !== false || p.material?.texture).map((p) => { const g = geometry(p), m = new THREE.Matrix4().compose(new THREE.Vector3(...V3(p.at ?? [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...V3((p.turn ?? [0, 0, 0]).map((d: number) => (d * Math.PI) / 180)))), new THREE.Vector3(...V3(p.grow ?? [1, 1, 1]))); g.applyMatrix4(m); const e = new MeshSurfaceSampler(new THREE.Mesh(g)).build() as any, sum = e.distribution as Float32Array; return { e, area: sum[sum.length - 1], c: new THREE.Color(col(p.material?.color ?? '#ffffff')) }; }), total = bits.reduce((q, x) => q + x.area, 0);
    const home = new Float32Array(n * 3), far = new Float32Array(n * 3), lag = new Float32Array(n), tint = new Float32Array(n * 3), v = new THREE.Vector3(); let i = 0, seed = 7; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let q = Math.imul(seed ^ (seed >>> 15), 1 | seed); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }, old = Math.random; Math.random = rnd;
    try { bits.forEach((b, k) => { const want = k === bits.length - 1 ? n : Math.min(n, i + Math.round((n * b.area) / total)); b.e.setRandomGenerator?.(rnd); for (; i < want; i++) { b.e.sample(v); home.set([v.x, v.y, v.z], i * 3); const w = 0.82 + rnd() * 0.36; tint.set([b.c.r * w, b.c.g * w, b.c.b * w], i * 3); far.set([(rnd() - 0.5) * 2 * wide[0], (rnd() - 0.35) * 2 * wide[1], (rnd() - 0.5) * 2 * wide[2]], i * 3); lag[i] = rnd() * 0.6 + clamp((v.x + 2) / 4) * 0.4; } }); } finally { Math.random = old; }
    const mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshPhysicalMaterial({ roughness: 0.55 }), n); mesh.material.onBeforeCompile = studioLight as any; mesh.instanceColor = new THREE.InstancedBufferAttribute(tint, 3); mesh.frustumCulled = false; mesh.castShadow = true; return { mesh, home, far, lag };
  }, [n, size, JSON.stringify(wide), JSON.stringify(parts.map((p) => [p.geometry, p.size, p.at, col(p.material?.color ?? '#ffffff')]))]);
  const place = (_: THREE.Object3D, now: number) => { const f = keyed(o.form, now, 1), A = kit.mesh.instanceMatrix.array as Float32Array, k0 = size * clamp((1.02 - f) / 0.16); for (let i = 0; i < n; i++) { const p = clamp(f * 1.5 - kit.lag[i] * 0.5), e = p * p * (3 - 2 * p), q = 1 - e, a = q * (1.1 + kit.lag[i]) + now * 0.12 * q, c = Math.cos(a), s1 = Math.sin(a), X = kit.far[i * 3], Z = kit.far[i * 3 + 2], j = i * 16, k = k0 * (0.7 + 0.8 * kit.lag[i]); A.fill(0, j, j + 16); A[j] = A[j + 5] = A[j + 10] = k; A[j + 15] = 1; A[j + 12] = kit.home[i * 3] * e + (X * c - Z * s1) * q; A[j + 13] = kit.home[i * 3 + 1] * e + (kit.far[i * 3 + 1] + Math.sin(now * 0.7 + kit.lag[i] * 40) * 0.12) * q; A[j + 14] = kit.home[i * 3 + 2] * e + (X * s1 + Z * c) * q; } kit.mesh.instanceMatrix.needsUpdate = true; };
  return <primitive object={kit.mesh} userData={{ place }} />;
};
/** The parts of a ready-made object at one moment. */
const partsOf = (o: any, t: number, theme: any) => { const m = o.material ?? {}; return MODELS[o.model].parts({ c: tone(m, t, theme, 'accent'), a: tone({ color: o.accent, recolor: o.reaccent }, t, theme, '#d9a850'), m: m.type, tx: m.swap ? m.swap.reduce((q: any, x: any) => (t >= x[0] ? x[1] : q), m.texture ?? m.swap[0][1]) : m.texture, on: m.glow }); };
/** A ready-made object: its parts move together, come apart (`apart`) or form out of dust (`form`). */
const Model: React.FC<{ o: any; t: number; tx: Record<string, THREE.Texture> }> = ({ o, t, tx }) => {
  const { film: { theme } } = useFilm(), m = o.material ?? {}, form = keyed(o.form, t, 1), solid = clamp((form - 0.8) / 0.2);
  const parts = useMemo(() => partsOf(o, t, theme), [m.swap?.filter((x: any) => t >= x[0]).length, JSON.stringify([o.model, m, o.accent]), m.recolor || o.reaccent ? t : 0]);
  const away = useMemo(() => apartAt(parts), [o.model, parts.length]);
  const place = (x: THREE.Object3D, now: number) => { const p = key3(o.position, now, [0, 0, 0]), r = key3(o.rotation, now, [0, 0, 0]), s = key3(o.scale, now, [1, 1, 1]); x.position.set(p[0], p[1], p[2]); x.rotation.set((r[0] * Math.PI) / 180, (r[1] * Math.PI) / 180, (r[2] * Math.PI) / 180); x.scale.set(Math.max(s[0], 1e-4), Math.max(s[1], 1e-4), Math.max(s[2], 1e-4)); };
  if (o.scatter) return <>{parts.map((p, i) => <Obj key={i} o={{ ...p, part: p, scatter: o.scatter, position: o.position, rotation: o.rotation, scale: o.scale, shadow: undefined }} t={t} tx={tx} />)}</>;
  const move = (i: number) => (o.apart === undefined ? undefined : (x: THREE.Object3D, now: number) => { const k = keyed(o.apart, now, 0), a = parts[i].at ?? [0, 0, 0], v = away[i]; x.position.set(a[0] + v[0] * k, a[1] + v[1] * k, a[2] + v[2] * k); });
  return <group userData={{ place }}>{parts.map((p, i) => <Obj key={i} o={{ ...p, part: p, shadow: undefined, solid, move: move(i) }} t={t} tx={tx} />)}{o.form !== undefined && form < 1 ? <Dust o={o} parts={parts} col={(c) => color(c, theme)} /> : null}</group>;
};
/** Words with a thin line to a part of a 3D object. They follow the part and the camera. */
const Labels: React.FC<{ l: any; t: number; w: number; h: number; tag?: string }> = ({ l, t, w, h, tag }) => {
  const { film: { theme }, unit } = useFilm(), c = l.camera, P = new THREE.Vector3(...V3(key3(c.position, t, [0, 0, 8]))), f = new THREE.Vector3(...V3(key3(c.lookAt, t, [0, 0, 0]))).sub(P).normalize(), side = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(side, f), k = Math.tan(((c.fov ?? 35) * Math.PI) / 360), ty = role(theme, 'label');
  return <>{l.labels.map((q: any, i: number) => {
    const at = q.at ?? 0, end = q.until ?? Infinity; if (t < at || t > end) return null;
    const o = l.objects.find((x: any) => x.id === q.object), v = new THREE.Vector3(...V3(q.point ?? [0, 0, 0]));
    if (o) {
      if (o.model && q.part) { const ps = partsOf(o, t, theme), n = ps.findIndex((p: any) => p.name === q.part); if (n < 0) throw new Error(`label "${q.text}": model "${o.model}" has no part "${q.part}". It has: ${[...new Set(ps.map((p: any) => p.name).filter(Boolean))].join(', ') || 'none'}`); const p: any = ps[n], away = apartAt(ps)[n], z = keyed(o.apart, t, 0), y = p.geometry === 'loft' ? p.points.reduce((e: number, k: number[]) => e + (k[1] + k[2]) / 2, 0) / p.points.length : p.geometry === 'lathe' ? (Math.min(...p.points.map((e: number[]) => e[1])) + Math.max(...p.points.map((e: number[]) => e[1]))) / 2 : 0, mid = new THREE.Vector3(0, y, 0).applyEuler(new THREE.Euler(...V3((p.turn ?? [0, 0, 0]).map((d: number) => (d * Math.PI) / 180)))); v.add(mid).add(new THREE.Vector3((p.at?.[0] ?? 0) + away[0] * z, (p.at?.[1] ?? 0) + away[1] * z, (p.at?.[2] ?? 0) + away[2] * z)); }
      const S = key3(o.scale, t, [1, 1, 1]), R = key3(o.rotation, t, [0, 0, 0]), T = key3(o.position, t, [0, 0, 0]); v.multiply(new THREE.Vector3(...V3(S))).applyEuler(new THREE.Euler((R[0] * Math.PI) / 180, (R[1] * Math.PI) / 180, (R[2] * Math.PI) / 180)).add(new THREE.Vector3(...V3(T)));
    }
    v.sub(P); const d = v.dot(f); if (d <= 0.05) return null;
    const x = (v.dot(side) / (d * k * (w / h)) + 1) * 0.5 * w, y = (1 - v.dot(up) / (d * k)) * 0.5 * h, dir = q.side === 'left' ? -1 : 1, size = q.size ?? 34 * unit, len = (q.length ?? 130 * unit), rise = -(q.rise ?? 0), out = clamp((end - t) / 0.25), e = (from: number, dur: number) => 1 - (1 - clamp((t - at - from) / dur)) ** 4, col = color(q.color ?? 'ink', theme), dot = color(q.dot ?? 'accent', theme), g = e(0.1, 0.45), wd = e(0.32, 0.5), pad = 14 * unit;
    return <div key={i} style={{ position: 'absolute', left: x, top: y, opacity: out }}>
      <svg width={1} height={1} style={{ position: 'absolute', overflow: 'visible' }}><line x1={0} y1={0} x2={dir * len * g} y2={rise * g} stroke={col} strokeOpacity={0.75} strokeWidth={2 * unit} /><circle r={11 * unit * e(0, 0.35)} fill={dot} fillOpacity={0.25} /><circle r={5 * unit * e(0, 0.35)} fill={dot} /></svg>
      <div data-q={`${tag ?? ''}/${l.id}.label${i + 1}`} data-flags="" style={{ position: 'absolute', [dir < 0 ? 'right' : 'left']: len + pad, top: rise, transform: `translate(${(1 - wd) * -dir * 24 * unit}px, -50%)`, opacity: wd, whiteSpace: 'nowrap', textAlign: dir < 0 ? 'right' : 'left', fontFamily: fontCss(ty.font), fontWeight: q.weight ?? 560, fontSize: size, lineHeight: 1.15, letterSpacing: '-0.015em', color: col }}><span data-w="">{q.text}</span>{q.sub ? <div style={{ fontSize: size * 0.62, fontWeight: 440, letterSpacing: 0, opacity: 0.72, marginTop: 4 * unit }}><span data-w="">{q.sub}</span></div> : null}</div>
    </div>;
  })}</>;
};
/** One seamless sheet of paper: floor that curves up into the wall. */
const mirror = { map: { value: null as THREE.Texture | null }, mat: { value: new THREE.Matrix4() }, k: { value: 0 }, y: { value: 0 }, j: { value: new THREE.Vector2() } };
const mirrored = (sh: any) => { studioLight(sh); Object.assign(sh.uniforms, { mMap: mirror.map, mMat: mirror.mat, mK: mirror.k, mY: mirror.y, mJ: mirror.j });
  sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vW; void main() { vW=(modelMatrix*vec4(position,1.)).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vW; uniform sampler2D mMap; uniform mat4 mMat; uniform float mK,mY; uniform vec2 mJ; void main() {').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n if(mK>0.){vec4 q=mMat*vec4(vW,1.);vec2 c=q.xy/q.w;float far=clamp(length(vW-cameraPosition)*.05,.0,2.);vec4 r=texture2D(mMap,c+mJ*far);float f=mK*mix(.45,1.,pow(1.-clamp(normalize(cameraPosition-vW).y,0.,1.),2.))*(1.-smoothstep(.0,.5,vW.y-mY));gl_FragColor.rgb=gl_FragColor.rgb*(1.-f*r.a*.6)+min(r.rgb,vec3(6.))*f;}'); };
const Stage: React.FC<{ s: any }> = ({ s }) => {
  const { film: { theme } } = useFilm(), y = s.floor ?? -1.6, back = s.back ?? -7, R = s.curve ?? 3.5;
  const g = useMemo(() => { const p: THREE.Vector2[] = [new THREE.Vector2(26, y)]; for (let i = 0; i <= 40; i++) { const a = (i / 40) * (Math.PI / 2); p.push(new THREE.Vector2(back + R - Math.sin(a) * R, y + R - Math.cos(a) * R)); } p.push(new THREE.Vector2(back, y + 40)); const v: number[] = [], ix: number[] = [], W = 60; p.forEach((q) => v.push(-W, q.y, q.x, W, q.y, q.x)); for (let i = 0; i < p.length - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); b.setIndex(ix); b.computeVertexNormals(); return b; }, [y, back, R]);
  return <mesh geometry={g} receiveShadow userData={{ stage: true }}><meshPhysicalMaterial onBeforeCompile={mirrored} color={color(s.color, theme, '#d9c2a8')} roughness={s.roughness ?? 0.85} metalness={0} envMapIntensity={s.reflect ?? 0.15} clearcoat={s.gloss ?? 0} clearcoatRoughness={0.12} side={THREE.DoubleSide} /></mesh>;
};
const QUAD = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const Studio: React.FC<{ l: any; t: number; solid: boolean }> = ({ l, t, solid }) => {
  const { film: { theme, format }, unit, probe } = useFilm(), { gl, scene, camera, size } = useThree(), L = l.lights ?? {}, r = l.render ?? {}, c = l.camera ?? {};
  const kit = useMemo(() => {
    gl.debug.onShaderError = (g, program, vs, fs) => cancelRender(new Error(`3D layer "${l.id}" could not be drawn: ${[g.getProgramInfoLog(program), g.getShaderInfoLog(vs), g.getShaderInfoLog(fs)].filter(Boolean).join(' ').slice(0, 600)}`));
    const soft = software(); if (soft) gl.transmissionResolutionScale = 0.4;
    // Without a graphics chip the light is worked out on a smaller picture with fewer samples, or a film would take hours.
    const small = soft ? 0.5 * Math.max(0.55, Math.min(1, window.devicePixelRatio || 1)) : 1, W = Math.round(gl.domElement.width * small), H = Math.round(gl.domElement.height * small), F = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: true, samples: soft ? 0 : 2 }, F32 = { type: THREE.FloatType, format: THREE.RGBAFormat, depthBuffer: false };
    const one = new THREE.WebGLRenderTarget(W, H, F), back = l.stage?.mirror ? new THREE.WebGLRenderTarget(W >> 1, H >> 1, { ...F, samples: 0 }) : null, eye = new THREE.PerspectiveCamera(), sum = new THREE.WebGLRenderTarget(W, H, F32), blur = [1, 2, 3, 4, 5].map((i) => [0, 1].map(() => new THREE.WebGLRenderTarget(Math.max(1, W >> i), Math.max(1, H >> i), { type: THREE.HalfFloatType, depthBuffer: false })));
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false; sc.add(q);
    const mk = (fs: string, u: any, o: any = {}) => new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader: `varying vec2 u;${fs}`, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, ...o });
    const add = mk('uniform sampler2D a;uniform float k;void main(){vec4 c=texture2D(a,u);gl_FragColor=vec4(min(c.rgb,vec3(24.)),c.a)*k;}', { a: { value: null }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, transparent: true });
    // Each view through the lens is a pinhole picture; spreading it over the gap to its neighbours turns ghost lines into smooth blur. What is behind never spreads over what is in front.
    const lens = mk(`uniform sampler2D a,z;uniform float k,foc,sc,mx,turn;uniform vec2 res;
float dz(vec2 p){float d=texture2D(z,p).r;return 10./(200.-199.95*d);}float rd(float x){return min(mx,sc*abs(1./x-1./foc));}
void main(){float zc=dz(u),rc=rd(zc),S=rc;for(int i=0;i<6;i++){float g=float(i)*1.0472+turn;S=max(S,rd(dz(u+vec2(cos(g),sin(g))*mx*.6/res)));}
vec4 c=min(texture2D(a,u),vec4(24.));float w=1.;if(S>.6)for(int i=0;i<${soft ? 8 : 18};i++){float q=sqrt((float(i)+.5)/${soft ? 8 : 18}.)*S,g=float(i)*2.39996+turn;vec2 p=u+vec2(cos(g),sin(g))*q/res;float zt=dz(p),rt=rd(zt);if(zt>zc+.02)rt=min(rt,rc);float m=clamp(rt-q+1.,0.,1.);c+=min(texture2D(a,p),vec4(24.))*m;w+=m;}gl_FragColor=c/w*k;}`,
      { a: { value: null }, z: { value: null }, k: { value: 1 }, foc: { value: 1 }, sc: { value: 0 }, mx: { value: 0 }, turn: { value: 0 }, res: { value: new THREE.Vector2(W, H) } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, transparent: true });
    if (c.aperture) one.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
    const down = mk('uniform sampler2D a;uniform vec2 d;uniform float th;void main(){vec4 s=vec4(0.);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);s+=texture2D(a,u+d*float(i))*g;w+=g;}s/=w;float m=max(s.r,max(s.g,s.b));s.rgb*=smoothstep(th,th+.9,m+(th<=0.?1.:0.));gl_FragColor=s;}', { a: { value: null }, d: { value: new THREE.Vector2() }, th: { value: 0 } });
    // Film-like response: highlights roll off instead of clipping, colours keep their hue.
    const show = mk(`uniform sampler2D a,b0,b1,b2,b3,b4;uniform float ex,bl,co,sa,vi,gr,se,tm;uniform vec3 ti;uniform vec2 res;
vec3 curve(vec3 x){vec3 a=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);return clamp(a,0.,1.);}
vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec4 s=texture2D(a,u);vec3 g=(texture2D(b0,u).rgb+texture2D(b1,u).rgb+texture2D(b2,u).rgb*1.1+texture2D(b3,u).rgb*1.2+texture2D(b4,u).rgb*1.3)*.2*bl;vec3 c=(s.rgb+g)*ex*ti;
float Y=dot(c,vec3(.2126,.7152,.0722));vec3 filmic=curve(c*.72);vec3 keep=c/(1.+max(0.,Y-.7)*.55);c=mix(min(keep,vec3(1.)),filmic,tm);c=srgb(c);c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,sa);c=(c-.5)*co+.5;
vec2 q=u-.5;q.x*=res.x/res.y;c*=1.-vi*smoothstep(.35,1.05,length(q));c+=(h(gl_FragCoord.xy+se)-.5)*gr;float al=clamp(s.a+max(g.r,max(g.g,g.b))*(1.-s.a),0.,1.);gl_FragColor=vec4(clamp(c,0.,1.)*al,al);}`,
      { a: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, b4: { value: null }, ex: { value: 1 }, bl: { value: 0 }, co: { value: 1 }, sa: { value: 1 }, vi: { value: 0 }, gr: { value: 0 }, se: { value: 0 }, tm: { value: 0.6 }, ti: { value: new THREE.Vector3(1, 1, 1) }, res: { value: new THREE.Vector2(W, H) } }, { transparent: true, blending: THREE.NoBlending });
    const run = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => { q.material = m; gl.setRenderTarget(to); gl.render(sc, cam); };
    const lamp = (size: number) => { const d = new THREE.DirectionalLight('#fff', 1); d.castShadow = true; if (soft) gl.shadowMap.type = THREE.PCFShadowMap; d.shadow.mapSize.set(size, size); d.shadow.bias = -0.0006; d.shadow.normalBias = 0.02; d.shadow.radius = 1.5; const k = d.shadow.camera; k.near = 0.5; k.far = 60; return d; };
    return { back, eye, soft, W, H, one, sum, blur, add, lens, down, show, run, key: lamp(soft ? 1024 : 2048), dome: lamp(soft ? 512 : 1024), rim: lamp(soft ? 512 : 1024), spots: ((l.lights?.spots ?? []) as any[]).map((q) => { const d = new THREE.SpotLight('#fff', 1, 0, ((q.angle ?? 35) * Math.PI) / 180, q.edge ?? 0.6, 2); d.castShadow = q.shadow ?? true; d.shadow.mapSize.set(1024, 1024); d.shadow.bias = -0.0008; d.shadow.normalBias = 0.02; d.shadow.camera.near = 0.05; return d; }) };
  }, []);
  useEffect(() => { scene.add(kit.dome, kit.dome.target, kit.key, kit.key.target, kit.rim, kit.rim.target, ...kit.spots.flatMap((d) => [d, d.target])); return () => { [kit.one, kit.sum, ...kit.blur.flat()].forEach((x) => x.dispose()); }; }, []);
  useFrame(() => {
    const cam = camera as THREE.PerspectiveCamera, N = Math.max(1, Math.round(kit.soft ? Math.min(probe ? 2 : (window.devicePixelRatio || 1) < 0.9 ? 4 : 8, r.samples ?? 8) : Math.max(r.samples ?? 40, c.aperture ? 24 + Math.min(c.aperture, 6) * 8 : 0))), shut = (r.shutter ?? 0.5) / format.fps, reach = l.reach ?? 6, at = L.keyFrom ?? [4, 7, 6], dir = new THREE.Vector3(...V3(at)), tmp = new THREE.Vector3(), kc = new THREE.Color(color(L.keyColor, theme, '#ffffff')), sky = new THREE.Color(color(L.skyColor, theme, '#ffffff'));
    for (const d of [kit.key, kit.dome, kit.rim]) { const k = d.shadow.camera; if (k.right !== reach) { k.left = k.bottom = -reach; k.right = k.top = reach; k.updateProjectionMatrix(); } }
    gl.toneMapping = THREE.NoToneMapping; gl.autoClear = true; gl.setClearColor(0x000000, 0); gl.setRenderTarget(kit.sum); gl.clear();
    const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(side, dir).normalize(), D = dir.length(), size0 = (L.softness ?? 0.45) * D * 0.5;
    for (let i = 0; i < N; i++) {
      const a = halton(i, 2), b = halton(i, 3), e = halton(i, 5), f = halton(i, 7), now = t + (e - 0.5) * shut, center = V3(key3(l.around, now, [0, 0, 0]));
      scene.traverse((x) => x.userData.place?.(x, now));
      // key lamp: a point on a big soft box
      const kr = Math.sqrt(a) * size0, ka = b * Math.PI * 2; tmp.copy(dir).addScaledVector(side, Math.cos(ka) * kr).addScaledVector(up, Math.sin(ka) * kr); kit.key.position.copy(tmp).setLength(20).add(new THREE.Vector3(...center)); kit.key.target.position.set(...center); kit.key.target.updateMatrixWorld(); kit.key.color.copy(kc); kit.key.intensity = L.key ?? 2;
      // sky: one direction of the dome; the average of all of them is soft light with real contact shadows
      const y = Math.sqrt(1 - f * 0.985), rr = Math.sqrt(1 - y * y), ph = (i * 0.61803398875) * Math.PI * 2; kit.dome.position.set(Math.cos(ph) * rr * 20 + center[0], y * 20 + center[1], Math.sin(ph) * rr * 20 + center[2]); kit.dome.target.position.set(...center); kit.dome.target.updateMatrixWorld(); kit.dome.color.copy(sky); kit.dome.intensity = (L.sky ?? 1.6);
      const rf = L.rimFrom ?? [-6, 3, -6], ro = halton(i, 17) - 0.5, rq = halton(i, 19) - 0.5; kit.rim.position.set(rf[0] + ro * 4, rf[1] + rq * 3, rf[2] - ro * 4).setLength(20).add(new THREE.Vector3(...center)); kit.rim.target.position.set(...center); kit.rim.target.updateMatrixWorld(); kit.rim.color.set(color(L.rimColor, theme, '#ffffff')); kit.rim.intensity = L.rim ?? 1.2;
      kit.spots.forEach((d, n) => { const q = L.spots[n], z = q.size ?? 0.15, h = halton(i + n * 7, 11), v = halton(i + n * 7, 13) * Math.PI * 2, at = key3(q.position, now, [0, 3, 0]), w = Math.sqrt(h) * z; d.position.set(at[0] + Math.cos(v) * w, at[1], at[2] + Math.sin(v) * w); d.target.position.set(...V3(key3(q.to, now, [0, 0, 0]))); d.target.updateMatrixWorld(); d.color.set(color(q.color, theme, '#ffffff')); d.intensity = Array.isArray(q.power) ? key3(q.power.map((k: any) => [k[0], [k[1], 0, 0], k[2]]), now, [0, 0, 0])[0] : q.power ?? 20; });
      // lens
      const p = new THREE.Vector3(...V3(key3(c.position, now, [0, 0, 8]))), to = new THREE.Vector3(...V3(key3(c.lookAt, now, [0, 0, 0]))); cam.fov = c.fov ?? 35; cam.aspect = size.width / size.height; cam.near = 0.05; cam.far = 200; cam.clearViewOffset(); cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(to); cam.updateMatrixWorld();
      const ap = c.aperture ? key3([[0, [c.aperture, 0, 0]]], 0, [0, 0, 0])[0] : 0, fd = c.focus ? new THREE.Vector3(...V3(key3(c.focus, now, [0, 0, 0]))).distanceTo(p) : p.distanceTo(to);
      if (ap) { const lr = Math.sqrt((0.5 + i * 0.7548776662) % 1) * ap * 0.06, la = ((0.5 + i * 0.5698402909) % 1) * Math.PI * 2, X = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), Y = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), Z = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 2), ft = p.clone().addScaledVector(Z, -fd); cam.position.addScaledVector(X, Math.cos(la) * lr).addScaledVector(Y, Math.sin(la) * lr); cam.lookAt(ft); }
      cam.setViewOffset(kit.W, kit.H, a - 0.5, b - 0.5, kit.W, kit.H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      gl.shadowMap.needsUpdate = true; mirror.k.value = 0;
      if (kit.back) { const y = l.stage.floor ?? -1.6, e = kit.eye, d = new THREE.Vector3(); cam.getWorldDirection(d); e.position.set(cam.position.x, 2 * y - cam.position.y, cam.position.z); e.up.set(0, -1, 0); e.lookAt(cam.position.x + d.x, 2 * y - cam.position.y - d.y, cam.position.z + d.z); e.updateMatrixWorld(); e.projectionMatrix.copy(cam.projectionMatrix); e.projectionMatrixInverse.copy(cam.projectionMatrixInverse); mirror.mat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(e.projectionMatrix).multiply(e.matrixWorldInverse);
        const st: THREE.Object3D[] = []; scene.traverse((x) => { if (x.userData.stage) st.push(x); }); st.forEach((x) => (x.visible = false)); gl.setRenderTarget(kit.back); gl.clear(); gl.render(scene, e); st.forEach((x) => (x.visible = true)); gl.shadowMap.needsUpdate = true;
        const b = (l.stage.mirrorBlur ?? 0.3) * 0.09, g1 = Math.sqrt(-2 * Math.log(1 - halton(i, 23) * 0.98)) * b * 0.5, g2 = halton(i, 29) * Math.PI * 2; mirror.map.value = kit.back.texture; mirror.k.value = l.stage.mirror; mirror.y.value = y; mirror.j.value.set(Math.cos(g2) * g1 * 0.5, Math.sin(g2) * g1); }
      gl.setRenderTarget(kit.one); gl.clear(); gl.render(scene, cam);
      gl.autoClear = false; const m = ap && kit.one.depthTexture ? kit.lens : kit.add; m.uniforms.a.value = kit.one.texture; m.uniforms.k.value = 1 / N;
      if (m === kit.lens) { const v = m.uniforms, sc = ((ap * 0.06 * kit.H) / 2 / Math.tan((cam.fov * Math.PI) / 360)) * (2 / Math.sqrt(N)); v.z.value = kit.one.depthTexture; v.foc.value = fd; v.sc.value = sc; v.mx.value = Math.min(kit.H * 0.04, sc * 2); v.turn.value = i * 2.39996; }
      kit.run(m, kit.sum); gl.autoClear = true;
    }
    cam.clearViewOffset();
    const bloom = r.bloom ?? 0.35; let from: THREE.Texture = kit.sum.texture; kit.blur.forEach(([A, B], i) => { const d = kit.down.uniforms; d.a.value = from; d.th.value = i ? 0 : r.bloomFrom ?? 0.95; d.d.value.set(1 / A.width, 0); kit.run(kit.down, A); d.a.value = A.texture; d.th.value = 0; d.d.value.set(0, 1 / A.height); kit.run(kit.down, B); from = B.texture; });
    const s = kit.show.uniforms; s.a.value = kit.sum.texture; kit.blur.forEach((x, i) => { s[`b${i}`].value = x[1].texture; }); const tint = new THREE.Color(color(r.tint, theme, '#ffffff'));
    s.ex.value = r.exposure ?? 1; s.bl.value = bloom; s.co.value = r.contrast ?? 1.04; s.sa.value = r.saturation ?? 1.05; s.vi.value = r.vignette ?? 0; s.gr.value = r.grain ?? 0.012; s.se.value = Math.round(t * format.fps) % 97; s.tm.value = r.film ?? 0.6; s.ti.value.set(tint.r, tint.g, tint.b); gl.setClearColor(0x000000, 0); kit.run(kit.show, null);
  }, 1);
  return null;
};
export const withLook = (l: any) => { const k = LOOKS[l.look]; return k ? { ...l, lights: { ...k.lights, ...l.lights }, stage: l.stage === false || (!k.stage && !l.stage) ? undefined : { ...k.stage, ...l.stage }, render: { ...k.render, ...l.render } } : { ...l, stage: l.stage || undefined }; };
export const ThreeLayer: React.FC<{ l: any; t: number; w: number; h: number; tag?: string }> = ({ l: raw, t, w, h, tag }) => {
  const l = withLook(raw);
  const { film: { theme } } = useFilm();
  const tx = useTextures([...new Set(l.objects.flatMap((o: any) => [o.material?.texture, ...(o.material?.swap ?? []).map((q: any) => q[1])]).filter(Boolean))] as string[]);
  const L = l.lights ?? {}, kc = color(L.keyColor, theme, '#ffffff'), rc = color(L.rimColor, theme, '#ffffff'), fl = l.stage ? color(l.stage.color, theme, '#d9c2a8') : null;
  if (!tx) return null;
  return <><ThreeCanvas width={Math.round(w)} height={Math.round(h)} shadows="soft" gl={{ antialias: false, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true }} style={{ width: '100%', height: '100%' }}>
    <Env k={L.environment ?? 0.8} keyC={kc} rimC={rc} room={color(L.room, theme, fl ?? '#30343a')} /><ambientLight intensity={L.ambient ?? 0.12} />
    <hemisphereLight args={['#000000', fl ?? '#000000', L.bounce ?? (fl ? 0.9 : 0)]} />
    {l.stage ? <Stage s={l.stage} /> : null}
    {l.objects.map((o: any, i: number) => (o.model ? <Model key={o.id ?? i} o={o} t={t} tx={tx} /> : <Obj key={o.id ?? i} o={o} t={t} tx={tx} />))}
    <Studio l={l} t={t} solid={!!l.stage} />
  </ThreeCanvas>{l.labels ? <Labels l={l} t={t} w={w} h={h} tag={tag} /> : null}</>;
};
export { clamp, hash };
