import { ImageResponse } from 'next/og';
import { join } from 'node:path';
import sharp from 'sharp';
import { getPublicProfile } from '@/lib/profile-store';
import { displayNameParts } from '@/lib/profile-core';
export const alt = 'Bouya — personal portfolio with a black-and-white skate photograph';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const runtime = 'nodejs';
export const revalidate = 300;

export default async function Image() {
  const profile = await getPublicProfile();
  const name = displayNameParts(profile.name);
  const fontSize = Math.min(
    116,
    Math.max(28, Math.floor(830 / Math.max(name.first.length, name.last.length, 1))),
  );
  const background = await sharp(join(process.cwd(), 'public', 'skate.webp'))
    .resize(580, size.height)
    .jpeg()
    .toBuffer();
  return new ImageResponse(
    <div style={{ display: 'flex', width: '100%', height: '100%', background: '#11100f', color: '#f3f6ff' }}>
      <img
        alt=""
        src={'data:image/jpeg;base64,' + background.toString('base64')}
        width={580}
        height={size.height}
        style={{ position: 'absolute', right: 0 }}
      />
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 68,
          width: 780,
          height: '100%',
          backgroundImage: 'linear-gradient(90deg, #11100f 79%, #11100f00)',
        }}
      >
        <span style={{ fontSize: 32, fontWeight: 700, letterSpacing: -1 }}>bouya.xyz</span>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            fontWeight: 700,
            fontSize,
            letterSpacing: -0.055 * fontSize,
            lineHeight: 1,
          }}
        >
          <span>{name.first}</span>
          {name.last && <span style={{ color: '#ff744c' }}>{name.last}.</span>}
        </div>
        <span style={{ fontSize: 23, letterSpacing: 4, color: '#ff744c' }}>PERSONAL PORTFOLIO</span>
      </div>
    </div>,
    size,
  );
}
