"use strict";
// The turning Earth, the living compass and the "Hand it over or keep it?" game.
// Everything runs on this device. Still pictures stay in place if WebGL is missing.
(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const network = navigator.connection;
  const economical = network?.saveData === true || ["slow-2g", "2g"].includes(network?.effectiveType);
  let moving = !calm.matches && !economical;
  let initialized = false;
  const scenes = [];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ease = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

  function program(gl, vs, fs) {
    const p = gl.createProgram();
    for (const [type, code] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(p));
    const where = {};
    return { p, u: (n) => (where[n] ??= gl.getUniformLocation(p, n)) };
  }
  const picture = (src) =>
    new Promise((done, fail) => {
      const i = new Image();
      // Prioritize readable content and the still artwork over optional motion.
      i.fetchPriority = "low";
      i.onload = () => done(i);
      i.onerror = fail;
      i.src = src;
    });
  function texture(gl, img, repeat) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !repeat);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t;
  }
  const context = (canvas) =>
    canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true });

  // One clock for every scene. A scene off screen, or in a hidden tab, does no work.
  let last = 0,
    queued = false;
  // Phones draw at half rate to save battery.
  const gap = matchMedia("(pointer: coarse)").matches ? 30 : 0;
  function frame(now) {
    queued = false;
    if (now - last < gap) return wake();
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    let busy = false;
    for (const s of scenes) {
      if (!s.visible) continue;
      if (moving || s.dirty) s.draw(moving ? dt : 0);
      s.dirty = false;
      busy ||= moving;
    }
    if (busy) wake();
  }
  function wake() {
    if (queued || document.hidden || !scenes.length) return;
    queued = true;
    requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", () => {
    last = performance.now();
    if (!document.hidden) wake();
  });
  function addScene(canvas, limit, draw) {
    const scene = { visible: false, dirty: true, draw };
    const fit = () => {
      const w = canvas.clientWidth,
        h = canvas.clientHeight,
        k = Math.min(devicePixelRatio || 1, 2, limit / w);
      canvas.width = Math.max(1, Math.round(w * k));
      canvas.height = Math.max(1, Math.round(h * k));
      scene.dirty = true;
      wake();
    };
    const sizes = new ResizeObserver(fit);
    sizes.observe(canvas);
    const visibility = new IntersectionObserver(([e]) => {
      scene.visible = e.isIntersecting;
      scene.dirty = true;
      wake();
    });
    visibility.observe(canvas);
    canvas.addEventListener("webglcontextlost", () => {
      sizes.disconnect();
      visibility.disconnect();
      const index = scenes.indexOf(scene);
      if (index >= 0) scenes.splice(index, 1);
      canvas.closest("[data-living]")?.classList.remove("alive");
      const turns = canvas.parentNode.querySelector(".turns");
      if (turns) turns.hidden = true;
      if (canvas.closest("#figure")) $("#wave")?.remove();
    });
    fit();
    scenes.push(scene);
    return scene;
  }

  /* ---------- Earth ---------- */
  const FLAT = "#version 300 es\nin vec2 a;out vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0,1);}";
  const EARTH = `#version 300 es
precision highp float;
in vec2 v;out vec4 o;
uniform sampler2D map,ground;uniform vec2 size;uniform vec3 ball;uniform float turn,tilt,halo,time;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  vec2 d=(v*size-ball.xy)/ball.z;d.y=-d.y;
  float r2=dot(d,d),r=sqrt(r2),px=1./ball.z;
  float sun=exp(-d.x*d.x*9.)*smoothstep(-.2,.9,d.y);
  vec3 blue=vec3(.22,.55,1.),warm=vec3(1.,.86,.66);
  vec3 rim=mix(blue,warm,sun);
  float e=max(r-1.,0.),g=halo*(exp(-e*26.)*.75+exp(-e*7.)*.2)*(.45+.55*smoothstep(-1.,1.,d.y))*smoothstep(1.3,1.02,r);
  vec4 air=vec4(rim*g,g*.75);
  if(r>1.){o=air;return;}
  float z=sqrt(max(0.,1.-r2));
  vec3 n=vec3(d.x,d.y*cos(tilt)+z*sin(tilt),-d.y*sin(tilt)+z*cos(tilt));
  float lon=atan(n.x,n.z)+turn,lat=asin(clamp(n.y,-1.,1.));
  vec2 uv=vec2(lon/6.2831853+.5,.5-lat/3.14159265);
  vec2 gx=vec2(1./4096.,0.),gy=vec2(0.,1./2048.);
  
  float glow=(textureLod(map,uv+gx*3.,0.).r+textureLod(map,uv-gx*3.,0.).r+textureLod(map,uv+gy*3.,0.).r+textureLod(map,uv-gy*3.,0.).r)*.25;
  float land=textureLod(ground,uv,0.).r,city=textureLod(map,uv,0.).r;
  vec2 cell=floor(uv*vec2(8192.,4096.));
  float spark=.62+.7*hash(cell)+.16*sin(time*1.7+hash(cell+7.)*60.);
  float low=1.-z;
  vec3 c=vec3(.006,.016,.034)+vec3(.012,.04,.085)*pow(low,1.2);
  land=min(land,.42);c+=land*mix(vec3(.05,.085,.13),vec3(.34,.23,.12),.3+.4*sun)*(.5+.8*low);
  c+=vec3(1.,.72,.36)*(city*1.75*spark+glow*.8);
  c+=rim*(pow(low,3.2)*.42+pow(low,9.)*.95);
  c+=warm*land*sun*pow(low,2.)*.5;
  float a=smoothstep(1.,1.-1.6*px,r);
  o=vec4(c*a,a)+air*(1.-a);
}`;
  async function earth(canvas, { view, tilt, halo, speed, start }) {
    const gl = context(canvas);
    if (!gl) return;
    const { p, u } = program(gl, FLAT, EARTH);
    const small = innerWidth < 700;
    const [lights, soil] = await Promise.all([
      picture(small ? "earth-lights-small.webp" : "earth-lights.webp"),
      picture("earth-land.webp"),
    ]);
    const map = texture(gl, lights, true),
      ground = texture(gl, soil, true);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, "a");
    let turn = start,
      push = 0,
      time = 0,
      grab = null;
    const scene = addScene(canvas, 1800, (dt) => {
      time += dt;
      if (!grab) {
        turn += dt * (speed + push * 60);
        push *= Math.exp(-dt * 2.2);
        if (Math.abs(push) < 1e-5) push = 0;
      }
      const { width: w, height: h } = canvas,
        [x, y, r] = view(w, h);
      gl.viewport(0, 0, w, h);
      gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, ground);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, map);
      gl.uniform1i(u("ground"), 1);
      gl.uniform2f(u("size"), w, h);
      gl.uniform3f(u("ball"), x, y, r);
      gl.uniform1f(u("turn"), turn);
      gl.uniform1f(u("tilt"), tilt);
      gl.uniform1f(u("halo"), halo);
      gl.uniform1f(u("time"), time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
    canvas.closest("[data-living]").classList.add("alive");
    // Drag sideways to spin. Vertical swipes still scroll the page.
    const handle = canvas;
    handle.addEventListener("dragstart", (e) => e.preventDefault());
    handle.addEventListener("pointerdown", (e) => {
      grab = { x: e.clientX, at: turn };
      push = 0;
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener("pointermove", (e) => {
      if (!grab) return;
      const r = (view(canvas.width, canvas.height)[2] * canvas.clientWidth) / canvas.width,
        next = grab.at - (e.clientX - grab.x) / r;
      push = clamp((next - turn) * 0.6, -0.03, 0.03);
      turn = next;
      scene.dirty = true;
      wake();
    });
    for (const n of ["pointerup", "pointercancel"])
      handle.addEventListener(n, () => {
        grab = null;
        if (!moving) push = 0;
      });
    return (by) => {
      if (moving) push = by * 0.045;
      else turn += by * 0.35;
      scene.dirty = true;
      wake();
    };
  }

  /* ---------- Compass ---------- */
  const W = 1372,
    H = 972;
  const MESH = `#version 300 es
in vec2 a,t;out vec2 v;uniform vec2 move;
void main(){v=t;vec2 p=(a+move)/vec2(${W}.,${H}.)*2.-1.;gl_Position=vec4(p.x,-p.y,0,1);}`;
  const SKIN = `#version 300 es
precision mediump float;in vec2 v;out vec4 o;uniform sampler2D map;uniform float dark,shine;
void main(){vec4 c=texture(map,v);float s=exp(-pow((v.x*.8+v.y-shine)*9.,2.));
c.rgb+=c.rgb*s*.55;o=mix(c,vec4(0,0,0,c.a*.55),dark);}`;
  const DIAL = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform float time;uniform vec4 bead;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float ring(vec2 p,float R,float squash,float w){vec2 q=vec2(p.x/(R*max(abs(squash),.02)),p.y/R);float f=length(q);
 vec2 g=vec2(q.x/(R*max(abs(squash),.02)),q.y/R)/max(f,.001);return smoothstep(w,0.,abs(f-1.)/max(length(g),.001));}
void main(){
  vec2 w=v*vec2(${W}.,${H}.);
  vec2 p=(w-vec2(680.,566.))/vec2(366.,346.);float r=length(p);
  float inside=smoothstep(1.02,.99,r);
  vec3 gold=vec3(.9,.66,.32),c=mix(vec3(.105,.085,.07),vec3(.02,.022,.032),smoothstep(0.,1.,r));
  c+=gold*.17*exp(-r*r*5.)*(1.+.25*sin(time*.9));
  vec2 s=rot(time*.045)*p;float ang=atan(s.y,s.x);
  float spoke=abs(fract(ang/6.2831853*12.)-.5);
  c+=gold*.3*smoothstep(.035/max(r,.2),0.,abs(spoke-.0)*.52)*smoothstep(.3,.75,r);
  float tick=abs(fract(ang/6.2831853*72.)-.5);
  c+=gold*.62*smoothstep(.16,.05,tick)*smoothstep(.885,.895,r)*smoothstep(.945,.935,r);
  c+=gold*.35*smoothstep(.006,0.,abs(r-.875));
  vec2 g=s*13.,id=floor(g),f=fract(g)-.5;float h=hash(id);
  if(h>.72){vec2 off=(vec2(hash(id+3.),hash(id+9.))-.5)*.6;float tw=.5+.5*sin(time*1.6+h*80.);
    c+=vec3(1.,.88,.68)*smoothstep(.09,0.,length(f-off))*(.35+.65*tw);}
  float a1=time*.42,a2=-time*.31+1.1;
  c+=gold*ring(rot(.35)*p,.8,cos(a1),.016)*.95;
  c+=gold*ring(rot(1.35)*p,.7,cos(a2),.012)*.75;
  c+=gold*.8*smoothstep(.012,0.,abs(length(p-vec2(0,.02))-.79))*.35;
  vec4 outc=vec4(c*inside,inside);
  float b=length(w-bead.xy);float k=bead.z*(exp(-b*b/90.)+.42*exp(-b/22.));
  outc+=vec4(vec3(1.,.87,.6)*k,k*.6);
  o=outc;
}`;
  // The bead follows the poster's two outer loops and passes behind the ring.
  const loop = [[330, 330], [200, 368], [80, 438], [36, 505], [62, 580], [190, 690], [350, 785]];
  const along = (t) => {
    const n = loop.length - 1,
      i = Math.min(n - 1, Math.floor(t * n)),
      f = t * n - i,
      at = (k) => loop[clamp(k, 0, n)],
      out = [0, 1].map((k) => {
        const [a, b, c, d] = [at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k]];
        return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3);
      });
    return out;
  };
  async function compass(canvas, host) {
    const gl = context(canvas);
    if (!gl) return;
    const [ringImg, manImg] = await Promise.all([picture("compass-ring.webp"), picture("compass-man.webp")]);
    const mesh = program(gl, MESH, SKIN),
      dial = program(gl, FLAT, DIAL),
      ringMap = texture(gl, ringImg),
      manMap = texture(gl, manImg);
    const NX = 72,
      NY = 48,
      rest = [],
      index = [];
    for (let j = 0; j <= NY; j++)
      for (let i = 0; i <= NX; i++) rest.push([320 + (720 * i) / NX, 290 + (650 * j) / NY]);
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const k = j * (NX + 1) + i;
        index.push(k, k + 1, k + NX + 1, k + 1, k + NX + 2, k + NX + 1);
      }
    const make = (type, data, use) => {
      const b = gl.createBuffer();
      gl.bindBuffer(type, b);
      gl.bufferData(type, data, use);
      return b;
    };
    const live = new Float32Array(rest.length * 2),
      liveBuf = make(gl.ARRAY_BUFFER, live, gl.DYNAMIC_DRAW),
      restUV = make(gl.ARRAY_BUFFER, new Float32Array(rest.flatMap(([x, y]) => [x / W, y / H])), gl.STATIC_DRAW),
      order = make(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW),
      full = make(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW),
      quad = make(gl.ARRAY_BUFFER, new Float32Array([0, 0, W, 0, 0, H, W, H]), gl.STATIC_DRAW),
      quadUV = make(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    // Joint weights are worked out once from the resting drawing.
    const bones = rest.map(([x, y]) => {
      const left = x < 680,
        away = left ? 680 - x : x - 680,
        arm = ease(44, 92, away) * (1 - ease(462, 500, y));
      return {
        left,
        arm,
        fore: arm * ease(158, 206, away),
        head: (1 - ease(372, 404, y)) * (1 - ease(50, 66, away)),
        up: 1 - ease(640, 890, y),
        chest: ease(400, 450, y) * (1 - ease(540, 620, y)) * (1 - ease(80, 110, away)),
      };
    });
    // Reuse the scratch point and pivots across all 3,577 vertices and frames.
    const point = [0, 0], neck = [680, 400];
    const leftElbow = [498, 432], rightElbow = [862, 428];
    const leftShoulder = [618, 432], rightShoulder = [742, 432];
    const spin = (p, c, a) => {
      const s = Math.sin(a),
        k = Math.cos(a),
        x = p[0] - c[0],
        y = p[1] - c[1];
      p[0] = c[0] + x * k - y * s;
      p[1] = c[1] + x * s + y * k;
    };
    let time = 0,
      greet = -1;
    const wave = () => {
      if (greet < 0 || greet > 3.4) greet = 0;
      scene.dirty = true;
      wake();
    };
    const attr = (prog, name, buf) => {
      const l = gl.getAttribLocation(prog, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    };
    const scene = addScene(canvas, 1372, (dt) => {
      time += dt;
      if (greet >= 0) {
        greet += dt;
        if (greet > 3.6) greet = -1;
      } else if (time > 1.4 && time - dt <= 1.4) greet = 0;
      const hello = greet < 0 ? 0 : ease(0, 0.6, greet) * (1 - ease(2.8, 3.5, greet)),
        // Every twelve seconds he reaches up, like the old drawing.
        beat = time % 12,
        reach = ease(6, 7.6, beat) * (1 - ease(9, 10.8, beat)) * (1 - hello),
        idle = Math.sin(time * 0.9) * 0.045,
        sway = Math.sin(time * 0.55) * 9 * (1 - reach),
        breath = Math.sin(time * 1.5),
        lift = -reach * 9 - breath * 1.6,
        L = 0.42 * reach + idle - hello * 0.1,
        R = -(0.42 * reach) + Math.sin(time * 0.9 + 0.7) * 0.045 - hello * 0.86,
        Lf = 0.12 * reach + Math.sin(time * 0.9 - 0.8) * 0.06,
        Rf = -0.12 * reach - hello * (0.42 + Math.sin(greet * 9.5) * 0.36),
        nod = Math.sin(time * 0.6 + 1) * 0.045 + hello * 0.1;
      rest.forEach(([x, y], i) => {
        const b = bones[i], p = point;
        p[0] = x;
        p[1] = y;
        if (b.chest) p[0] = 680 + (x - 680) * (1 + 0.012 * breath * b.chest);
        if (b.fore) spin(p, b.left ? leftElbow : rightElbow, (b.left ? Lf : Rf) * b.fore);
        if (b.arm) spin(p, b.left ? leftShoulder : rightShoulder, (b.left ? L : R) * b.arm);
        if (b.head) spin(p, neck, nod * b.head);
        live[i * 2] = p[0] + sway * b.up;
        live[i * 2 + 1] = p[1] + lift * b.up;
      });
      const trip = (time * 0.13) % 1,
        side = trip < 0.5,
        t = (trip * 2) % 1,
        [bx, by] = along(side ? t : 1 - t),
        fade = ease(0, 0.1, t) * (1 - ease(0.9, 1, t));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const back = () => {
        gl.useProgram(dial.p);
        attr(dial.p, "a", full);
        gl.uniform1f(dial.u("time"), time);
        gl.uniform4f(dial.u("bead"), side ? bx : 1356 - bx, by, fade, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      back();
      gl.useProgram(mesh.p);
      gl.uniform2f(mesh.u("move"), 0, 0);
      gl.uniform1f(mesh.u("dark"), 0);
      gl.uniform1f(mesh.u("shine"), ((time * 0.22) % 1.6) * 2 - 0.4);
      attr(mesh.p, "a", quad);
      attr(mesh.p, "t", quadUV);
      gl.bindTexture(gl.TEXTURE_2D, ringMap);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindBuffer(gl.ARRAY_BUFFER, liveBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, live);
      attr(mesh.p, "a", liveBuf);
      attr(mesh.p, "t", restUV);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order);
      gl.bindTexture(gl.TEXTURE_2D, manMap);
      gl.uniform2f(mesh.u("move"), 7, 9);
      gl.uniform1f(mesh.u("dark"), 1);
      gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
      gl.uniform2f(mesh.u("move"), 0, 0);
      gl.uniform1f(mesh.u("dark"), 0);
      gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
    });
    host.classList.add("alive");
    const button = $("#wave");
    if (button) {
      button.hidden = !moving;
      button.dataset.ready = "yes";
      button.onclick = wave;
    }
    host.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && moving && wave());
  }

  /* ---------- Motion switch ---------- */
  const toggles = [...document.querySelectorAll("#motion, .motion")];
  function setMotion(on) {
    moving = on;
    document.documentElement.classList.toggle("still", !on);
    for (const toggle of toggles) toggle.textContent = on ? "Pause motion" : "Play motion";
    // The wave never overrides a visitor who asked for stillness.
    const hello = $("#wave");
    if (hello?.dataset.ready) hello.hidden = !on;
    if (on && !initialized) startScenes();
    last = performance.now();
    wake();
  }
  for (const toggle of toggles) {
    toggle.hidden = false;
    toggle.onclick = () => setMotion(!moving);
  }
  calm.addEventListener("change", () => setMotion(!calm.matches && !economical));

  /* ---------- Hand it over, or keep it? ---------- */
  function game(root) {
    const rounds = JSON.parse(root.dataset.rounds),
      card = $(".choice", root),
      art = $("img", card),
      task = $(".task", card),
      count = $(".count", root),
      reply = $(".reply", root),
      line = $(".said", root),
      more = $(".more", root),
      next = $(".next", root),
      end = $(".end", root),
      pick = $(".pick", root);
    let at = 0,
      gave = 0,
      open = true,
      drag = null;
    // Said by screen readers, where the tilt and glow say it on screen.
    const whisper = (where, words) => {
      const s = document.createElement("span");
      s.className = "sr";
      s.textContent = words;
      where.prepend(s);
    };
    function show(focus) {
      const r = rounds[at];
      open = true;
      art.src = "obj-" + r.slug + ".webp";
      task.textContent = r.task;
      whisper(task, "Job " + (at + 1) + " of " + rounds.length + ". ");
      count.textContent = at + 1 + " of " + rounds.length;
      reply.hidden = true;
      end.hidden = true;
      pick.hidden = card.hidden = count.hidden = false;
      card.className = "choice";
      card.style.transform = "";
      if (focus) task.focus();
    }
    function choose(give) {
      if (!open) return;
      open = false;
      drag = null;
      card.classList.remove("held");
      card.dataset.lean = "";
      const r = rounds[at];
      if (give) gave++;
      card.style.transform = "";
      card.classList.add(give ? "given" : "kept");
      line.textContent = give ? r.hand : r.keep;
      whisper(line, give ? "You handed it to AI. " : "You kept it. ");
      more.href = r.slug + ".html";
      more.textContent = "Read “" + r.title + "”";
      next.textContent = at + 1 < rounds.length ? "Next one →" : "See how you split them →";
      pick.hidden = true;
      reply.hidden = false;
      line.focus();
    }
    $(".hand", root).onclick = () => choose(true);
    $(".keep", root).onclick = () => choose(false);
    next.onclick = () => {
      if (++at < rounds.length) return show(true);
      pick.hidden = reply.hidden = card.hidden = count.hidden = true;
      end.hidden = false;
      end.style.setProperty("--gave", gave);
      $(".split-line", end).textContent =
        "You’d hand over " + gave + " and keep " + (rounds.length - gave) + ".";
      $(".split-line", end).focus();
    };
    const reset = (focus) => {
      at = gave = 0;
      show(focus);
    };
    $(".again", root).onclick = () => reset(true);
    addEventListener("pageshow", (e) => e.persisted && reset(false));
    card.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary) {
        drag = null;
        card.classList.remove("held");
        card.dataset.lean = "";
        if (open) card.style.transform = "";
        return;
      }
      if (!open || e.button) return;
      drag = e.clientX;
      card.setPointerCapture(e.pointerId);
      card.classList.add("held");
    });
    card.addEventListener("pointermove", (e) => {
      if (drag === null || !e.isPrimary) return;
      const x = e.clientX - drag;
      card.style.transform = "translateX(" + x + "px) rotate(" + clamp(x / 18, -14, 14) + "deg)";
      card.dataset.lean = x < -90 ? "hand" : x > 90 ? "keep" : "";
    });
    for (const n of ["pointerup", "pointercancel"])
      card.addEventListener(n, (e) => {
        if (drag === null || !e.isPrimary) return;
        const x = e.clientX - drag;
        drag = null;
        card.classList.remove("held");
        card.dataset.lean = "";
        if (n === "pointerup" && Math.abs(x) > 90) choose(x < 0);
        else card.style.transform = "";
      });
    root.hidden = false;
    show(false);
  }
  if ($("#choose")) game($("#choose"));

  /* ---------- Message tiles lean towards the pointer ---------- */
  if (matchMedia("(hover: hover)").matches)
    for (const a of document.querySelectorAll(".cards a")) {
      a.addEventListener("pointermove", (e) => {
        if (!moving) return;
        const b = a.getBoundingClientRect();
        a.style.setProperty("--ry", ((e.clientX - b.left) / b.width - 0.5) * 16 + "deg");
        a.style.setProperty("--rx", (0.5 - (e.clientY - b.top) / b.height) * 12 + "deg");
      });
      a.addEventListener("pointerleave", () => {
        a.style.removeProperty("--ry");
        a.style.removeProperty("--rx");
      });
    }

  /* ---------- Start ---------- */
  // A reduced-motion or data-saving visit starts with still artwork.
  // An explicit Play action initializes the GPU resources only once.
  function startScenes() {
    initialized = true;
    if (!window.ResizeObserver || !window.IntersectionObserver) {
      for (const toggle of toggles) toggle.hidden = true;
      return;
    }
    const quiet = (p) => p.catch((e) => console.warn("Still picture kept.", e));
    const sky = $("#sky"),
      figure = $("#figure"),
      globe = $("#globe");
    if (figure) quiet(compass($("canvas", figure), figure));
    // The same circle as the painted horizon in earth.webp (1536 by 1024).
    const orbit = $(".orbit canvas");
    if (orbit) quiet(earth(orbit, {
      view: (w,h) => [w*.5,h*.87,Math.min(w*.6,h*.79)],
      tilt: .42, halo: 1, speed: -.09, start: 2.6
    }));
    if (sky)
      quiet(
        earth($("canvas", sky), {
          view: (w) => [w * 0.4961, w * 1.3921, w * 1.1563],
          tilt: -0.72,
          halo: 0,
          speed: -0.022,
          start: 2.35,
        }),
      );
    if (globe)
      new IntersectionObserver(
        ([e], o) => {
          if (!e.isIntersecting) return;
          o.disconnect();
          quiet(
            earth($("canvas", globe), {
              view: (w, h) => [w * 0.5, h * 0.53, Math.min(w * 0.42, h * 0.345)],
              tilt: 0.42,
              halo: 1,
              speed: -0.12,
              start: 2.6,
            }).then((spin) => {
              if (!spin) return;
              const box = $(".turns", globe);
              box.hidden = false;
              $(".west", box).onclick = () => spin(1);
              $(".east", box).onclick = () => spin(-1);
            }),
          );
        },
        { rootMargin: "600px" },
      ).observe(globe);
  }
  if (moving && document.readyState !== "complete") {
    addEventListener("load", () => setMotion(moving), {once: true});
  } else setMotion(moving);
})();
