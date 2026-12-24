import {ImageResponse} from 'next/og';
export const alt = 'Islam Nor Bouya — Building things. Finding my own way.';
export const size = {width: 1200, height: 630};
export const contentType = 'image/png';
export default function Image() {
  return new ImageResponse(<div style={{display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#f4f2e9', color: '#242621', width: '100%', height: '100%', padding: '60px 70px', fontFamily: 'sans-serif'}}><div style={{display: 'flex', justifyContent: 'space-between', fontSize: 20, letterSpacing: 3}}><span>BOUYA / PERSONAL SPACE</span><span>MOROCCO ↗</span></div><div style={{display: 'flex', flexDirection: 'column', fontWeight: 800, fontSize: 110, letterSpacing: -7, lineHeight: 1}}><span>Islam Nor</span><span style={{color: '#2455ee'}}>Bouya.</span></div><div style={{display: 'flex', justifyContent: 'space-between', fontSize: 28}}><span>Building things. Finding my own way.</span><span style={{color: '#2455ee'}}>bouya.xyz</span></div></div>, size);
}
