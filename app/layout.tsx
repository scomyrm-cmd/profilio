import type {Metadata, Viewport} from 'next';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/dm-sans';
import '@fontsource/instrument-serif/400-italic.css';
import './globals.css';
import {profile} from '@/lib/profile';
import {MusicProvider} from '@/components/music-player';
import {EntryGate} from '@/components/entry-gate';

export const metadata: Metadata = {
  metadataBase: new URL(profile.site),
  title: 'Islam Nor Bouya — Building things. Finding my own way.',
  description: 'The personal corner of Islam Nor Bouya. A student in Morocco exploring programming, cybersecurity, skating, and whatever sparks his curiosity. Projects, interests, and things in progress.',
  applicationName: 'Bouya',
  authors: [{name: profile.name, url: profile.github}],
  alternates: {canonical: '/'},
  openGraph: {title: 'Islam Nor Bouya', description: 'Building things. Finding my own way. A little corner of the internet, from Morocco.', url: profile.site, siteName: 'Bouya', locale: 'en_US', type: 'website'},
  twitter: {card: 'summary_large_image', title: 'Islam Nor Bouya', description: 'Building things. Finding my own way.'},
  robots: {index: true, follow: true},
  icons: {icon: '/icon.svg', apple: '/profile.webp'},
};
export const viewport: Viewport = {width: 'device-width', initialScale: 1, themeColor: '#08090c', colorScheme: 'dark'};
export default function RootLayout({children}: {children: React.ReactNode}) {
  return <html lang="en"><body><EntryGate/><MusicProvider><a className="skip-link" href="#main">Skip to content</a>{children}</MusicProvider></body></html>;
}
