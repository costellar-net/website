'use client';

import { Mesh, Program, Renderer, RenderTarget, Texture, Triangle } from 'ogl';
import React, { useEffect, useRef } from 'react';
import { blurFragment, compositeFragment, holeFragment, vertex } from './shaders';
import { prefersStill } from './stage';
import { GROUND } from './theme';

interface P {
	/** The real heading. Each `[data-line]` inside it is drawn into the scene exactly where the browser placed it. */
	heading: React.RefObject<HTMLElement | null>;
	/** How far the visitor has dived in, 0 to 1. */
	dive: React.RefObject<number>;
	/** Raised to 1 while the main call to action is hovered. */
	excite: React.RefObject<number>;
	/**
	 * `live` once the scene is drawing the headline, so that the HTML copy can hide, and `off` again if WebGL is lost.
	 * `still` if it is holding a single frame, in which case there is no dive to scroll through.
	 */
	onState: (state: 'off' | 'live' | 'still') => void;
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const BlackHole: React.FC<P> = ({ heading, dive, excite, onState }) => {
	const host = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const el = host.current;
		if (!el) return;

		let renderer: Renderer;
		try {
			renderer = new Renderer({ alpha: false, depth: false, antialias: false, powerPreference: 'high-performance' });
		} catch {
			return;
		}
		const gl = renderer.gl;
		if (!gl) return;

		const still = prefersStill();
		const geometry = new Triangle(gl);
		const options = { width: 4, height: 4, depth: false, minFilter: gl.LINEAR, magFilter: gl.LINEAR };
		const holeTarget = new RenderTarget(gl, options);
		const blurTargets = [new RenderTarget(gl, options), new RenderTarget(gl, options)];
		const textCanvas = document.createElement('canvas');
		const text = new Texture(gl, { generateMipmaps: false, minFilter: gl.LINEAR, magFilter: gl.LINEAR });

		const view = { value: [1, 1] };
		const center = { value: [0, 0] };
		const radius = { value: 1 };
		const time = { value: 0 };
		const power = { value: 0 };

		const pass = (fragment: string, uniforms: Record<string, { value: unknown }>) =>
			new Mesh(gl, {
				geometry,
				program: new Program(gl, { vertex, fragment, uniforms, depthTest: false, depthWrite: false }),
			});

		const hole = pass(holeFragment, {
			uView: view,
			uCenter: center,
			uRadius: radius,
			uTime: time,
			uPower: power,
			uTilt: { value: 0.36 },
			uIncline: { value: 0.16 },
		});
		const blur = pass(blurFragment, { tMap: { value: null }, uStep: { value: [0, 0] } });
		const composite = pass(compositeFragment, {
			tHole: { value: holeTarget.texture },
			tGlow: { value: blurTargets[1].texture },
			tText: { value: text },
			uTextRect: { value: [0, 0, 1, 1] },
			uView: view,
			uCenter: center,
			uRadius: radius,
			uTime: time,
			uPower: power,
			uMouse: { value: [0, 0] },
			uMouseOn: { value: 0 },
			uPull: { value: 0 },
			uFade: { value: 0 },
			uGround: { value: GROUND },
		});

		let width = 1;
		let height = 1;
		let headingTop = 0;
		let quality = 0.8;
		let frame = 0;
		let visible = true;
		let ready = false;
		let started = 0;
		let last = 0;
		let slow = 0;
		let counted = 0;
		let frozen = still;
		const mouse = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0 };
		let excited = 0;

