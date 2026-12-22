/** Fullscreen triangle shared by every pass. */
export const vertex = /* glsl */ `
attribute vec2 uv;
attribute vec2 position;
varying vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = vec4(position, 0.0, 1.0);
}
`;

const noise = /* glsl */ `
float hash(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}
float vnoise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
`;

/**
 * The black hole. Every pixel is a photon traced backwards through curved space (Schwarzschild metric,
 * 1 unit = 1 event horizon radius), so the arc over the top is the far side of the disk, genuinely lensed.
 * Output is square-root encoded so that an 8-bit target can carry the highlights. Alpha is opacity.
 */
export const holeFragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uView;
uniform vec2 uCenter;
uniform float uRadius;
uniform float uTime;
uniform float uTilt;
uniform float uIncline;
uniform float uPower;

#define INNER 2.3
#define OUTER 8.2
#define BOUND 10.0
#define TAU 6.2831853
${noise}

/* Noise that wraps around the disk without a seam */
float ring(float r, float turn, float bands, float segments) {
	float x = turn * segments;
	float i = floor(x), f = fract(x);
	f = f * f * (3.0 - 2.0 * f);
	float y = r * bands;
	return mix(vnoise(vec2(y, mod(i, segments) * 7.31)), vnoise(vec2(y, mod(i + 1.0, segments) * 7.31)), f);
}

float gas(float r, float turn) {
	float n = ring(r, turn, 2.2, 9.0) * 0.5 + ring(r + 9.0, turn, 6.5, 14.0) * 0.32 + ring(r + 31.0, turn, 19.0, 22.0) * 0.24;
	return smoothstep(0.24, 0.86, n);
}

/* Ember, brand gold, cream, blue-white: the order real gas glows in as it heats up */
vec3 heat(float t) {
	vec3 c = mix(vec3(0.20, 0.035, 0.01), vec3(0.86, 0.36, 0.10), smoothstep(0.1, 0.42, t));
	c = mix(c, vec3(1.0, 0.72, 0.42), smoothstep(0.38, 0.68, t));
	c = mix(c, vec3(1.0, 0.93, 0.84), smoothstep(0.65, 0.95, t));
	return mix(c, vec3(0.80, 0.89, 1.12), smoothstep(1.0, 1.4, t));
}

vec4 disk(vec3 hit, vec3 dir) {
	float r = length(hit.xz);
	if (r < INNER || r > OUTER) return vec4(0.0);

	float turn = atan(hit.z, hit.x) / TAU + 0.5;
	float spin = 0.62 * pow(r, -1.5);
	/* Two crossfaded copies, so that the inner orbits never wind the pattern up into mush */
	float a = fract(uTime / 9.0), b = fract(uTime / 9.0 + 0.5);
	float n = mix(gas(r, fract(turn + spin * a * 9.0 * 0.32)), gas(r + 3.7, fract(turn + spin * b * 9.0 * 0.32)), abs(2.0 * a - 1.0));

	float edge = smoothstep(INNER, INNER + 0.35, r) * pow(1.0 - smoothstep(INNER + 0.8, OUTER, r), 1.35);
	float speed = 0.56 * pow(r / INNER, -0.5);
	vec3 flow = normalize(vec3(-hit.z, 0.0, hit.x));
	float shift = sqrt(1.0 - speed * speed) / (1.0 - speed * dot(flow, dir) * 0.72);

	float temp = pow(INNER / r, 0.85) * shift * (0.8 + 0.35 * n);
	float light = edge * (0.16 + 1.5 * n) * pow(shift, 2.6) * (0.55 + 2.5 * pow(INNER / r, 2.2));
	return vec4(heat(temp) * light, clamp(edge * (0.35 + n), 0.0, 1.0));
}

