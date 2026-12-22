import React from 'react';
import Constellation from './_home/Constellation';
import Flight from './_home/Flight';
import Hero from './_home/Hero';
import Pricing from './_home/Pricing';
import Refusals from './_home/Refusals';
import Work from './_home/Work';

export default function Home() {
	return (
		<main className='bg-[#060507] text-[#f6f1e9]'>
			<Hero />
			<Refusals />
			<Work />
			<Constellation />
			<Flight />
			<Pricing />
		</main>
	);
}
