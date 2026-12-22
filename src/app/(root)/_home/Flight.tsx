'use client';

import { m, useMotionTemplate, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import Link from 'next/link';
import React, { useRef } from 'react';

const steps = [
	{ name: 'Free quote', text: 'Answer a few short questions and watch the estimate update.' },
	{ name: 'Half to start', text: 'Pay half of the base price and we start building.' },
	{ name: 'Revise freely', text: 'Unlimited revisions until you are happy. The other half is due when we are done.' },
	{ name: 'You own it', text: 'You get the complete source code, and free help moving to the hosting you choose.' },
];

/** The climb, as a share of the chart's height at a share of its width. */
const climb = (x: number) => 0.94 - 0.86 * Math.pow(x, 1.75);
const spots = [0.03, 0.29, 0.55, 0.81];
const path = Array.from({ length: 41 }, (_, i) => `${i ? 'L' : 'M'}${i * 2.5} ${(climb(i / 40) * 100).toFixed(2)}`).join(' ');

const Flight: React.FC = () => {
	const chart = useRef<HTMLDivElement>(null);
	const still = useReducedMotion();
	const { scrollYProgress } = useScroll({ target: chart, offset: ['start 0.85', 'end 0.75'] });
	const eased = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
	const progress = useTransform(eased, (v) => (still ? 1 : Math.min(1, Math.max(0, v))));

	const hidden = useTransform(progress, (v) => (1 - v) * 100);
	const clipX = useMotionTemplate`inset(-20% ${hidden}% -20% 0)`;
	const passed = useTransform(progress, (v) => v * 100);
	const clipRest = useMotionTemplate`inset(-20% 0 -20% ${passed}%)`;
	const clipY = useMotionTemplate`inset(0 -10px ${hidden}% -10px)`;
	const left = useTransform(progress, (v) => `${v * 100}%`);
	const top = useTransform(progress, (v) => `${climb(v) * 100}%`);

	return (
		<section className='px-[6vw] pt-20 md:pt-24 pb-20 md:pb-24 overflow-hidden'>
			<h2 className='display max-w-[10ch]'>We build it. You keep it.</h2>

			<div ref={chart} className='mt-14 md:-mt-16 lg:-mt-24 md:pb-6'>
				{/* Wide screens: a launch curve, with each step hanging from it */}
				<div aria-hidden className='max-md:hidden absolute! inset-x-0 top-0 h-[24rem]'>
					{/* The dots only cover what is still ahead, so they never show through the line */}
					<m.div style={{ clipPath: clipRest }} className='absolute! inset-0'>
						<svg viewBox='0 0 100 100' preserveAspectRatio='none' className='size-full overflow-visible' fill='none'>
							<path d={path} vectorEffect='non-scaling-stroke' stroke='#4a423b' strokeWidth='1.5' strokeDasharray='2 7' strokeLinecap='round' />
						</svg>
					</m.div>
					<m.div style={{ clipPath: clipX }} className='absolute! inset-0'>
						<svg viewBox='0 0 100 100' preserveAspectRatio='none' className='size-full overflow-visible' fill='none'>
							<defs>
								<linearGradient id='flight-trail' x1='0' x2='1' y1='0' y2='0'>
									<stop offset='0' stopColor='#c4581c' stopOpacity='0.25' />
									<stop offset='0.6' stopColor='#f0a158' />
									<stop offset='1' stopColor='#fff1dc' />
								</linearGradient>
							</defs>
							<path d={path} vectorEffect='non-scaling-stroke' stroke='url(#flight-trail)' strokeWidth='4' strokeLinecap='round' />
						</svg>
					</m.div>
					<m.span style={{ left, top }} className='comet absolute! -translate-1/2' />
				</div>

				{/* Phones: the same line, straight down */}
				<div aria-hidden className='md:hidden absolute! left-[5px] top-2 bottom-8 w-0.5 bg-[#3a332d]'>
					<m.div style={{ clipPath: clipY }} className='absolute! inset-0 bg-linear-to-b from-[#c4581c] to-[#fff1dc]' />
				</div>

				<ol className='md:h-[37rem] max-md:flex max-md:flex-col max-md:gap-11'>
					{steps.map((step, i) => (
						<li
							key={step.name}
							style={{ '--x': `${spots[i] * 100}%`, '--y': `${climb(spots[i]) * 24}rem` } as React.CSSProperties}
							className='max-md:pl-9 md:absolute! md:left-(--x) md:top-(--y) md:w-[19%]'>
							<span
								aria-hidden
								className='absolute! left-0 top-2 size-3 rounded-full bg-[#ffe3bb] shadow-[0_0_18px_4px_#e08a3f99] md:-top-1.5 md:-left-1.5'
							/>
							<h3 className='md:mt-9 font-title font-bold tracking-[-0.03em] leading-tight text-2xl lg:text-3xl'>{step.name}</h3>
							<p className='mt-2.5 text-base lg:text-lg leading-snug text-pretty text-[#c2bab0]'>{step.text}</p>
						</li>
					))}
				</ol>
			</div>

			<p className='mt-14 md:mt-4 text-lg leading-snug text-[#b9b1a7] max-w-[46ch] md:ml-auto md:text-right'>
				Want us to stay on board after launch?{' '}
				<Link
					href='/management'
					className='focusable rounded-md inline! text-[#f6f1e9] underline decoration-accent/60 decoration-2 underline-offset-4 hover:decoration-accent transition-colors'>
					Site management
				</Link>{' '}
				is there if you want it, and never required.
			</p>
		</section>
	);
};

export default Flight;
