// The front-page background: small round dots that drift in from both sides like a
// soft swell and fade out before they reach the title and search. One WebGL shader.
(() => {
  const canvas = document.getElementById("field"), intro = canvas.parentElement, root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const gl = canvas.getContext("webgl", { antialias: false, alpha: true });
  if (!gl) return;

  const fragment = `precision highp float;
uniform vec2 size, pointer; uniform vec4 words; uniform vec3 amber, grey;
uniform float dpr, cell, time, reveal, touch, narrow;
void main(){
  vec2 at=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;
  vec2 dot_=(floor(at/cell)+.5)*cell, p=dot_/110.;
  float side=abs(dot_.x-words.x)/(size.x*.5);
  side=max(side,narrow*abs(dot_.y-words.y)/(size.y*.42)); // on phones, above and below too
  float swell=.5+.5*sin(p.x*.55+1.5*sin(p.y*.5+time*.16)+.9*sin(p.x*.32-p.y*.4-time*.11)+time*.13);
  float crest=swell*swell*swell;
  float r=(.07+.2*crest)*smoothstep(.12,1.05,side);
  float near=exp(-dot(dot_-pointer,dot_-pointer)/9000.)*touch;
  r+=near*.16;
  r*=smoothstep(0.,.6,reveal-1.+side); // arrives from the sides
  vec2 q=abs(dot_-words.xy)-words.zw;    // clear space around the title and search
  r*=smoothstep(8.,mix(170.,80.,narrow),length(max(q,0.)));
  r*=smoothstep(56.,120.,dot_.y)*smoothstep(size.y,size.y-130.,dot_.y);
  float edge=(r*cell-length(at-dot_))*dpr, alpha=clamp(edge+.5,0.,1.)*smoothstep(.015,.085,r);
  float warm=clamp(crest*crest*.9+near,0.,1.);
  alpha*=mix(.4,.95,warm);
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

  let visible = false, frame = 0, last = 0, drawn = 0, born, touch = 0, over = false, colors;
  const pointer = { x: 0, y: 0 }, eased = { x: 0, y: 0 };

  function measure() {
    // As wide as the page without its scrollbar, which CSS alone cannot say.
    canvas.style.width = `${root.clientWidth}px`;
    canvas.style.left = `${(intro.clientWidth - root.clientWidth) / 2}px`;
    const box = canvas.getBoundingClientRect();
    if (!box.width) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), phone = box.width <= 600;
    const width = Math.round(box.width * dpr), height = Math.round(box.height * dpr);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    const title = intro.querySelector(".title").getBoundingClientRect(), form = intro.querySelector("form").getBoundingClientRect();
    const text = { left: Math.min(form.left, title.left), right: Math.max(form.right, title.right), top: title.top, bottom: form.bottom };
    gl.uniform1f(u.dpr, dpr);
    gl.uniform1f(u.narrow, phone ? 1 : 0);
    gl.uniform1f(u.cell, phone ? 8 : 10);
    gl.uniform2f(u.size, box.width, box.height);
    gl.uniform4f(u.words, (text.left + text.right) / 2 - box.left, (text.top + text.bottom) / 2 - box.top, (text.right - text.left) / 2, (text.bottom - text.top) / 2);
    redraw();
  }
  const rgb = (value) => value.match(/[\d.]+/g).slice(0, 3).map((v) => v / 255);
  function draw(now) {
    born ??= now;
    const age = still.matches ? 99 : (now - born) / 1000;
    if (!colors) { const style = getComputedStyle(canvas); colors = [rgb(style.color), rgb(style.borderTopColor)]; }
    // Eased by time, not by frame, so the glow moves alike on every screen.
    const step = Math.min(now - drawn, 100) / 33, follow = 1 - 0.78 ** step;
    drawn = now;
    touch += ((over && !still.matches ? 1 : 0) - touch) * (1 - 0.88 ** step);
    eased.x += (pointer.x - eased.x) * follow;
    eased.y += (pointer.y - eased.y) * follow;
    gl.uniform1f(u.time, still.matches ? 1 : age);
    gl.uniform1f(u.reveal, 1.7 * (1 - (1 - Math.min(age / 1.6, 1)) ** 3));
    gl.uniform1f(u.touch, touch);
    gl.uniform2f(u.pointer, eased.x, eased.y);
    gl.uniform3f(u.amber, ...colors[0]);
    gl.uniform3f(u.grey, ...colors[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function tick(now) {
    frame = 0;
    // Every frame while arriving or following the pointer; the slow drift needs only 30 a second.
    const following = Math.abs(over - touch) > 0.01 || (over && Math.hypot(pointer.x - eased.x, pointer.y - eased.y) > 0.5);
    if (following || now - born < 2000 || now - last > 30) { last = now; draw(now); }
    if (!still.matches) wake();
  }
  // Runs only while the front page's top section is on screen.
  function wake() { if (!frame && visible) frame = requestAnimationFrame(tick); }
  function redraw() { last = 0; wake(); }

  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) measure(); }).observe(canvas);
  new ResizeObserver(measure).observe(root);
  document.fonts.ready.then(measure);
  new MutationObserver(() => { colors = null; redraw(); }).observe(root, { attributeFilter: ["data-theme"] });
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
