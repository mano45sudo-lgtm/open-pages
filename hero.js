// The front-page background: a field of small round dots. A star shows as one
// brighter edge that dissolves inward, and faint star-shaped ripples leave it. Drawn in one WebGL shader.
(() => {
  const canvas = document.getElementById("field"), intro = canvas.parentElement, root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const gl = canvas.getContext("webgl", { antialias: false, alpha: true });
  if (!gl) return;

  const fragment = `precision highp float;
uniform vec2 size, center, pointer; uniform vec4 words; uniform vec3 amber, grey;
uniform float dpr, cell, radius, time, reveal, touch;
float star(vec2 p){ // signed distance to a five-pointed star of radius 1
  vec2 k1=vec2(.809017,-.587785), k2=vec2(-k1.x,k1.y);
  p.x=abs(p.x); p-=2.*max(dot(k1,p),0.)*k1; p-=2.*max(dot(k2,p),0.)*k2; p.x=abs(p.x); p.y-=1.;
  vec2 ba=.5*vec2(-k1.y,k1.x)-vec2(0.,1.); float h=clamp(dot(p,ba)/dot(ba,ba),0.,1.);
  return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y);
}
void main(){
  vec2 at=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;
  vec2 dot_=(floor(at/cell)+.5)*cell, p=(dot_-center)/radius;
  float a=sin(time*.25)*.16, c=cos(a), s=sin(a);
  float d=star(mat2(c,-s,s,c)*vec2(p.x,-p.y))-.05;
  float inside=smoothstep(.03,-.05,d), glow=inside*mix(.22,1.,exp(-max(-d,0.)*6.5));
  float wave=pow(.5+.5*cos((d*1.7-time*.22)*6.28318),3.)*exp(-max(d,0.)*.8)*.75;
  float r=mix(.09+.17*wave, .1+.24*glow, inside);
  float near=exp(-dot(dot_-pointer,dot_-pointer)/9000.)*touch;
  r+=near*.16*(1.-inside);
  r*=smoothstep(0.,.5,reveal-length(p)); // spreads out from the star on arrival
  vec2 q=abs(dot_-words.xy)-words.zw;    // clear space around the title and search
  r*=smoothstep(4.,110.,length(max(q,0.)));
  r*=smoothstep(56.,120.,dot_.y)*smoothstep(size.y,size.y-130.,dot_.y);
  float edge=(r*cell-length(at-dot_))*dpr, alpha=clamp(edge+.5,0.,1.)*step(.02,r);
  float warm=clamp(inside*(.35+glow)+wave*exp(-max(d,0.)*.35)+near,0.,1.);
  alpha*=mix(.45,1.,warm);
  gl_FragColor=vec4(mix(grey,amber,warm)*alpha,alpha);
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
  const u = new Proxy({}, { get: (cache, name) => (cache[name] ??= gl.getUniformLocation(program, name)) });

  let visible = false, frame = 0, last = 0, born, touch = 0, over = false;
  const pointer = { x: 0, y: 0 }, eased = { x: 0, y: 0 };

  function measure() {
    // As wide as the page without its scrollbar, which CSS alone cannot say.
    canvas.style.width = `${root.clientWidth}px`;
    canvas.style.left = `${(intro.clientWidth - root.clientWidth) / 2}px`;
    const box = canvas.getBoundingClientRect(), hero = intro.getBoundingClientRect();
    if (!box.width) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), phone = box.width <= 600;
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const title = intro.querySelector(".title").getBoundingClientRect(), form = intro.querySelector("form").getBoundingClientRect();
    const radius = phone ? 96 : Math.min(185, (hero.right - form.right - 40) / 2);
    const text = { left: form.left, right: form.right, top: title.top, bottom: form.bottom };
    gl.uniform1f(u.dpr, dpr);
    gl.uniform1f(u.cell, phone ? 7 : 9);
    gl.uniform1f(u.radius, radius);
    gl.uniform2f(u.size, box.width, box.height);
    gl.uniform2f(u.center, hero.right - box.left - radius - (phone ? 6 : 0), phone ? 186 : (text.top + text.bottom) / 2 - box.top + 14);
    gl.uniform4f(u.words, (text.left + text.right) / 2 - box.left, (text.top + text.bottom) / 2 - box.top, (text.right - text.left) / 2, (text.bottom - text.top) / 2);
    redraw();
  }
  const rgb = (value) => value.match(/[\d.]+/g).slice(0, 3).map((v) => v / 255);
  function draw(now) {
    born ??= now;
    const age = still.matches ? 99 : (now - born) / 1000, style = getComputedStyle(canvas);
    touch += ((over && !still.matches ? 1 : 0) - touch) * 0.12;
    eased.x += (pointer.x - eased.x) * 0.22;
    eased.y += (pointer.y - eased.y) * 0.22;
    gl.uniform1f(u.time, still.matches ? 1 : age);
    gl.uniform1f(u.reveal, 9 * (1 - (1 - Math.min(age / 2.2, 1)) ** 2));
    gl.uniform1f(u.touch, touch);
    gl.uniform2f(u.pointer, eased.x, eased.y);
    gl.uniform3f(u.amber, ...rgb(style.color));
    gl.uniform3f(u.grey, ...rgb(style.borderTopColor));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function tick(now) {
    frame = 0;
    if (now - last > 30) { last = now; draw(now); }
    if (!still.matches) wake();
  }
  // Runs only while the front page's top section is on screen.
  function wake() { if (!frame && visible) frame = requestAnimationFrame(tick); }
  function redraw() { last = 0; wake(); }

  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) measure(); }).observe(canvas);
  new ResizeObserver(measure).observe(root);
  document.fonts.ready.then(measure);
  new MutationObserver(redraw).observe(root, { attributeFilter: ["data-theme"] });
  still.addEventListener("change", redraw);
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || !visible) return;
    const box = canvas.getBoundingClientRect();
    pointer.x = e.clientX - box.left;
    pointer.y = e.clientY - box.top;
    if (!over && touch < 0.02) Object.assign(eased, pointer);
    over = pointer.y < box.height;
  }, { passive: true });
  root.addEventListener("pointerleave", () => { over = false; });
})();
