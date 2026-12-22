'use client';

import { m, useMotionTemplate, useReducedMotion, useScroll, useTransform } from 'motion/react';
import React, { useRef } from 'react';

const refusals = ['No Wix.', 'No WordPress.', 'No vibecoding.'];

/** One line that is read on the way up the screen, then eaten letter by letter from its tail as it passes the hole. */
const Line: React.FC<{ text: string }> = ({ text }) => {
	const ref = useRef<HTMLParagraphElement>(null);
	const still = useReducedMotion();
	const { scrollYProgress } = useScroll({ target: ref, offset: ['center 0.56', 'center 0.24'] });
	const letters = Array.from(text);

	return (
		<m.p
			ref={ref}
			style={{ '--p': still ? 0 : scrollYProgress } as React.ComponentProps<typeof m.p>['style']}
			className='font-title font-extrabold tracking-[-0.055em] leading-none text-[11.5vw] md:text-[9.5vw] whitespace-nowrap'>
			<span className='sr-only'>{text}</span>
			<span aria-hidden>
				{letters.map((letter, i) => (
					<span
						key={i}
						className='swallowed'
						style={{ '--d': (letters.length - 1 - i) / letters.length, '--i': i } as React.CSSProperties}>
						{letter === ' ' ? '\u00a0' : letter}
					</span>
				))}
			</span>
		</m.p>
	);
};

const Refusals: React.FC = () => {
	const track = useRef<HTMLDivElement>(null);
	const { scrollYProgress } = useScroll({ target: track, offset: ['start 0.6', 'end 0.4'] });
	const size = useTransform(scrollYProgress, [0, 1], [0.45, 1.25]);
	const opacity = useTransform(scrollYProgress, (v) => Math.min(1, Math.max(0, (v - 0.02) / 0.08)));
	const transform = useMotionTemplate`scale(${size})`;

	return (
		<section aria-label='What we do not do' className='z-10 overflow-x-clip'>
			<div ref={track} className='pt-0'>
				<div aria-hidden className='sticky top-[40svh] h-0 z-10'>
					<m.div style={{ transform, opacity }} className='singularity absolute! right-[5vw] top-0 size-[17vw] -mt-[8.5vw] max-w-64 max-h-64' />
				</div>
				<div className='flex flex-col gap-[24svh] px-[6vw] pb-[26svh]'>
					{refusals.map((text) => (
						<Line key={text} text={text} />
					))}
				</div>
			</div>

			<div className='px-[6vw] pb-28 md:pb-44'>
				<p className='font-title font-extrabold tracking-[-0.05em] leading-[0.98] text-[clamp(2.6rem,7.4vw,8rem)] max-w-[15ch] text-balance'>
					Just a really good website.
				</p>
			</div>
		</section>
	);
};

export default Refusals;
