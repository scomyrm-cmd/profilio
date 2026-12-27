import {ImageResponse} from 'next/og';
import {getPublicProfile} from '@/lib/profile-store';
import {displayNameParts} from '@/lib/profile-core';
export const alt = 'Bouya — A personal corner of the internet.';
export const size = {width: 1200, height: 630};
export const contentType = 'image/png';
export const runtime = 'nodejs';
export const revalidate = 300;
export default async function Image() {
  const profile = await getPublicProfile();
  const name = displayNameParts(profile.name);
  const fontSize = Math.min(110, Math.max(28, Math.floor(1650 / Math.max(name.first.length, name.last.length, 1))));
  return new ImageResponse(<div style={{display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#08090c', color: '#cdd0dc', width: '100%', height: '100%', padding: '60px 70px', fontFamily: 'sans-serif'}}><div style={{display: 'flex', justifyContent: 'space-between', fontSize: 20, letterSpacing: 3}}><span>BOUYA / PERSONAL SPACE</span><span>{profile.country.toUpperCase()} ↗</span></div><div style={{display: 'flex', flexDirection: 'column', fontWeight: 800, fontSize, letterSpacing: -4, lineHeight: 1}}><span>{name.first}</span>{name.last && <span style={{color: '#8998ee'}}>{name.last}.</span>}</div><div style={{display: 'flex', justifyContent: 'space-between', fontSize: 28}}><span>Building things. Finding my own way.</span><span style={{color: '#8998ee'}}>bouya.xyz</span></div></div>, size);
}
