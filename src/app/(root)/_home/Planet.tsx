'use client';

import React, { useEffect, useRef } from 'react';
import { createStage, prefersStill } from './stage';

const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uView;
uniform float uSize;
uniform float uTop;
uniform float uTime;
uniform vec4 uKind;

float hash(vec3 p) {
	p = fract(p * 0.1031);
	p += dot(p, p.zyx + 31.32);
	return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
	vec3 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
		mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
		f.z);
}
float fbm(vec3 p) {
	float v = 0.0, a = 0.5;
	for (int i = 0; i < 5; i++) {
		v += a * noise(p);
		p = p * 2.03 + 11.7;
		a *= 0.5;
	}
	return v;
}
/* Bowls with bright rims */
float craters(vec3 p) {
	vec3 i = floor(p), f = fract(p);
	float best = 9.0, size = 1.0;
	for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
		vec3 g = vec3(float(x), float(y), float(z));
		float h = hash(i + g + 5.0);
		vec3 o = g + 0.5 + (vec3(h, hash(i + g + 17.0), hash(i + g + 29.0)) - 0.5) * 0.7 - f;
		float d = length(o) / (0.18 + 0.32 * h);
		if (d < best) { best = d; size = h; }
	}
	return (smoothstep(0.7, 1.0, best) * smoothstep(1.7, 1.0, best) * 0.35 - smoothstep(1.0, 0.35, best) * 0.6) * (0.35 + size * 0.65);
}
/* The moon's height map */
float relief(vec3 p) {
	return craters(p * 1.5 + 2.0) * 1.1 + craters(p * 3.6) * 0.42 + craters(p * 8.0 + 4.0) * 0.17 + fbm(p * 5.0) * 0.45;
}

