import { TbArrowUpRight } from 'react-icons/tb';
import Link from 'next/link';
import React from 'react';
import { websites } from '../portfolio/websites';
import LiquidImage from './LiquidImage';

const notes: Record<string, string> = {
	'Grainy Ben': 'A film photographer’s portfolio and print shop.',
	'Custom Glass Film': 'Custom window films, with online ordering and dealer inquiries.',
};

/** Both sites fit on one screen: side by side where there is width for it, stacked where there is not. */
const Work: React.FC = () => (
	<section id='work' className='min-h-svh px-[6vw] pt-20 pb-8 flex flex-col justify-center gap-7 lg:gap-[5svh]'>
		<div className='flex flex-wrap items-end justify-between gap-x-10 gap-y-3'>
			<h2 className='display'>Already in orbit.</h2>
			<Link
				href='/portfolio'
				className='focusable rounded-md lg:mb-3 text-lg font-medium underline decoration-accent/60 decoration-2 underline-offset-[6px] hover:decoration-accent transition-colors'>
				See the full portfolio
			</Link>
		</div>

		<div className='grid wide:grid-cols-2 gap-x-[3vw] gap-y-8'>
			{websites.map((site) => (
				<article key={site.name}>
					<LiquidImage
						src={site.image}
						alt={`The ${site.name} home page`}
						sizes='(min-width: 768px) and (orientation: landscape) 43vw, 88vw'
						className='w-full aspect-[16/9] max-h-[27svh] wide:max-h-[52svh] rounded-2xl lg:rounded-3xl'
					/>
					<div className='mt-3 lg:mt-5 flex items-baseline justify-between gap-6'>
						<h3 className='font-title font-extrabold tracking-[-0.04em] leading-tight text-2xl lg:text-[clamp(1.75rem,2.6vw,3rem)]'>
							{site.name}
						</h3>
						<a
							href={site.url}
							target='_blank'
							rel='noopener'
							aria-label={`Visit ${site.name}`}
							className='focusable shrink-0 items-center gap-1.5 rounded-md text-base lg:text-lg font-medium text-accent hover:text-[#f6f1e9] transition-colors'>
							Visit site <TbArrowUpRight aria-hidden className='size-5' />
						</a>
					</div>
					<p className='mt-1 lg:mt-1.5 text-base lg:text-lg leading-snug text-[#b9b1a7]'>{notes[site.name]}</p>
				</article>
			))}
		</div>
	</section>
);

export default Work;