		const sizeTargets = () => {
			const w = Math.max(2, Math.round(width * quality));
			const h = Math.max(2, Math.round(height * quality));
			holeTarget.setSize(w, h);
			blurTargets.forEach((t) => t.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2)));
		};

		const drawText = () => {
			const h = heading.current;
			if (!h) return;
			const base = el.getBoundingClientRect();
			const box = h.getBoundingClientRect();
			const pad = 24;
			const dpr = renderer.dpr;
			textCanvas.width = Math.ceil((box.width + pad * 2) * dpr);
			textCanvas.height = Math.ceil((box.height + pad * 2) * dpr);
			const ctx = textCanvas.getContext('2d');
			if (!ctx) return;
			const style = getComputedStyle(h);
			ctx.scale(dpr, dpr);
			ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
			if ('letterSpacing' in ctx) ctx.letterSpacing = style.letterSpacing;
			ctx.fillStyle = '#fff';
			h.querySelectorAll<HTMLElement>('[data-line]').forEach((line) => {
				const rect = line.getBoundingClientRect();
				const content = line.textContent ?? '';
				const ascent = ctx.measureText(content).fontBoundingBoxAscent;
				ctx.fillText(content, rect.left - box.left + pad, rect.top - box.top + pad + ascent);
			});
			text.image = textCanvas;
			text.needsUpdate = true;
			headingTop = box.top - base.top;
			composite.program.uniforms.uTextRect.value = [
				box.left - base.left - pad,
				box.top - base.top - pad,
				box.width + pad * 2,
				box.height + pad * 2,
			];
		};

		const place = () => {
			const depth = frozen ? 0 : clamp(dive.current);
			const t = smooth(depth);
			const wide = window.matchMedia('(min-width: 48rem) and (orientation: landscape)').matches;
			const x = wide ? width * 0.735 : width * 0.64;
			/* Stacked layouts hang the hole in the space above the headline, clear of the letters */
			const r = wide ? Math.min(width * 0.118, height * 0.21) : Math.min(width * 0.2, height * 0.12, headingTop / 4.6);
			const y = wide ? height * 0.45 : headingTop - r * 2.35;
			const full = Math.hypot(width, height) * 1.15;
			center.value = [x + (width * 0.5 - x) * t, y + (height * 0.5 - y) * t];
			radius.value = r * Math.pow(full / r, t);
			composite.program.uniforms.uFade.value = smooth(clamp((depth - 0.6) / 0.32));
		};

		const draw = () => {
			place();
			renderer.render({ scene: hole, target: holeTarget });
			const u = blur.program.uniforms;
			u.tMap.value = holeTarget.texture;
			u.uStep.value = [1.7 / blurTargets[0].width, 0];
			renderer.render({ scene: blur, target: blurTargets[0] });
			u.tMap.value = blurTargets[0].texture;
			u.uStep.value = [0, 1.7 / blurTargets[0].height];
			renderer.render({ scene: blur, target: blurTargets[1] });
			renderer.render({ scene: composite });
		};

		const resize = () => {
			width = el.clientWidth;
			height = el.clientHeight;
			renderer.dpr = Math.min(window.devicePixelRatio || 1, 2);
			renderer.setSize(width, height);
			view.value = [width, height];
			sizeTargets();
			drawText();
			if (ready && frozen) draw();
		};

		const tick = (now: number) => {
			frame = 0;
			if (!visible || document.hidden || frozen) return;
			if (!started) started = now;
			const real = now - (last || now);
			const delta = Math.min(real, 100);
			last = now;

			const life = (now - started) / 1000;
			time.value += (delta / 1000) * (1 + excited * 1.2);
			excited += (excite.current - excited) * 0.05;
			power.value = smooth(clamp(life / 1.6)) * (1 + excited * 0.45);

			mouse.x += (mouse.tx - mouse.x) * 0.08;
			mouse.y += (mouse.ty - mouse.y) * 0.08;
			mouse.on += (mouse.ton - mouse.on) * 0.06;
			const c = composite.program.uniforms;
			c.uMouse.value = [mouse.x, mouse.y];
			c.uMouseOn.value = mouse.on;
			c.uPull.value = smooth(clamp((life - 0.5) / 2.6)) * (1 + excited * 0.13) + clamp(dive.current) * 0.5;
			hole.program.uniforms.uIncline.value = 0.16 + (mouse.y / height - 0.5) * 0.1 * mouse.on;
			hole.program.uniforms.uTilt.value = 0.36 - (mouse.x / width - 0.5) * 0.1 * mouse.on;
			draw();

			/* Trade resolution for smoothness on slower GPUs, and settle for a still image on the slowest */
			counted++;
			slow += real;
			if (counted === 45 || (counted > 4 && slow > 1200)) {
				const mean = slow / counted;
				if (mean > 21) {
					if (quality > 0.36 && mean < 150) {
						quality = Math.max(0.35, quality * 0.72);
						sizeTargets();
					} else if (mean > 60) {
						frozen = true;
						power.value = 1;
						c.uPull.value = 1;
						draw();
						if (window.scrollY < 8) onState('still');
					}
				}
				counted = 0;
				slow = 0;
			}
			wake();
		};

		const wake = () => {
			if (!frame && ready && !frozen) frame = requestAnimationFrame(tick);
		};

		const onPointer = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return;
			const base = el.getBoundingClientRect();
			mouse.tx = e.clientX - base.left;
			mouse.ty = e.clientY - base.top;
			if (mouse.on < 0.02) {
				mouse.x = mouse.tx;
				mouse.y = mouse.ty;
			}
			mouse.ton = 1;
		};
		const onLeave = () => (mouse.ton = 0);
		const onVisibility = () => {
			last = 0;
			wake();
		};
		const onLost = (e: Event) => {
			e.preventDefault();
			ready = false;
			onState('off');
		};

		const seen = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
			last = 0;
			wake();
		});
		const sized = new ResizeObserver(resize);

		let cancelled = false;
		const style = heading.current && getComputedStyle(heading.current);
		const font = style ? `${style.fontWeight} 40px ${style.fontFamily}` : '16px sans-serif';
		document.fonts
			.load(font)
			.catch(() => {})
			.then(() => {
				if (cancelled) return;
				gl.canvas.className = 'absolute inset-0 size-full';
				el.appendChild(gl.canvas);
				resize();
				ready = true;
				if (still) {
					time.value = 4;
					power.value = 1;
					composite.program.uniforms.uPull.value = 1;
				}
				draw();
				onState(still ? 'still' : 'live');
				seen.observe(el);
				sized.observe(el);
				if (heading.current) sized.observe(heading.current);
				wake();
			});

		window.addEventListener('pointermove', onPointer, { passive: true });
		document.documentElement.addEventListener('pointerleave', onLeave);
		document.addEventListener('visibilitychange', onVisibility);
		gl.canvas.addEventListener('webglcontextlost', onLost);

		return () => {
			cancelled = true;
			cancelAnimationFrame(frame);
			seen.disconnect();
			sized.disconnect();
			window.removeEventListener('pointermove', onPointer);
			document.documentElement.removeEventListener('pointerleave', onLeave);
			document.removeEventListener('visibilitychange', onVisibility);
			gl.canvas.removeEventListener('webglcontextlost', onLost);
			gl.canvas.remove();
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		};
	}, [heading, dive, excite, onState]);

	return <div ref={host} aria-hidden className='absolute! inset-0 overflow-hidden' />;
};

export default BlackHole;
