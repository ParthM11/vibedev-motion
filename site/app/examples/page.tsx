'use client';

import dynamic from 'next/dynamic';

const ExamplesClient = dynamic(() => import('./ExamplesClient'), { ssr: false });

export default function ExamplesPage() {
  return (
    <div id="root">
      <ExamplesClient />
    </div>
  );
}
