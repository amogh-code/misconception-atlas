// Draws the country: reads the height sheet and paints it like a printed school map, on the graphics card.
const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D land, soft; uniform vec2 size, view; uniform vec3 cam; uniform float sea, dpr, science, near; out vec4 o;
float H(ivec2 c){ return texelFetch(land, clamp(c, ivec2(0), ivec2(size)-1), 0).r; }
// cubic B-spline: smooth height and slope together
vec3 hill(vec2 p){
  p -= .5; vec2 f = fract(p); ivec2 i = ivec2(floor(p)); vec2 g = 1.-f, f2=f*f, f3=f2*f;
  vec2 w[4]; w[0]=g*g*g/6.; w[1]=(4.-6.*f2+3.*f3)/6.; w[2]=(1.+3.*f+3.*f2-3.*f3)/6.; w[3]=f3/6.;
  vec2 d[4]; d[0]=-g*g/2.; d[1]=(3.*f2-4.*f)/2.; d[2]=(1.+2.*f-3.*f2)/2.; d[3]=f2/2.;
  vec3 s=vec3(0.); for(int y=0;y<4;y++) for(int x=0;x<4;x++){ float h=H(i+ivec2(x-1,y-1)); s+=h*vec3(w[x].x*w[y].y, d[x].x*w[y].y, w[x].x*d[y].y); } return s; }
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec2 px = vec2(gl_FragCoord.x, view.y-gl_FragCoord.y), m = cam.xy + (px - view*.5)/cam.z;
  vec3 h; if(near>.5) h = hill(m); else h = texture(soft, m/size).xyz; float px1 = 1./cam.z, z = (h.x-sea)/(1.-sea);
  z += (vn(m*.9)-.5)*.006*step(0.,z); vec2 slope = h.yz;
  // tints: the greens, yellows and browns of a classroom relief map
  vec3 low=vec3(.545,.725,.478), mid=vec3(.914,.855,.545), up=vec3(.886,.678,.376), high=vec3(.694,.400,.231), top=vec3(.47,.24,.16);
  if(science>.5){ low=vec3(.62,.76,.56); mid=vec3(.945,.855,.60); up=vec3(.90,.70,.47); high=vec3(.74,.47,.36); top=vec3(.50,.28,.26); }
  float a=.10,b=.27,c=.47,e=.72; vec3 col=mix(low,mid,smoothstep(.02,a+.07,z)); col=mix(col,up,smoothstep(a+.04,b+.06,z)); col=mix(col,high,smoothstep(b+.02,c+.1,z)); col=mix(col,top,smoothstep(c+.08,e+.14,z));
  // light from the top left, as on every printed relief map
  vec3 n=normalize(vec3(-slope*34.,1.)); float lit=dot(n,normalize(vec3(-.55,-.65,.75))), flat_=.75/length(vec3(.55,.65,.75));
  float shade=clamp((lit-flat_)*1.35,-.62,.42); col=shade<0.?mix(col,vec3(.24,.15,.16),-shade*.95):mix(col,vec3(1.,.985,.9),shade*.95);
  // contour lines
  float step_=cam.z>5.?.025:.05, q=z/step_, w=length(slope)/(1.-sea)/step_*px1*dpr, l=abs(fract(q-.5)-.5)/max(w,1e-5);
  if(z>.02) col=mix(col,vec3(.45,.24,.13),(1.-smoothstep(.35,1.1,l))*.34*smoothstep(1.4,.35,w*2.2));
  // sea, darker with depth, with the printed water-lines along the coast
  float dep=-z; vec3 water=mix(vec3(.733,.871,.886),vec3(.565,.769,.831),smoothstep(0.,.20,dep));
  float cw=length(slope)/(1.-sea)*px1*dpr; float ring=0.; for(int k=1;k<4;k++){ float t=float(k)*float(k)*.007+.004; ring+=(1.-smoothstep(.4,1.2,abs(dep-t)/max(cw,1e-5)))*(.5-.12*float(k)); }
  water=mix(water,vec3(.22,.45,.58),clamp(ring,0.,1.)*smoothstep(1.2,.2,cw*40.));
  float coast=smoothstep(-.8,.8,z/max(cw,1e-5)); col=mix(water,col,coast);
  col=mix(col,vec3(.12,.29,.40),(1.-smoothstep(.6,1.6,abs(z)/max(cw,1e-5)))*.8);
  // graticule
  vec2 gr=abs(fract(m/160.+.5)-.5)*160.*cam.z/dpr; float grid=1.-smoothstep(.3,1.,min(gr.x,gr.y)); col=mix(col,vec3(.16,.33,.42),grid*.28*(1.-coast*.55));
  // paper: grain, faint fold lines, tired edges
  float grain=(h21(px)-.5)*.022+(vn(m*2.3)-.5)*.02+(vn(m*.045)-.5)*.05; col*=1.+grain;
  vec2 fd=abs(vec2(mod(m.x+size.x/6.,size.x/3.)-size.x/6.,m.y-size.y*.5)); float fo=exp(-min(fd.x,fd.y)*.55); col=mix(col,vec3(.97,.94,.85),fo*.16); 
  if(m.x<0.||m.y<0.||m.x>size.x||m.y>size.y) col=vec3(.957,.925,.827)*(1.+grain);
  o=vec4(col,1.);
}`;

export async function loadLand(url, w, h) {
  const res = await fetch(url); if (!res.ok) throw new Error('map sheet missing');
  const bytes = new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const n = w * h, q = new Uint16Array(n), out = new Float32Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, z = bytes[i] | (bytes[n + i] << 8), d = z & 1 ? -((z + 1) >> 1) : z >> 1, L = x ? q[i - 1] : 0, U = y ? q[i - w] : 0;
    q[i] = (x && y ? L + U - q[i - w - 1] : x ? L : U) + d; out[i] = q[i] / 4095;
  }
  return out;
}

// Height and slope worked out once per point, so a frame needs one lookup instead of sixteen. Close up, the full sum comes back.
function soften(gl, H, w, h) {
  const a = new Float32Array(w * h), b = new Float32Array(w * h), out = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, l = H[i - (x > 0)], r = H[i + (x < w - 1)]; a[i] = (l + 4 * H[i] + r) / 6; b[i] = (r - l) / 2; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, u = i - (y > 0 ? w : 0), d = i + (y < h - 1 ? w : 0), k = i * 4; out[k] = (a[u] + 4 * a[i] + a[d]) / 6; out[k + 1] = (b[u] + 4 * b[i] + b[d]) / 6; out[k + 2] = (a[d] - a[u]) / 2; out[k + 3] = 1; }
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, out);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t;
}

export function painter(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power' }); if (!gl) return sketch(canvas);
  const make = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  const u = n => gl.getUniformLocation(pr, n), U = { size: u('size'), view: u('view'), cam: u('cam'), sea: u('sea'), dpr: u('dpr'), science: u('science'), near: u('near') }, tex = new Map(); let now = null; gl.uniform1i(u('soft'), 1);
  return {
    add(name, data, w, h, sea) { const s = soften(gl, data, w, h), t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, w, h, 0, gl.RED, gl.FLOAT, data); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); tex.set(name, { t, s, w, h, sea: sea / 4095 }); now = null; },
    draw(name, x, y, scale, dpr) { const s = tex.get(name); if (!s) return; gl.viewport(0, 0, canvas.width, canvas.height); if (now !== name) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, s.s); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.t); now = name; } gl.uniform2f(U.size, s.w, s.h); gl.uniform2f(U.view, canvas.width, canvas.height); gl.uniform3f(U.cam, x, y, scale * dpr); gl.uniform1f(U.sea, s.sea); gl.uniform1f(U.dpr, dpr); gl.uniform1f(U.near, scale > 6 ? 1 : 0); gl.uniform1f(U.science, name === 'science' ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); },
  };
}

// No WebGL? The same land, tinted and shaded once on an ordinary canvas.
export function sketch(canvas) {
  const c = canvas.getContext('2d'), sheets = new Map(), TINT = [[0, 142, 189, 124], [0.16, 178, 204, 132], [0.3, 238, 222, 150], [0.5, 226, 178, 106], [0.72, 188, 118, 70], [1, 120, 72, 52]];
  return {
    add(name, data, w, h, sea) {
      const o = document.createElement('canvas'); o.width = w; o.height = h; const x = o.getContext('2d'), im = x.createImageData(w, h), s = sea / 4095, q = im.data;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i, v = data[k], n = k * 4; let rgb = [186, 221, 226]; if (v > s) { const t = Math.min(1, (v - s) / (1 - s)); let b = 1; while (b < TINT.length - 1 && TINT[b][0] < t) b++; const A = TINT[b - 1], B = TINT[b], f = (t - A[0]) / (B[0] - A[0]), slope = (data[k + (i < w - 1 ? 1 : 0)] - v) + (data[k + (j < h - 1 ? w : 0)] - v), lit = Math.max(0.62, Math.min(1.16, 1 + slope * 16)); rgb = [1, 2, 3].map(m => (A[m] + (B[m] - A[m]) * f) * lit); } else if (v > s - 0.012) rgb = [120, 170, 190]; q[n] = rgb[0]; q[n + 1] = rgb[1]; q[n + 2] = rgb[2]; q[n + 3] = 255; }
      x.putImageData(im, 0, 0); sheets.set(name, o);
    },
    draw(name, x, y, scale, dpr) { const o = sheets.get(name); if (!o) return; const z = scale * dpr; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#badde2'; c.fillRect(0, 0, canvas.width, canvas.height); c.setTransform(z, 0, 0, z, canvas.width / 2 - x * z, canvas.height / 2 - y * z); c.drawImage(o, 0, 0, 1280, 800); },
  };
}
