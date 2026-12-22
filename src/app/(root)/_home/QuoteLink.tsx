import clsx from 'clsx';
import Link from 'next/link';
import React from 'react';

type P = React.ComponentProps<typeof Link> & { large?: boolean };

/** The page's one call to action. */
const QuoteLink: React.FC<P> = ({ className, large, children, ...props }) => (
	<Link className={clsx('quote-link focusable font-title font-bold whitespace-nowrap', className)} {...props}>
		<span className={large ? 'px-9 py-5 text-xl md:text-2xl' : 'px-6 py-4 text-lg'}>{children}</span>
	</Link>
);

export default QuoteLink;
