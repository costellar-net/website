'use client';

import { AnimatePresence, m } from 'motion/react';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import clsx from 'clsx';
import { features } from '@/lib/features';
import Grainient from './Grainient';
import { prefersStill } from './stage';

const night = ['#060507', '#0a1024', '#15244f', '#27448c', '#4168bd'];

type Side = 'left' | 'right' | 'top' | 'bottom';

/** The stars trace the Costellar logo: six around the ring, two at the tips of the disk. In percent of the chart. */
const stars: { x: number; y: number; side: Side }[] = [
	{ x: 5, y: 73, side: 'bottom' },
	{ x: 27, y: 42, side: 'left' },
	{ x: 42, y: 20, side: 'left' },
	{ x: 65, y: 21, side: 'top' },
	{ x: 91, y: 32, side: 'top' },
	{ x: 74, y: 61, side: 'right' },
	{ x: 59, y: 80, side: 'right' },
	{ x: 35, y: 76, side: 'bottom' },
];
const lines = [
	[0, 1],
	[1, 2],
	[2, 3],
	[3, 4],
	[4, 5],
	[5, 6],
	[6, 7],
	[0, 7],
	[0, 4],
];

const labelSide: Record<Side, string> = {
	left: 'right-full mr-1 text-right',
	right: 'left-full ml-1 text-left',
	top: 'bottom-full mb-1 text-center',
	bottom: 'top-full mt-0 text-center',
};

const Constellation: React.FC = () => {
	const [active, setActive] = useState(0);
	const [still, setStill] = useState(false);
	const feature = features[active];

	useEffect(() => setStill(prefersStill()), []);

	return (
		<section className='px-[6vw] py-20 md:py-28 overflow-hidden'>
			<div aria-hidden className='night absolute! inset-y-0 -inset-x-[20%] lg:left-[18%] lg:right-[-14%] pointer-events-none'>
				<Grainient
					type='radial'
					colors={night}
					speed={still ? 0 : 1.1}
					grainAnimated={!still}
					grainAmount={0.07}
					flow={1.1}
					silk={0.5}
					interactive={false}
					clickSwirl={false}
					intro={false}
					dpr={1}
				/>
			</div>

			<div className='grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-x-12 gap-y-10 items-center'>
				<div className='contents lg:flex lg:flex-col lg:gap-14'>
					<div>
						<h2 className='display'>Every site gets all eight.</h2>
					</div>

					<div aria-live='polite' className='max-lg:order-3 min-h-[17rem] md:min-h-[13rem]'>
						<AnimatePresence mode='wait' initial={false}>
							<m.div
								key={active}
								initial={{ opacity: 0, y: 10 }}
								animate={{ opacity: 1, y: 0 }}
								exit={{ opacity: 0, y: -6 }}
								transition={{ duration: 0.18 }}>
								<h3 className='font-title font-bold tracking-[-0.03em] leading-tight text-3xl md:text-4xl'>{feature.name}</h3>
								<p className='mt-4 text-base md:text-lg leading-relaxed text-[#cdd2e0] max-w-[58ch]'>{feature.description}</p>
								{feature.name.startsWith('95+') && (
									<p className='mt-3 text-sm text-[#97a0b8]'>Based on Lighthouse desktop scores.</p>
								)}
							</m.div>
						</AnimatePresence>
					</div>
				</div>

				<div className='max-lg:order-2 w-full aspect-square md:aspect-[6/5] max-w-[52rem] mx-auto lg:px-0'>
					<svg aria-hidden viewBox='0 0 100 100' preserveAspectRatio='none' className='absolute! inset-0 size-full overflow-visible'>
						{lines.map(([a, b]) => {
							const lit = a === active || b === active;
							return (
								<line
									key={`${a}-${b}`}
									x1={stars[a].x}
									y1={stars[a].y}
									x2={stars[b].x}
									y2={stars[b].y}
									vectorEffect='non-scaling-stroke'
									className='transition-[stroke] duration-500'
									stroke={lit ? '#ffd9a3' : '#9fb2e0'}
									strokeOpacity={lit ? 0.95 : 0.6}
									strokeWidth={lit ? 1.75 : 1}
								/>
							);
						})}
					</svg>
					{features.map((item, i) => {
						const star = stars[i];
						if (!star) return null;
						const on = i === active;
						return (
							<button
								key={item.name}
								type='button'
								aria-pressed={on}
								onClick={() => setActive(i)}
								onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(i)}
								style={{ left: `${star.x}%`, top: `${star.y}%` }}
								className='group focusable absolute! size-12 -translate-1/2 rounded-full cursor-pointer center'>
								<span aria-hidden className={clsx('star', on && 'star-on')} />
								<span
									className={clsx(
										'max-md:sr-only md:absolute! w-max max-w-40 leading-tight font-medium transition-colors duration-300',
										labelSide[star.side],
										on ? 'text-[#ffe3bb]' : 'text-[#cdd6ee] group-hover:text-white',
									)}>
									{item.name}
								</span>
							</button>
						);
					})}
				</div>
			</div>
			<Link
				href='/features'
				className='focusable rounded-md mt-8 text-lg font-medium underline decoration-accent/60 decoration-2 underline-offset-[6px] hover:decoration-accent transition-colors'>
				Read about every feature
			</Link>
		</section>
	);
};

export default Constellation;
