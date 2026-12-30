import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/dm-sans';
import '@fontsource/instrument-serif/400-italic.css';
import './globals.css';
import './learning.css';
import { getPublicProfile } from '@/lib/profile-store';
import { profileDescription } from '@/lib/profile-core';
import { MusicProvider } from '@/components/music-player';

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getPublicProfile();
  const description = profileDescription(profile);
  return {
    metadataBase: new URL(profile.site),
    title: `${profile.name} — Personal portfolio`,
    description,
    applicationName: 'Bouya',
    authors: [{ name: profile.name, url: profile.github }],
    alternates: { canonical: '/' },
    openGraph: {
      title: profile.name,
      description,
      url: profile.site,
      siteName: 'Bouya',
      locale: 'en_US',
      type: 'website',
    },
    twitter: { card: 'summary_large_image', title: profile.name, description },
    robots: { index: true, follow: true },
    icons: { icon: '/icon.svg', apple: profile.imageSrc },
  };
}
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#060b13',
  colorScheme: 'dark',
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <MusicProvider>
          <a className="skip-link" href="#main">
            Skip to content
          </a>
          {children}
        </MusicProvider>
      </body>
    </html>
  );
}
