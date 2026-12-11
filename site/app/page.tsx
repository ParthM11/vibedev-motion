'use client';

import dynamic from 'next/dynamic';

/* The entire experience is client-side (Rapier WASM + rAF loops) —
   skip SSR so the physics engine never touches the server bundle. */
const App = dynamic(() => import('../src/App'), { ssr: false });

export default function Page() {
  return (
    <div id="root">
      <App />
    </div>
  );
}