void main() {
	vec2 frag = vec2(vUv.x, 1.0 - vUv.y) * uView;
	vec2 d = (frag - uCenter) / uRadius * 2.6;
	d.y = -d.y;
	float ct = cos(uTilt), st = sin(uTilt);
	d = vec2(ct * d.x + st * d.y, -st * d.x + ct * d.y);

	float ci = cos(uIncline), si = sin(uIncline);
	vec3 eye = vec3(0.0, si, ci) * 17.0;
	vec3 up = vec3(0.0, ci, -si);
	vec3 v = normalize(-eye + vec3(1, 0, 0) * d.x + up * d.y);

	float along = dot(eye, v);
	float disc = along * along - dot(eye, eye) + BOUND * BOUND;
	if (disc < 0.0) {
		gl_FragColor = vec4(0.0);
		return;
	}

	vec3 p = eye + v * (-along - sqrt(disc));
	vec3 h = cross(p, v);
	float h2 = dot(h, h);
	vec3 color = vec3(0.0);
	float through = 1.0;
	float caught = 0.0;
	float crossings = 0.0;

	for (int i = 0; i < 96; i++) {
		float r2 = dot(p, p);
		float r = sqrt(r2);
		if (r < 1.03) {
			caught = 1.0;
			break;
		}
		if (r > BOUND + 0.2 || through < 0.02) break;

		float dt = clamp((r - 0.85) * 0.11, 0.03, 0.7);
		v += -1.5 * h2 * p / (r2 * r2 * r) * dt;
		vec3 q = p + v * dt;
		if (p.y * q.y < 0.0 && crossings < 2.0) {
			crossings += 1.0;
			vec4 g = disk(mix(p, q, p.y / (p.y - q.y)), -normalize(v));
			color += through * g.rgb;
			through *= 1.0 - g.a * 0.8;
		}
		p = q;
	}

	/* Every further lap of light piles up in one hairline ring. Too thin to trace, so it is drawn directly. */
	float lap = (length(d) / 2.6 - 0.985) * uRadius;
	float side = 0.45 + 0.55 * smoothstep(-2.6, 2.6, d.x);
	color += heat(0.55 + 0.4 * side) * exp(-lap * lap / 1.5) * side * 1.1 * through;

	gl_FragColor = vec4(sqrt(clamp(color * uPower / 5.0, 0.0, 1.0)), max(caught, 1.0 - through));
}
`;

/** One direction of a small gaussian, run twice at quarter size for the glow. */
export const blurFragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tMap;
uniform vec2 uStep;
void main() {
	vec3 c = vec3(0.0);
	float total = 0.0;
	for (int i = -9; i <= 9; i++) {
		float x = float(i);
		float w = exp(-x * x / 34.0);
		vec3 s = texture2D(tMap, vUv + uStep * x).rgb;
		c += s * s * w;
		total += w;
	}
	gl_FragColor = vec4(sqrt(c / total), 1.0);
}
`;

/** Stars, hole, glow, and the headline falling in. All distances are in units of the hole's radius. */
export const compositeFragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tHole;
uniform sampler2D tGlow;
uniform sampler2D tText;
uniform vec4 uTextRect;
uniform vec2 uView;
uniform vec2 uCenter;
uniform vec2 uMouse;
uniform float uMouseOn;
uniform float uRadius;
uniform float uTime;
uniform float uPull;
uniform float uPower;
uniform float uFade;
uniform vec3 uGround;
${noise}

float ink(vec2 px) {
	vec2 uv = (px - uTextRect.xy) / uTextRect.zw;
	vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
	return texture2D(tText, vec2(uv.x, 1.0 - uv.y)).a * inside.x * inside.y;
}

vec3 stars(vec2 px, float cell, float rarity) {
	vec2 g = px / cell;
	vec2 id = floor(g);
	float seed = hash(id + cell);
	if (seed < rarity) return vec3(0.0);
	vec2 at = vec2(hash(id + 3.1), hash(id + 7.7)) * 0.7 + 0.15;
	float dist = length((g - id - at) * cell);
	float mag = (seed - rarity) / (1.0 - rarity);
	float twinkle = 0.75 + 0.25 * sin(uTime * (0.6 + mag * 1.7) + seed * 90.0);
	vec3 tint = mix(vec3(1.0, 0.80, 0.60), vec3(0.75, 0.86, 1.0), hash(id + 1.9));
	return tint * twinkle * (0.12 + 0.88 * mag * mag) * smoothstep(1.25 + mag * 0.5, 0.2, dist);
}

