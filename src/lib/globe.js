/* WebGL globe with city arcs. Returns a function that stops and removes it. */
export function createGlobe(host, textureUrl) {
  let observer,
    box,
    cv,
    c2,
    gl,
    U,
    ctx,
    W = 0,
    H = 0,
    ready = false,
    raf = 0,
    t0 = performance.now(),
    rot = 0,
    stars = [];
  const RM = matchMedia('(prefers-reduced-motion: reduce)'),
    TILT = 0.52;
  const C = [
      [17.4, 78.5],
      [28.6, 77.2],
      [25.2, 55.3],
      [51.5, -0.1],
      [1.35, 103.8],
      [35.7, 139.7],
      [50.1, 8.7],
      [-1.3, 36.8],
      [55.7, 37.6],
      [41, 29],
      [39.9, 116.4],
      [40.7, -74],
      [60.2, 24.9],
      [43.2, 76.9],
    ],
    R = [
      [0, 3],
      [0, 4],
      [0, 2],
      [0, 5],
      [1, 8],
      [1, 6],
      [2, 7],
      [3, 11],
      [9, 10],
      [12, 5],
      [13, 3],
      [0, 10],
      [8, 5],
      [6, 12],
    ];
  const vec = ([la, lo]) => {
    la *= Math.PI / 180;
    lo *= Math.PI / 180;
    return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
  };
  const ARC = R.map(([a, b], k) => {
    const p = vec(C[a]),
      q = vec(C[b]),
      w = Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))),
      pts = [];
    for (let i = 0; i <= 26; i++) {
      const s = i / 26,
        h = 1 + Math.sin(Math.PI * s) * w * 0.16,
        x = Math.sin((1 - s) * w) / Math.sin(w),
        y = Math.sin(s * w) / Math.sin(w);
      pts.push(p.map((v, j) => (v * x + q[j] * y) * h));
    }
    return { pts, o: (k * 0.37) % 1 };
  });
  const CV = C.map(vec);
  const geo = () => {
    const R0 = Math.min(W * 0.36, H * 1.65);
    return { R: R0, x: W < 620 ? W * 0.62 : W * 0.66, y: (W < 620 ? H * 0.42 : H * 0.14) + R0 };
  };
  function init() {
    box = document.createElement('div');
    box.style.cssText = 'position:absolute;inset:0';
    cv = document.createElement('canvas');
    c2 = document.createElement('canvas');
    box.append(cv, c2);
    ctx = c2.getContext('2d');
    gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (gl) {
      const sh = (t, s) => {
        const o = gl.createShader(t);
        gl.shaderSource(o, s);
        gl.compileShader(o);
        return o;
      };
      const pr = gl.createProgram();
      gl.attachShader(
        pr,
        sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'),
      );
      gl.attachShader(
        pr,
        sh(
          gl.FRAGMENT_SHADER,
          `precision highp float;uniform vec3 g;uniform float h,rot,on;uniform sampler2D m;void main(){vec2 q=vec2(gl_FragCoord.x-g.x,g.y-(h-gl_FragCoord.y))/g.z;float r=length(q);if(r>1.){float a=exp(-(r-1.)*20.)*.9+exp(-(r-1.)*5.)*.22;gl_FragColor=vec4(vec3(.16,.5,1.)*a,a*.6);return;}float z=sqrt(1.-r*r);float c=cos(${TILT}),s=sin(${TILT});vec3 n=vec3(q.x,q.y*c-z*s,q.y*s+z*c);vec2 uv=vec2(fract((atan(n.x,n.z)+rot)/6.2831853+.5),.5-asin(clamp(n.y,-1.,1.))/3.1415927);vec3 t=texture2D(m,uv).rgb*on;float f=pow(1.-z,2.6);vec3 col=vec3(.01,.045,.16)+t*1.05+vec3(.14,.48,1.)*f*1.15;gl_FragColor=vec4(col,1.);}`,
        ),
      );
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) gl = null;
      else {
        gl.useProgram(pr);
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const l = gl.getAttribLocation(pr, 'p');
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
        U = (n) => gl.getUniformLocation(pr, n);
        U = { g: U('g'), h: U('h'), rot: U('rot'), on: U('on') };
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGB,
          1,
          1,
          0,
          gl.RGB,
          gl.UNSIGNED_BYTE,
          new Uint8Array([3, 14, 45]),
        );
        const src = textureUrl,
          put = (im) => {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            ready = true;
            draw();
          };
        const im = new Image();
        im.onload = () => {
          try {
            put(im);
          } catch {
            fetch(src)
              .then((r) => r.blob())
              .then((b) => {
                const j = new Image();
                j.onload = () => {
                  try {
                    put(j);
                  } catch {
                    /* keep the plain globe */
                  }
                };
                j.src = URL.createObjectURL(b);
              })
              .catch(() => {});
          }
        };
        im.src = src;
      }
    }
    observer = new ResizeObserver(() => {
      if (box.isConnected) {
        size();
        draw();
      }
    });
    observer.observe(box);
    document.addEventListener('visibilitychange', kick);
  }
  function size() {
    const r = box.getBoundingClientRect(),
      pr = Math.min(devicePixelRatio || 1, 1.75);
    if (!r.width || (r.width === W && r.height === H)) return;
    W = r.width;
    H = r.height;
    for (const c of [cv, c2]) {
      c.width = W * pr;
      c.height = H * pr;
    }
    ctx.setTransform(pr, 0, 0, pr, 0, 0);
    stars = Array.from({ length: Math.min(80, (W / 13) | 0) }, () => [
      Math.random() * W,
      Math.random() * H,
      Math.random() * 1.1 + 0.4,
      Math.random() * 6,
    ]);
  }
  function draw() {
    if (!W) return;
    const t = (performance.now() - t0) / 1000,
      g = geo(),
      k = cv.width / W;
    rot = 1.25 + t * 0.055;
    if (gl) {
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform3f(U.g, g.x * k, g.y * k, g.R * k);
      gl.uniform1f(U.h, cv.height);
      gl.uniform1f(U.rot, rot % 6.2831853);
      gl.uniform1f(U.on, ready ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    ctx.clearRect(0, 0, W, H);
    for (const s of stars) {
      if (Math.hypot(s[0] - g.x, s[1] - g.y) < g.R + 4) continue;
      ctx.globalAlpha = 0.35 + 0.45 * Math.sin(t * 1.3 + s[3]) ** 2;
      ctx.fillStyle = '#cfe0ff';
      ctx.fillRect(s[0], s[1], s[2], s[2]);
    }
    ctx.globalAlpha = 1;
    const cr = Math.cos(rot),
      sr = Math.sin(rot),
      ct = Math.cos(TILT),
      sT = Math.sin(TILT),
      pj = (v) => {
        const x = v[0] * cr - v[2] * sr,
          z = v[0] * sr + v[2] * cr,
          y = v[1] * ct + z * sT,
          d = -v[1] * sT + z * ct;
        return [g.x + x * g.R, g.y - y * g.R, d];
      };
    ctx.lineWidth = 1.1;
    for (const a of ARC) {
      const q = a.pts.map(pj);
      ctx.strokeStyle = 'rgba(110,180,255,.5)';
      ctx.beginPath();
      let on = false;
      for (const p of q) {
        if (p[2] > 0) {
          on ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
          on = true;
        } else on = false;
      }
      ctx.stroke();
      const f = ((t * 0.16 + a.o) % 1) * 26,
        n = f | 0,
        p = q[n],
        r = q[n + 1] || p;
      if (p[2] > 0) {
        const x = p[0] + (r[0] - p[0]) * (f - n),
          y = p[1] + (r[1] - p[1]) * (f - n);
        dot(x, y, 2, 1);
      }
    }
    for (const c of CV) {
      const p = pj(c);
      if (p[2] > 0) dot(p[0], p[1], 2.2, 0.9);
    }
  }
  function dot(x, y, r, a) {
    ctx.fillStyle = `rgba(80,160,255,${a * 0.28})`;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.2, 0, 6.3);
    ctx.fill();
    ctx.fillStyle = `rgba(225,240,255,${a})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.3);
    ctx.fill();
  }
  const live = () => box && box.isConnected && !document.hidden && !RM.matches;
  function loop() {
    raf = 0;
    if (!live()) return;
    const b = box.getBoundingClientRect();
    if (b.bottom > 0 && b.top < innerHeight) draw();
    raf = requestAnimationFrame(loop);
  }
  const kick = () => {
    if (!raf && live()) raf = requestAnimationFrame(loop);
  };

  init();
  host.appendChild(box);
  size();
  draw();
  kick();
  return () => {
    cancelAnimationFrame(raf);
    observer.disconnect();
    document.removeEventListener('visibilitychange', kick);
    box.remove();
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
