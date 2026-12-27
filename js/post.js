// What happens after the scene is drawn: contact shade, haze, sun shafts, glow and the final look.
import * as T from 'three';

const VERT = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const DEPTH = `uniform sampler2D tDepth; uniform vec2 lens, clip; uniform mat3 turn;
float lin(vec2 p){ return clip.x * clip.y / (clip.y - textureLod(tDepth, p, 0.).r * (clip.y - clip.x)); }
vec3 at(vec2 p){ float z = lin(p); return vec3((p * 2. - 1.) * lens * z, z); }
vec3 ray(vec2 p){ return turn * vec3((p * 2. - 1.) * lens, -1.); }`;

export class Post {
  constructor(renderer, scene, camera, o) {
    Object.assign(this, { renderer, scene, camera, shade: o.shade, phone: o.phone });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.tri = new T.Mesh(g); this.tri.frustumCulled = false; this.flat = new T.Scene(); this.flat.add(this.tri); this.eye = new T.OrthographicCamera();
    this.main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) });
    if (renderer.extensions.has('EXT_color_buffer_float')) { this.main.texture.internalFormat = 'R11F_G11F_B10F'; this.main.texture.format = T.RGBFormat; } // half the memory traffic
    const rt = () => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false }); this.ao = [rt(), rt()]; this.far = new T.WebGLRenderTarget(4, 4, { type: T.FloatType, format: T.RedFormat, internalFormat: 'R32F', depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); if (!renderer.extensions.has('EXT_color_buffer_float')) this.shade = false; this.sun = [rt(), rt()]; this.glow = [rt(), rt(), rt()]; this.up = [rt(), rt()];
    const tex = v => ({ value: v }), S = this.S = { tDepth: tex(this.main.depthTexture), lens: tex(new T.Vector2()), clip: tex(new T.Vector2()), turn: tex(new T.Matrix3()), sun: tex(new T.Vector3(0, 0, 1)), low: tex(new T.Color()), haze: tex(new T.Color()), fog: tex(.001), mist: tex(0), eyeZ: tex(2) };
    const mat = (frag, u = {}) => new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: { ...S, ...u }, depthTest: false, depthWrite: false, toneMapped: false });
    // shade in corners and where things touch the ground
    this.mFar = mat(`varying vec2 v; ${DEPTH} void main(){ gl_FragColor = vec4(lin(v)); }`); // distances, small enough to look round in quickly
    this.mAO = mat(`varying vec2 v; uniform vec2 px, lens; uniform sampler2D tFar;
      float lin(vec2 p){ return textureLod(tFar, p, 0.).r; }
      vec3 at(vec2 p){ float z = lin(p); return vec3((p * 2. - 1.) * lens * z, z); }
      void main(){
        float z = lin(v); if (z > 1400.) { gl_FragColor = vec4(1., z, 0., 1.); return; }
        vec3 P = at(v), a = at(v + vec2(px.x, 0.)) - P, b = P - at(v - vec2(px.x, 0.)), c = at(v + vec2(0., px.y)) - P, d = P - at(v - vec2(0., px.y));
        vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d)); if (dot(n, P) > 0.) n = -n;
        float R = clamp(z * .05, .17, 6.), rad = R / (z * lens.y * 2.), sum = 0., ph = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, asp = lens.y / lens.x;
        for (int i = 0; i < 10; i++) { float k = (float(i) + .5) / 10., t = k * 6.2832 * 4. + ph; vec3 q = at(v + vec2(cos(t) * asp, sin(t)) * rad * k) - P; float vv = dot(q, q), f = max(R * R - vv, 0.); sum += f * f * f * max((dot(q, n) - .012 * R - .0009 * z) / (.0006 * R + vv), 0.); }
        gl_FragColor = vec4(max(0., 1. - sum * 5. / (pow(R, 6.) * 10.) * R * mix(.62, .3, smoothstep(60., 260., z))), z, 0., 1.);
      }`, { px: tex(new T.Vector2()), tFar: tex(this.far.texture) });
    this.mBlur = mat(`varying vec2 v; uniform sampler2D t; uniform vec2 px;
      void main(){ vec2 c = textureLod(t, v, 0.).rg; float s = c.r * 1.2, w = 1.2; for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 q = textureLod(t, v + px * float(i), 0.).rg; float k = exp(-float(i * i) * .12) * max(0., 1. - abs(q.g - c.g) / (c.g * .025 + .05)); s += q.r * k; w += k; } gl_FragColor = vec4(s / w, c.g, 0., 1.); }`, { t: tex(null), px: tex(new T.Vector2()) });
    // light that streams past roofs and trees when the sun is low
    this.mMask = mat(`varying vec2 v; uniform vec3 sun; ${DEPTH} void main(){ float k = step(.99999, textureLod(tDepth, v, 0.).r) * pow(max(dot(normalize(ray(v)), sun), 0.), 22.); gl_FragColor = vec4(k); }`);
    this.mRays = mat(`varying vec2 v; uniform sampler2D t; uniform vec2 spot; uniform float len; void main(){ vec2 d = (spot - v) * len / 14.; float s = 0., w = 1., j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); for (int i = 0; i < 14; i++) { s += texture2D(t, v + d * (float(i) + j)).r * w; w *= .94; } gl_FragColor = vec4(s / 9.7); }`, { t: tex(null), spot: tex(new T.Vector2()), len: tex(1) });
    // glow round lamps and bright sky
    this.mBright = mat('varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float cut; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec3 q = min(texture2D(t, v + px * (vec2(i & 1, i >> 1) * 2. - 1.)).rgb, vec3(12.)); float l = max(q.r, max(q.g, q.b)); c += q * max(l - cut, 0.) / max(l, .001); } gl_FragColor = vec4(c * .25, 1.); }', { t: tex(null), px: tex(new T.Vector2()), cut: tex(1) });
    this.mSoft = mat('varying vec2 v; uniform sampler2D t; uniform sampler2D add; uniform vec2 px; uniform float k; void main(){ vec3 c = textureLod(t, v, 0.).rgb * 4.; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { if (i == 0 && j == 0) continue; c += textureLod(t, v + px * vec2(i, j) * 1.3, 0.).rgb * (abs(i) + abs(j) == 1 ? 2. : 1.); } gl_FragColor = vec4(c / 16. + textureLod(add, v, 0.).rgb * k, 1.); }', { t: tex(null), add: tex(null), px: tex(new T.Vector2()), k: tex(0) });
    this.mEnd = mat(`varying vec2 v; uniform sampler2D tColor, tShade, tRays, tGlow; uniform vec3 sun, low, haze, rayC, tint; uniform float fog, mist, eyeZ, shade, bloom, grain, night, wetv; ${DEPTH}
      #include <common>
      #include <tonemapping_pars_fragment>
      void main(){
        vec3 c = textureLod(tColor, v, 0.).rgb, r = ray(v); { vec2 e = 1. / vec2(textureSize(tColor, 0)); vec3 m = (textureLod(tColor, v + vec2(e.x, 0.), 0.).rgb + textureLod(tColor, v - vec2(e.x, 0.), 0.).rgb + textureLod(tColor, v + vec2(0., e.y), 0.).rgb + textureLod(tColor, v - vec2(0., e.y), 0.).rgb) * .25; c = max(c * .6, min(c * 1.5, c + (c - m) * .32)); } float dz = textureLod(tDepth, v, 0.).r, z = clip.x * clip.y / (clip.y - dz * (clip.y - clip.x)), len = length(r), dist = z * len; r /= len; bool sky = dz > .99999;
        if (shade > .5 && !sky) { float a = textureLod(tShade, v, 0.).r, l = dot(c, vec3(.3, .6, .1)); a = mix(a, 1., smoothstep(.5, 2.2, l) * .35); c *= mix(vec3(1.), pow(vec3(a), vec3(1., 1.06, 1.12)), .92); }
        // haze: thin over the whole view, thick and low when it is misty
        float s = max(dot(r, sun), 0.); vec3 hc = mix(low, haze, .1 + .55 * pow(s, 5.)) * mix(vec3(1.), vec3(.72, .8, 1.08), (1. - smoothstep(.1, .85, .5 + .5 * dot(normalize(r.xy + 1e-4), normalize(sun.xy + 1e-4)))) * (1. - smoothstep(.12, .42, sun.z)) * (1. - night));
        float od = fog * dist, thin = sky ? 0. : 1. - exp(-od * od), b = .055, h = r.z * b, D = sky ? 2600. : dist, low1 = exp(-b * max(eyeZ, 0.)) * (abs(h) < 1e-4 ? D : (1. - exp(-clamp(h * D, -40., 40.))) / h), thick = 1. - exp(-mist * (.019 * low1 + (sky ? 1.2 * exp(-max(r.z, 0.) * 7.) : .0022 * D)));
        c = mix(c, hc, clamp(thin + thick - thin * thick, 0., 1.));
        c += rayC * textureLod(tRays, v, 0.).r; c += textureLod(tGlow, v, 0.).rgb * bloom;
        c = NeutralToneMapping(c * tint);
        float gx = max(0., c.g - max(c.r, c.b)); c += gx * vec3(.2, -.06, .1); // the green of real leaves
        float hi = max(c.r, max(c.g, c.b)), sat = (hi - min(c.r, min(c.g, c.b))) / max(hi, .001), warm = smoothstep(.02, .3, c.r - max(c.g, c.b)); // loud colours calm down the way a camera shows them
        c = mix(vec3(dot(c, vec3(.299, .587, .114))), c, (1.02 - .2 * wetv - .4 * night) * (1. - (.15 + .07 * warm) * smoothstep(.45, .98, sat))); c = mix(c, c * c * (3. - 2. * c), .12); c = c * .985 + vec3(.0045, .0058, .0082) * (1. - night);
        vec2 q = v - .5; c *= 1. - dot(q, q) * .34; c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) * grain * min(1., .1 + 2.4 * dot(c, vec3(.3, .6, .1)));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`, { tColor: tex(this.main.texture), tShade: tex(this.ao[0].texture), tRays: tex(this.sun[0].texture), tGlow: tex(this.up[0].texture), rayC: tex(new T.Color()), tint: tex(new T.Color(1, 1, 1)), shade: tex(1), bloom: tex(.5), grain: tex(.012), night: tex(0), wetv: tex(0) });
  }
  // give up the finest edges when the computer cannot keep up
  samples(n) { if (this.main.samples === n) return; this.main.samples = n; this.main.dispose(); }
  size(w, h) {
    this.main.setSize(w, h); const s = (t, k) => t.setSize(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k)));
    for (const t of this.ao) s(t, 2); s(this.far, 2); for (const t of this.sun) s(t, 4); this.glow.forEach((t, i) => s(t, 4 << i)); this.up.forEach((t, i) => s(t, 4 << i));
  }
  pass(m, to) { this.tri.material = m; this.renderer.setRenderTarget(to); this.renderer.render(this.flat, this.eye); }
  // look: { fog, mist, rain, low, glow, sun, shafts, bloom, light }
  render(look) {
    const { renderer: r, camera: c, S } = this, px = (m, t, x = 1, y = 1) => m.uniforms.px.value.set(x / t.width, y / t.height), on = r.shadowMap.enabled;
    r.setRenderTarget(this.main); r.render(this.scene, c);
    const h = Math.tan(c.fov * Math.PI / 360); S.lens.value.set(h * c.aspect, h); S.clip.value.set(c.near, c.far); S.turn.value.setFromMatrix4(c.matrixWorld); S.sun.value.copy(look.sun); S.low.value.copy(look.low); S.haze.value.copy(look.glow); S.fog.value = look.fog; S.mist.value = look.mist; S.eyeZ.value = c.position.z;
    r.shadowMap.enabled = false; const auto = r.autoClear; r.autoClear = false;
    if (this.shade) { this.pass(this.mFar, this.far); px(this.mAO, this.ao[0]); this.pass(this.mAO, this.ao[0]); const B = this.mBlur; B.uniforms.t.value = this.ao[0].texture; px(B, this.ao[0], 1, 0); this.pass(B, this.ao[1]); B.uniforms.t.value = this.ao[1].texture; px(B, this.ao[0], 0, 1); this.pass(B, this.ao[0]); }
    const p = look.sun.clone().multiplyScalar(1000).add(c.position).project(c), f = look.sun.dot(new T.Vector3(0, 0, -1).transformDirection(c.matrixWorld)), ray = look.shafts * Math.min(1, Math.max(0, (f - .15) * 2.4)), E = this.mEnd.uniforms;
    if (ray > .01) { this.pass(this.mMask, this.sun[1]); const R = this.mRays; R.uniforms.spot.value.set(p.x * .5 + .5, p.y * .5 + .5); R.uniforms.t.value = this.sun[1].texture; R.uniforms.len.value = .3; this.pass(R, this.sun[0]); R.uniforms.t.value = this.sun[0].texture; R.uniforms.len.value = .85; this.pass(R, this.sun[1]); E.tRays.value = this.sun[1].texture; }
    E.rayC.value.copy(look.light).multiplyScalar(ray > .01 ? ray : 0);
    const G = this.glow, U = this.up, K = this.mSoft, soft = (from, to, add, k) => { K.uniforms.t.value = from.texture; K.uniforms.add.value = (add || from).texture; K.uniforms.k.value = k || 0; px(K, from); this.pass(K, to); };
    this.mBright.uniforms.t.value = this.main.texture; this.mBright.uniforms.cut.value = look.cut; px(this.mBright, this.main); this.pass(this.mBright, G[0]); soft(G[0], G[1]); soft(G[1], G[2]); soft(G[2], U[1], G[1], .9); soft(U[1], U[0], G[0], .7);
    E.shade.value = this.shade ? 1 : 0; E.bloom.value = look.bloom; E.night.value = look.night; E.wetv.value = look.rain; this.pass(this.mEnd, null);
    r.shadowMap.enabled = on; r.autoClear = auto;
  }
}
