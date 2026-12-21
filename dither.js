// Small 3D shapes drawn as ordered (Bayer) dots. One hidden WebGL canvas renders them all.
// Usage: <canvas data-shape="star" data-cells="100">, then window.dither().
(() => {
  const shapes = { star: 0, robot: 1, prompt: 2, mug: 3 };
  const still = matchMedia("(prefers-reduced-motion: reduce)"), root = document.documentElement;
  const MAX = 240, gl = Object.assign(document.createElement("canvas"), { width: MAX, height: MAX }).getContext("webgl", { antialias: false });
  if (!gl) return (window.dither = () => {});

  const fragment = `precision highp float;
uniform float n, yaw, grow, dark; uniform int shape; uniform vec2 light; uniform vec3 ink;
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float box(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float seg(vec2 p, vec2 a, vec2 b){ vec2 q=p-a, d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)); }
float slab(float d, float z, float h, float r){ vec2 w=vec2(d,abs(z)-h)+r; return min(max(w.x,w.y),0.)+length(max(w,0.))-r; }
float star(vec2 p){
  vec2 k1=vec2(.809017,-.587785), k2=vec2(-k1.x,k1.y); float r=1.02;
  p.x=abs(p.x); p-=2.*max(dot(k1,p),0.)*k1; p-=2.*max(dot(k2,p),0.)*k2; p.x=abs(p.x); p.y-=r;
  vec2 ba=.48*vec2(-k1.y,k1.x)-vec2(0.,1.); float h=clamp(dot(p,ba)/dot(ba,ba),0.,r);
  return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y);
}
float map(vec3 p){
  if(shape==0) return (star(p.xy)+abs(p.z)*.95)*.7-.03;
  if(shape==1){
    p.y+=.16;
    float d=box(p,vec3(.72,.54,.46),.2);
    d=min(d,box(vec3(abs(p.x)-.79,p.y,p.z),vec3(.08,.2,.18),.05));
    d=min(d,max(length(p.xz)-.045,abs(p.y-.66)-.18));
    return min(d,length(p-vec3(0.,.92,0.))-.13);
  }
  if(shape==2){
    float d=min(seg(p.xy,vec2(-.72,.5),vec2(-.16,0.)),seg(p.xy,vec2(-.16,0.),vec2(-.72,-.5)));
    return slab(min(d,seg(p.xy,vec2(.18,-.5),vec2(.76,-.5)))-.15,p.z,.2,.05);
  }
  p.x+=.16; p.y+=.05;
  float r=length(p.xz), d=slab(r-.56,p.y,.62,.08);
  d=max(d,-max(r-.45,.5-p.y-.98));
  float handle=length(vec2(length((p.xy-vec2(.6,.02))*vec2(1.,.95))-.3,p.z))-.085;
  return min(d,max(handle,.5-r));
}
vec3 turn(vec3 p){ if(shape==3) p.yz*=rot(-.42); else if(shape==0){ p.xy*=rot(.2); p.yz*=rot(-.2); } else p.yz*=rot(-.12); p.xz*=rot(yaw); return p; }
float scene(vec3 p){ return map(turn(p)); }
float bayer2(vec2 a){ a=floor(a); return fract(a.x/2.+a.y*a.y*.75); }
float bayer8(vec2 a){ return bayer2(a*.25)*.0625+bayer2(a*.5)*.25+bayer2(a); }
void main(){
  vec2 uv=(gl_FragCoord.xy*2.-n)/n;
  vec3 ro=vec3(uv*.86,3.), rd=normalize(vec3(uv*.1,-1.));
  if(shape==0){ ro=vec3(0.,0.,2.3); rd=normalize(vec3(uv*.62,-1.)); } // a close, wide lens
  float t=.6; float d; bool hit=false;
  for(int i=0;i<56;i++){ d=scene(ro+rd*t); if(d<.004){hit=true;break;} t+=d*.85; if(t>5.)break; }
  if(!hit) discard;
  vec3 p=ro+rd*t; vec2 e=vec2(.006,0.);
  vec3 nor=normalize(vec3(scene(p+e.xyy)-scene(p-e.xyy),scene(p+e.yxy)-scene(p-e.yxy),scene(p+e.yyx)-scene(p-e.yyx)));
  float lit=max(dot(nor,normalize(vec3(light,1.))),0.);
  float tone=shape==0 ? .1+.82*lit*lit : .16+.8*lit*lit;
  tone=mix(1.-tone*.86,tone,dark);
  if(shape==0) tone*=mix(.35,1.,smoothstep(-.9,.5,p.z)); // further away is fainter
  if(shape==1){ // eyes and mouth
    vec3 q=turn(p)+vec3(0.,.16,0.);
    float face=min(length(vec2(abs(q.x)-.28,q.y-.1))-.13, seg(q.xy,vec2(-.2,-.25),vec2(.2,-.25))-.045);
    if(q.z>.3 && face<0.) tone=1.-dark;
  }
  if(tone*grow<=bayer8(gl_FragCoord.xy)*.98+.01) discard;
  gl_FragColor=vec4(ink,1.);
}`;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}"], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(["n", "yaw", "grow", "dark", "shape", "light", "ink"].map((u) => [u, gl.getUniformLocation(program, u)]));

  const items = new Map(), visible = new Set();
  let pointer = null, frame = 0, last = 0;
  const ease = (x) => 1 - (1 - Math.min(Math.max(x, 0), 1)) ** 4;

  function draw(canvas, now) {
    const s = items.get(canvas), n = canvas.width, moving = !still.matches;
    s.born ??= now;
    const rest = [-0.55, 0.75];
    let light = rest;
    if (moving && pointer) {
      const r = canvas.getBoundingClientRect(), clamp = (v) => Math.max(-1.2, Math.min(1.2, v));
      light = [clamp((pointer.x - r.left - r.width / 2) / 320), clamp((r.top + r.height / 2 - pointer.y) / 320)];
    }
    s.light = s.light && moving ? s.light.map((v, i) => v + (light[i] - v) * 0.14) : light;
    // Nearer layers shift more than distant ones as the pointer moves.
    if (canvas.dataset.depth) canvas.style.translate = s.light.map((v, i) => `${((v - rest[i]) * canvas.dataset.depth * (i ? 0.6 : -1)).toFixed(1)}px`).join(" ");
    const spin = s.spin ? ease((now - s.spin) / 1100) * Math.PI * 2 : 0;
    gl.viewport(0, 0, n, n);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(at.n, n);
    const sway = moving ? Math.sin((now - s.born) / 1700 + 0.6) : 0.7, arrive = moving ? 1 - ease((now - s.born) / 1600) : 0;
    gl.uniform1f(at.yaw, canvas.dataset.shape === "star" ? 0.62 + sway * 0.16 + arrive * 1.5 : sway * 0.55 + spin);
    gl.uniform1f(at.grow, moving ? ease((now - s.born) / 900) : 1);
    gl.uniform1f(at.dark, root.dataset.theme === "dark" ? 1 : 0);
    gl.uniform1i(at.shape, shapes[canvas.dataset.shape]);
    gl.uniform2f(at.light, ...s.light);
    gl.uniform3f(at.ink, ...getComputedStyle(canvas).color.match(/[\d.]+/g).slice(0, 3).map((v) => v / 255));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    s.ctx.clearRect(0, 0, n, n);
    s.ctx.drawImage(gl.canvas, 0, MAX - n, n, n, 0, 0, n, n);
  }
  function tick(now) {
    frame = 0;
    if (now - last > 38) { last = now; for (const c of visible) draw(c, now); } // about 24 frames a second
    if (!still.matches) wake();
  }
  // Runs only while a shape is on screen; the browser pauses it in background tabs.
  function wake() { if (!frame && visible.size) frame = requestAnimationFrame(tick); }
  const watcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) isIntersecting && items.has(target) ? visible.add(target) : visible.delete(target);
    last = 0;
    wake();
  });
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") pointer = { x: e.clientX, y: e.clientY }; }, { passive: true });
  const redraw = () => { last = 0; wake(); };
  still.addEventListener("change", redraw);
  new MutationObserver(redraw).observe(root, { attributeFilter: ["data-theme"] });

  window.dither = () => {
    for (const c of items.keys()) if (!c.isConnected) { watcher.unobserve(c); visible.delete(c); items.delete(c); }
    for (const c of document.querySelectorAll("canvas[data-shape]")) {
      if (items.has(c)) continue;
      c.width = c.height = Math.min(Number(c.dataset.cells), MAX);
      const state = { ctx: c.getContext("2d") };
      items.set(c, state);
      watcher.observe(c);
      const turn = () => { const now = performance.now(); if (!state.spin || now - state.spin > 1100) state.spin = now; };
      const host = c.closest("a") ?? c;
      host.addEventListener("pointerenter", turn);
      host.addEventListener("focus", turn);
    }
  };
})();
