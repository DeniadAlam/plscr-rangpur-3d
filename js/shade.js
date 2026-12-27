// Shadows of everything that moves. The big shadow picture is only redrawn when the light or your place changes,
// so people, rickshaws and cars bring their own shadow along: their outline, laid out on the ground away from the sun.
import * as T from 'three';

export class Moving {
  constructor(scene, most = 260) {
    this.most = most; this.n = 0; const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.at = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4); this.size = new T.InstancedBufferAttribute(new Float32Array(most * 3), 3); g.setAttribute('spot', this.at); g.setAttribute('size', this.size); g.instanceCount = 0;
    const U = this.U = { away: { value: new T.Vector2(1, 0) }, deep: { value: .5 } };
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
      vertexShader: `attribute vec4 spot; attribute vec3 size; uniform vec2 away; varying vec2 v; varying vec3 sz; varying vec2 go; varying float far1;
        void main(){ go = away * size.z; float l = length(go), m = max(.45, length(size.xy) * 1.05) + .12; vec2 d = go / max(l, .001), p = d * mix(-m, l + m, position.x) + vec2(-d.y, d.x) * m * position.y; float c = cos(-spot.w), s = sin(-spot.w);
          v = p; sz = size; vec2 g2 = vec2(c, s); vec4 q = viewMatrix * vec4(spot.xy + p, spot.z, 1.); far1 = length(q.xyz); gl_Position = projectionMatrix * q; if (size.x > 0.) { v = mat2(g2.x, g2.y, -g2.y, g2.x) * p; go = mat2(g2.x, g2.y, -g2.y, g2.x) * go; } }`,
      fragmentShader: `uniform float deep; varying vec2 v; varying vec3 sz; varying vec2 go; varying float far1;
        void main(){ float a, l = max(length(go), .001);
          if (sz.x > 0.) { float d = 9.; for (int i = 0; i < 7; i++) { vec2 q = abs(v - go * float(i) / 6.) - sz.xy; d = min(d, length(max(q, 0.)) + min(max(q.x, q.y), 0.)); } a = 1. - smoothstep(-.06, .1, d); }
          else { float t = clamp(dot(v, go) / (l * l), 0., 1.), w = abs(dot(v, vec2(-go.y, go.x)) / l), r = t < .47 ? .115 : t < .83 ? .2 - .5 * abs(t - .66) : .085, soft = .035 + .09 * t; float legs = t < .44 ? smoothstep(.0, .05, w) * .35 + .65 : 1.; a = (1. - smoothstep(r - soft * .5, r + soft, w + .5 * max(0., length(v - go * t) - w))) * legs; }
          a *= deep * (1. - smoothstep(90., 150., far1)); if (a < .01) discard; gl_FragColor = vec4(.012, .02, .045, a); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; scene.add(this.mesh);
  }
  // dir: towards the sun; k: how strong the sunlight is
  light(dir, k) { const e = Math.max(.12, dir.z), f = Math.min(6.5, Math.hypot(dir.x, dir.y) / e), l = Math.hypot(dir.x, dir.y) || 1; this.U.away.value.set(-dir.x / l * f, -dir.y / l * f); this.U.deep.value = k; }
  begin() { this.n = 0; }
  person(x, y, z, h) { this.put(x, y, z, 0, 0, 0, h * 1.7); }
  thing(x, y, turn, length, width, h) { this.put(x, y, .03, turn, length / 2, width / 2, h); }
  put(x, y, z, a, hl, hw, h) { const i = this.n; if (i >= this.most) return; this.at.array.set([x, y, z, a], i * 4); this.size.array.set([hl, hw, h], i * 3); this.n++; }
  end() { this.mesh.geometry.instanceCount = this.n; this.mesh.visible = this.n > 0 && this.U.deep.value > .02; this.at.needsUpdate = this.size.needsUpdate = true; }
}