void main() {
	vec2 frag = vec2(vUv.x, 1.0 - vUv.y) * uView;
	float R = uSize * min(uView.y, uView.x * 1.35);
	vec2 q = vec2(frag.x - uView.x * 0.5, uView.y * uTop + R - frag.y) / R;
	float r = length(q);
	vec3 L = normalize(vec3(0.62, 0.72, 0.34));
	float edge = 1.0 / R;
	float inside = smoothstep(1.0 + edge, 1.0 - edge, r);
	vec3 col = vec3(0.0);
	float alpha = inside;

	if (inside > 0.0) {
		vec3 n = vec3(q, sqrt(max(0.0, 1.0 - r * r)));
		float s = sin(0.36), c = cos(0.36);
		vec3 a = vec3(c * n.x + s * n.y, -s * n.x + c * n.y, n.z);
		float w = uTime * 0.05;
		vec3 p = vec3(cos(w) * a.x + sin(w) * a.z, a.y, -sin(w) * a.x + cos(w) * a.z);
		float lit = dot(n, L);
		float day = smoothstep(-0.12, 0.65, lit);
		float rim = pow(1.0 - n.z, 3.0);

		if (uKind.x > 0.003) {
			/* Slopes facing the light are bright, slopes facing away are dark */
			vec3 la = vec3(c * L.x + s * L.y, -s * L.x + c * L.y, L.z);
			vec3 lp = vec3(cos(w) * la.x + sin(w) * la.z, la.y, -sin(w) * la.x + cos(w) * la.z);
			float slope = relief(p) - relief(normalize(p + lp * 0.022));
			float maria = smoothstep(0.42, 0.62, fbm(p * 1.7 + 6.0));
			float g = mix(0.74, 0.40, maria) + (fbm(p * 9.0) - 0.5) * 0.22;
			col += uKind.x * vec3(0.96, 0.90, 0.83) * g * max(0.0, day + slope * 3.4 * smoothstep(-0.05, 0.25, lit)) * 1.15;
		}
		if (uKind.y > 0.003) {
			float land = fbm(p * 2.2 + 3.0) + 0.25 * (fbm(p * 7.0) - 0.5);
			float shore = smoothstep(0.50, 0.535, land);
			vec3 sea = mix(vec3(0.015, 0.075, 0.18), vec3(0.03, 0.26, 0.40), smoothstep(0.34, 0.52, land));
			vec3 ground = mix(vec3(0.52, 0.38, 0.21), vec3(0.16, 0.24, 0.12), smoothstep(0.42, 0.62, fbm(p * 4.0 + 9.0)));
			vec3 base = mix(sea, ground, shore);
			float glint = pow(max(dot(reflect(-L, n), vec3(0, 0, 1)), 0.0), 26.0) * (1.0 - shore);
			float cloud = smoothstep(0.50, 0.74, fbm(p * vec3(2.6, 5.0, 2.6) + vec3(uTime * 0.012, 0.0, 4.0)));
			base = mix(base, vec3(0.95), cloud * 0.88);
			col += uKind.y * (base * day * 1.35 + glint * vec3(1.0, 0.85, 0.65) * 0.55 + rim * vec3(0.25, 0.55, 1.0) * smoothstep(-0.3, 0.5, lit) * 1.1);
		}
		if (uKind.z > 0.003) {
			float swirl = fbm(p * vec3(2.0, 5.0, 2.0) + vec3(uTime * 0.02, 0.0, 0.0));
			float band = p.y * 8.5 + (swirl - 0.5) * 2.3;
			float t = 0.5 + 0.5 * sin(band) * 0.75 + 0.25 * sin(band * 2.7 + 1.0);
			vec3 base = mix(vec3(0.44, 0.22, 0.10), vec3(0.95, 0.76, 0.50), t);
			base = mix(base, vec3(0.99, 0.91, 0.79), smoothstep(0.62, 0.98, t) * 0.8) * (0.82 + 0.36 * swirl);
			col += uKind.z * (base * day * 1.12 + rim * vec3(1.0, 0.6, 0.3) * day * 0.35);
		}
		if (uKind.w > 0.003) {
			vec3 o = p * 7.0;
			float f1 = fbm(o + vec3(0.0, uTime * 0.09, 0.0));
			float f2 = fbm(o * 2.2 + f1 * 3.2 - vec3(uTime * 0.13, 0.0, 0.0));
			float heat = smoothstep(0.22, 0.78, f2 * 0.72 + f1 * 0.34);
			vec3 base = mix(vec3(0.62, 0.11, 0.01), vec3(1.0, 0.46, 0.09), smoothstep(0.0, 0.5, heat));
			base = mix(base, vec3(1.0, 0.91, 0.70), smoothstep(0.5, 1.0, heat));
			col += uKind.w * (base * (0.72 + 0.5 * n.z) + pow(1.0 - n.z, 2.2) * vec3(1.0, 0.45, 0.12) * 0.75);
		}
		col *= inside;
	}

	/* Rings, tilted like the disk in the logo */
	float rs = sin(0.30), rc = cos(0.30);
	vec2 k = vec2(rc * q.x + rs * q.y, (-rs * q.x + rc * q.y) / 0.24);
	float rr = length(k);
	float band = smoothstep(1.32, 1.38, rr) * smoothstep(2.20, 2.12, rr);
	if (band * uKind.z > 0.0) {
		float grooves = 0.35 + 0.65 * noise(vec3(rr * 26.0, 0.0, 2.0)) * (1.0 - smoothstep(0.02, 0.0, abs(rr - 1.83)) * 0.9);
		float front = k.y < 0.0 ? 1.0 : 1.0 - inside;
		float ra = band * grooves * front * uKind.z * 0.9;
		vec3 rcol = mix(vec3(0.95, 0.74, 0.48), vec3(0.72, 0.58, 0.46), noise(vec3(rr * 9.0, 4.0, 1.0)));
		col = mix(col, rcol, ra);
		alpha = max(alpha, ra);
	}

	/* Light spilling past the edge */
	float out_ = max(r - 1.0, 0.0) * R / uView.y;
	float side = 0.35 + 0.65 * smoothstep(-0.6, 0.9, dot(q / max(r, 0.001), L.xy));
	vec3 haze = (uKind.x * vec3(0.12, 0.11, 0.10) + uKind.y * vec3(0.12, 0.33, 0.72) + uKind.z * vec3(0.42, 0.24, 0.11)) * side * exp(-out_ * 19.0);
	haze += uKind.w * (vec3(1.0, 0.44, 0.10) * exp(-out_ * 15.0) * 0.85 + vec3(0.8, 0.22, 0.04) * exp(-out_ * 5.0) * 0.32);
	haze *= 1.0 - inside;
	col += haze;
	alpha = max(alpha, max(haze.r, max(haze.g, haze.b)));

	float floor_ = smoothstep(0.0, 0.26, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
	/* The star cools to red as it fades, the way hot things do */
	col = min(col, 1.0) * mix(vec3(1.0), mix(vec3(1.0, 0.35, 0.12), vec3(1.0), floor_), uKind.w);
	gl_FragColor = vec4(col, min(alpha, 1.0)) * floor_;
}
`;

/** Radius of each body as a share of the canvas: a moon, an ocean world, a ringed giant, a star. All of them set behind the footer. */
const sizes = [0.36, 0.43, 0.52, 1.5];

const Planet: React.FC<{ kind: number; className?: string }> = ({ kind, className }) => {
	const host = useRef<HTMLDivElement>(null);
	const target = useRef(kind);
	const wake = useRef<() => void>(null);

	useEffect(() => {
		target.current = kind;
		wake.current?.();
	}, [kind]);

	useEffect(() => {
		if (!host.current) return;
		const still = prefersStill();
		const weights = sizes.map((_, i): number => (i === target.current ? 1 : 0));
		let size = Math.log(sizes[target.current]);

		const stage = createStage(host.current, {
			fragment,
			maxDpr: 1.25,
			uniforms: () => ({
				uSize: { value: Math.exp(size) },
				uTop: { value: 0.13 },
				uTime: { value: 0 },
				uKind: { value: weights },
			}),
			frame: (delta, u) => {
				const step = still ? 1 : 1 - Math.exp(-delta * 4.2);
				size += (Math.log(sizes[target.current]) - size) * step;
				weights.forEach((w, i) => (weights[i] = w + ((i === target.current ? 1 : 0) - w) * step));
				u.uSize.value = Math.exp(size);
				u.uTime.value = (u.uTime.value as number) + delta;
				return !still;
			},
		});
		wake.current = stage?.wake ?? null;
		return () => stage?.destroy();
	}, []);

	return <div ref={host} aria-hidden className={className} />;
};

export default Planet;
