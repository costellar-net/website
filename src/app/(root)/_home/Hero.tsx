'use client';

import { m, useMotionValueEvent, useScroll, useTransform } from 'motion/react';
import React, { useRef, useState } from 'react';
import clsx from 'clsx';
import BlackHole from './BlackHole';
import QuoteLink from './QuoteLink';

const lines = ['Modern.', 'Fast.', 'Awesome.'];

const Hero: React.FC = () => {
	const track = useRef<HTMLElement>(null);
	const heading = useRef<HTMLHeadingElement>(null);
	const dive = useRef(0);
	const excite = useRef(0);
	const [scene, setScene] = useState<'off' | 'live' | 'still'>('off');

	const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] });
	useMotionValueEvent(scrollYProgress, 'change', (v) => {
		dive.current = v;
	});
	const opacity = useTransform(scrollYProgress, (v) => Math.max(0, 1 - v / 0.35));
	const x = useTransform(scrollYProgress, [0, 0.4], [0, 90]);
	const visibility = useTransform(scrollYProgress, (v) => (v > 0.38 ? 'hidden' : 'visible'));

	return (
		<header ref={track} className={scene === 'still' ? 'h-svh' : 'h-[190svh] -mb-[34svh] motion-reduce:h-svh motion-reduce:mb-0'}>
			<div className='sticky top-0 h-svh overflow-hidden'>
				<BlackHole heading={heading} dive={dive} excite={excite} onState={setScene} />

				<div className='h-full flex flex-col justify-end wide:justify-center px-[6vw] pb-[7svh] wide:pb-0 wide:pt-[4svh] short:pt-14 pointer-events-none'>
					<h1
						ref={heading}
						className={clsx(
							'w-fit font-title font-extrabold tracking-[-0.055em] leading-[0.9] text-[min(18.5vw,13svh)] wide:text-[min(10.6vw,21svh)] short:text-[17svh] text-[#f6f1e9] pointer-events-auto',
							scene !== 'off' && 'text-transparent!',
						)}>
						{lines.map((line) => (
							<React.Fragment key={line}>
								<span className='block'>
									<span data-line>{line}</span>
								</span>{' '}
							</React.Fragment>
						))}
					</h1>
					<m.div style={{ opacity, x, visibility }} className='mt-6 md:mt-9 short:mt-3 max-w-[27rem] short:max-w-none 2xl:max-w-[34rem] pointer-events-auto'>
						<p className='text-lg md:text-[1.375rem] short:text-base 2xl:text-[1.75rem] leading-snug text-pretty text-[#d9d2c8]'>
							Completely custom websites that pull people in and keep them there.
						</p>
						<div className='mt-6 md:mt-8 short:mt-4 flex flex-wrap items-center gap-x-7 gap-y-4'>
							<QuoteLink
								href='/quote'
								onPointerEnter={() => (excite.current = 1)}
								onPointerLeave={() => (excite.current = 0)}>
								Get a free quote
							</QuoteLink>
							<a
								href='#work'
								className='focusable rounded-md text-lg font-medium text-[#f6f1e9] underline decoration-accent/60 decoration-2 underline-offset-[6px] hover:decoration-accent transition-colors'>
								See our work
							</a>
						</div>
					</m.div>
				</div>
			</div>
		</header>
	);
};

export default Hero;
