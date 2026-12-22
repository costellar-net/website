'use client';

import Image from 'next/image';
import { Texture } from 'ogl';
import React, { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { createStage, prefersStill } from './stage';

const POINTS = 10;

const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tImage;
uniform vec2 uView;
uniform float uAspect;
uniform float uTime;
uniform vec4 uTrail[${POINTS}];

vec2 cover(vec2 uv) {
	float view = uView.x / uView.y;
	vec2 s = view > uAspect ? vec2(1.0, uAspect / view) : vec2(view / uAspect, 1.0);
	/* Screenshots are cropped from the bottom, so that the site's own header stays in frame */
	return vec2((uv.x - 0.5) * s.x + 0.5, 1.0 - (1.0 - uv.y) * s.y);
}

void main() {
	vec2 ratio = vec2(uView.x / uView.y, 1.0);
	vec2 push = vec2(0.0);
	float wet = 0.0;
	for (int i = 0; i < ${POINTS}; i++) {
		vec4 t = uTrail[i];
		vec2 d = (vUv - t.xy) * ratio;
		float w = exp(-dot(d, d) * 26.0);
		push += t.zw * w;
		wet += length(t.zw) * w;
	}
	wet = min(wet, 0.16);
	push += vec2(sin(vUv.y * 24.0 + uTime * 2.6), cos(vUv.x * 21.0 - uTime * 2.2)) * wet * 0.12;

	vec3 c;
	c.r = texture2D(tImage, cover(vUv - push * 1.08)).r;
	c.g = texture2D(tImage, cover(vUv - push)).g;
	c.b = texture2D(tImage, cover(vUv - push * 0.92)).b;
	c += wet * 0.5 * smoothstep(0.02, 0.16, wet);
	gl_FragColor = vec4(c, 1.0);
}
`;

interface P {
	src: string;
	alt: string;
	className?: string;
	sizes: string;
}

/** A picture that behaves like a pool: moving the cursor across it drags the surface along. */
const LiquidImage: React.FC<P> = ({ src, alt, className, sizes }) => {
	const host = useRef<HTMLDivElement>(null);
	const [loaded, setLoaded] = useState(false);

	useEffect(() => {
		const el = host.current;
		const img = el?.querySelector('img');
		if (!el || !img || !loaded || prefersStill() || !window.matchMedia('(hover: hover)').matches) return;

		const trail = Array.from({ length: POINTS }, () => [0, 0, 0, 0]);
		let stage: ReturnType<typeof createStage> = null;
		let next = 0;
		let from: { x: number; y: number } | null = null;

		const start = () => {
			stage = createStage(el, {
				fragment,
				alpha: false,
				uniforms: (gl) => ({
					tImage: { value: new Texture(gl, { image: img, generateMipmaps: false, minFilter: gl.LINEAR }) },
					uAspect: { value: img.naturalWidth / img.naturalHeight },
					uTime: { value: 0 },
					uTrail: { value: trail },
				}),
				frame: (delta, u) => {
					u.uTime.value = (u.uTime.value as number) + delta;
					let energy = 0;
					const keep = Math.exp(-delta * 2.6);
					trail.forEach((t) => {
						t[0] += t[2] * delta * 1.6;
						t[1] += t[3] * delta * 1.6;
						t[2] *= keep;
						t[3] *= keep;
						energy += Math.abs(t[2]) + Math.abs(t[3]);
					});
					return energy > 0.0008;
				},
			});
		};

		const onMove = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return;
			if (!stage) start();
			const box = el.getBoundingClientRect();
			const x = (e.clientX - box.left) / box.width;
			const y = 1 - (e.clientY - box.top) / box.height;
			if (from && Math.hypot(x - from.x, y - from.y) > 0.018) {
				const limit = (v: number) => Math.max(-0.11, Math.min(0.11, v * 1.5));
				trail[next] = [x, y, limit(x - from.x), limit(y - from.y)];
				next = (next + 1) % POINTS;
				from = { x, y };
				stage?.wake();
			}
			from ??= { x, y };
		};
		const onLeave = () => (from = null);

		el.addEventListener('pointermove', onMove, { passive: true });
		el.addEventListener('pointerleave', onLeave);
		return () => {
			el.removeEventListener('pointermove', onMove);
			el.removeEventListener('pointerleave', onLeave);
			stage?.destroy();
		};
	}, [loaded]);

	return (
		<div ref={host} className={clsx('overflow-hidden', className)}>
			<Image src={src} alt={alt} fill sizes={sizes} onLoad={() => setLoaded(true)} className='object-cover object-top' />
		</div>
	);
};

export default LiquidImage;
