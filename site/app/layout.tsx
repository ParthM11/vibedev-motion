import type { Metadata } from 'next';
import '../src/styles.css';

export const metadata: Metadata = {
  title: 'VibeDev Motion — Physics-driven UI for React',
  description:
    'Rigid-body physics for React interfaces. Rapier WASM + Framer Motion. Impulse-FLIP layouts, magnetic gravity, throwable drag.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