vec2 turn(vec2 d, float a) {
	float c = cos(a), s = sin(a);
	return vec2(c * d.x - s * d.y, s * d.x + c * d.y);
}

void main() {
	vec2 frag = vec2(vUv.x, 1.0 - vUv.y) * uView;
	vec2 d = (frag - uCenter) / uRadius;
	float r = max(length(d), 0.001);

	vec4 hole = texture2D(tHole, vUv);
	vec3 disk = hole.rgb * hole.rgb * 5.0;
	vec3 glow = texture2D(tGlow, vUv).rgb;
	glow *= glow * 5.0;

	/* Stars are bent around the hole by the lens equation */
	vec2 bent = uCenter + d * (1.0 - 1.9 / max(r * r, 1.0)) * uRadius;
	vec3 color = uGround + (stars(bent, 34.0, 0.90) + stars(bent + 400.0, 90.0, 0.80)) * (1.0 - hole.a) * smoothstep(1.0, 1.5, r) * uPower;
	color = mix(color, vec3(0.0), hole.a * 0.9 * uPower);

	/* The cursor is a small lens of its own */
	vec2 m = frag - uMouse;
	vec2 at = frag - m * 0.32 * uMouseOn * exp(-dot(m, m) / (uRadius * uRadius * 0.55));

	/* Where did the matter now at this pixel come from? Further out, and earlier along the spiral. */
	vec2 e = (at - uCenter) / uRadius;
	float er = max(length(e), 0.001);
	float reach = pow(1.42 * uPull, 3.4);
	float wobble = (vnoise(e * 1.7 + vec2(uTime * 0.22, -uTime * 0.16)) - 0.5) * uPull;
	float from = pow(pow(er, 3.4) + reach * (1.0 + wobble * 0.8), 1.0 / 3.4);
	float swirl = uPull * (0.62 / pow(max(er, 0.6), 2.1) + wobble * 0.16 / (er * er));
	vec2 dir = turn(e / er, swirl);

	float body = ink(uCenter + dir * from * uRadius);

	/* Strands torn off the letters: walk back up the infall path and gather ink */
	float strands = 0.0;
	float jitter = hash(gl_FragCoord.xy + fract(uTime) * 61.0);
	float near = 1.0 - smoothstep(1.4, 4.4, er);
	if (near > 0.0 && uPull > 0.01) {
		for (int i = 0; i < 26; i++) {
			float s = (float(i) + jitter) / 26.0;
			vec2 sd = turn(dir, s * 0.42 * uPull);
			float sr = from * (1.0 + s * 0.72);
			float a = atan(sd.y, sd.x);
			float strand = vnoise(vec2(a * 46.0, sr * 1.6 + uTime * 0.55)) * vnoise(vec2(a * 13.0 + 5.0, sr * 0.9 + uTime * 0.32));
			strands += ink(uCenter + sd * sr * uRadius) * smoothstep(0.12, 0.62, strand) * (1.0 - s);
		}
		strands *= near * uPull / 26.0 * 3.8;
	}

	float outside = smoothstep(0.98, 1.22, r);
	float hot = 1.0 - smoothstep(1.3, 3.1, er);
	vec3 cool = vec3(0.965, 0.945, 0.915);
	vec3 letter = mix(cool, vec3(1.25, 0.82, 0.46), hot * uPull);

	vec3 light = disk + glow * 0.62;
	color += light;
	color = color / (1.0 + max(max(color.r, color.g), color.b) * 0.32) * 1.12;
	color = mix(color, letter, clamp(body, 0.0, 1.0) * mix(1.0, outside, min(uPull, 1.0)));
	color += vec3(1.0, 0.60, 0.28) * strands * outside;

	color = mix(color, uGround, uFade);
	color += (hash(gl_FragCoord.xy + 17.0) - 0.5) / 160.0;
	gl_FragColor = vec4(color, 1.0);
}
`;
