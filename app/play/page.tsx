import type { Metadata } from 'next';
import Bay from './bay';
import './play.css';

export const metadata: Metadata = {
  title: 'Bouya Bay — SCOMY Arcade',
  description:
    'Drive, walk and skate across a coastal city, chase time-trial records and find the sixteen hidden pieces of SCOMY’s portfolio.',
  alternates: { canonical: '/play' },
  openGraph: { url: '/play', title: 'Bouya Bay', description: 'A playable open-world portfolio.' },
};

export default function Play() {
  return (
    <main tabIndex={-1} id="main" className="bay" aria-label="Bouya Bay driving game">
      <Bay />
      <noscript>
        Turn on JavaScript to drive in Bouya Bay. <a href="/">Return to the portfolio</a>.
      </noscript>
    </main>
  );
}
