'use client';

import { animate, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import React, { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import Email from '@/components/Email';
import QuoteLink from './QuoteLink';
import Planet from './Planet';

/** Keep in step with `sizes` in quote/page.tsx, which is what the quote form charges. */
const sizes = [
	{ name: '1 page', cost: 1500 },
	{ name: '1–5 pages', cost: 2000 },
	{ name: '1–10 pages', cost: 2500 },
	{ name: 'Dynamic app', cost: 5000 },
];

const format = (cost: number) => '$' + Math.round(cost).toLocaleString('en-US');

const Pricing: React.FC = () => {
	const [index, setIndex] = useState(0);
	const figure = useRef<HTMLSpanElement>(null);
	const shown = useRef(sizes[0].cost);
	const still = useReducedMotion();

	useEffect(() => {
		const controls = animate(shown.current, sizes[index].cost, {
			duration: still ? 0 : 0.7,
			ease: [0.2, 0.8, 0.2, 1],
			onUpdate: (v) => {
				shown.current = v;
				if (figure.current) figure.current.textContent = format(v);
			},
		});
		return () => controls.stop();
	}, [index, still]);

	return (
		<section id='pricing' className='pt-16 md:pt-20 text-center scroll-mt-10'>
			<div className='z-10 px-[6vw] flex flex-col items-center'>
				<h2 className='font-title font-extrabold tracking-[-0.04em] leading-none text-[clamp(1.75rem,3.6vw,3.25rem)]'>
					How big is your world?
				</h2>

				<fieldset className='mt-8 border-0 grid grid-cols-2 sm:flex sm:flex-wrap justify-center gap-2.5 w-full'>
					<legend className='sr-only'>Website size</legend>
					{sizes.map((size, i) => (
						<label
							key={size.name}
							className={clsx(
								'center min-h-12 px-5 rounded-full cursor-pointer text-lg font-medium transition-colors duration-300 outline-2 outline-transparent outline-offset-2 has-focus-visible:outline-focus',
								i === index ? 'bg-[#f6f1e9] text-[#14100b]' : 'bg-[#1c1815] text-[#d9d2c8] hover:bg-[#2a2420]',
							)}>
							<input type='radio' name='site-size' className='sr-only' checked={i === index} onChange={() => setIndex(i)} />
							{size.name}
						</label>
					))}
				</fieldset>

				<p className='mt-12 md:mt-14 text-xl md:text-2xl text-[#c2bab0]'>It&apos;ll roughly be</p>
				<p className='font-title font-extrabold tracking-[-0.065em] leading-[0.95] text-[clamp(5.5rem,20vw,19rem)]'>
					<span ref={figure}>{format(sizes[0].cost)}</span>
				</p>
				<p className='mt-4 md:mt-6 text-lg md:text-xl leading-snug text-balance text-[#c2bab0] max-w-[34ch]'>
					for a completely custom website that is yours to keep.
				</p>

				<QuoteLink href='/quote' large className='mt-10'>
					Get a free quote
				</QuoteLink>
				<p className='mt-8 text-base md:text-lg leading-relaxed text-[#b9b1a7]'>
					Questions first?{' '}
					<Link
						href='/faq'
						className='focusable rounded-md inline! text-[#f6f1e9] underline decoration-accent/60 decoration-2 underline-offset-4 hover:decoration-accent transition-colors'>
						Read the FAQ
					</Link>{' '}
					or email <Email />
				</p>
			</div>

			{/* Runs on past the section, down behind the footer's card */}
			<div className='-mt-10 h-[38svh] min-h-[21rem]'>
				<Planet kind={index} className='absolute! inset-x-0 top-0 -bottom-[17rem] overflow-hidden pointer-events-none' />
			</div>
		</section>
	);
};

export default Pricing;
