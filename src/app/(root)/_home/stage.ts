import { Mesh, Program, Renderer, Triangle, type OGLRenderingContext } from 'ogl';
import { vertex } from './shaders';

interface Stage {
	gl: OGLRenderingContext;
	uniforms: Record<string, { value: unknown }>;
	/** Ask for frames. They keep coming for as long as `frame` returns true and the element is on screen. */
	wake: () => void;
	destroy: () => void;
}

interface Options {
	fragment: string;
	uniforms: (gl: OGLRenderingContext) => Record<string, { value: unknown }>;
	/** Called before each draw with the seconds since the last one. Return false to stop until the next wake. */
	frame: (delta: number, uniforms: Stage['uniforms']) => boolean;
	alpha?: boolean;
	maxDpr?: number;
}

/** A single fullscreen shader inside an element, which only runs while it can be seen. Null without WebGL. */
export function createStage(el: HTMLElement, { fragment, uniforms: build, frame, alpha = true, maxDpr = 1.5 }: Options): Stage | null {
	let renderer: Renderer;
	try {
		renderer = new Renderer({ alpha, premultipliedAlpha: true, depth: false, antialias: false });
	} catch {
		return null;
	}
	const gl = renderer.gl;
	if (!gl) return null;

	const uniforms: Stage['uniforms'] = { uView: { value: [1, 1] }, ...build(gl) };
	const program = new Program(gl, { vertex, fragment, uniforms, depthTest: false, depthWrite: false });
	const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
	gl.canvas.className = 'absolute inset-0 size-full';
	el.appendChild(gl.canvas);

	let id = 0;
	let last = 0;
	let visible = false;
	let dead = false;

	const tick = (now: number) => {
		id = 0;
		if (!visible || dead) return;
		const more = frame(Math.min((now - (last || now)) / 1000, 0.1), uniforms);
		last = more ? now : 0;
		renderer.render({ scene: mesh });
		if (more) wake();
	};
	const wake = () => {
		if (!id && visible && !dead) id = requestAnimationFrame(tick);
	};

	const sized = new ResizeObserver(() => {
		renderer.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
		renderer.setSize(el.clientWidth, el.clientHeight);
		uniforms.uView.value = [el.clientWidth, el.clientHeight];
		wake();
	});
	const seen = new IntersectionObserver(
		([entry]) => {
			visible = entry.isIntersecting;
			last = 0;
			wake();
		},
		{ rootMargin: '10%' },
	);
	sized.observe(el);
	seen.observe(el);

	return {
		gl,
		uniforms,
		wake,
		destroy: () => {
			dead = true;
			cancelAnimationFrame(id);
			sized.disconnect();
			seen.disconnect();
			gl.canvas.remove();
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		},
	};
}

let software: boolean | undefined;

/** True when the browser would draw WebGL on the processor, which is far too slow for moving shaders. */
function drawsInSoftware() {
	if (software === undefined) {
		const gl = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true });
		software = !gl;
		gl?.getExtension('WEBGL_lose_context')?.loseContext();
	}
	return software;
}

/** Whether shaders should hold one good frame rather than move. */
export const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || drawsInSoftware();
