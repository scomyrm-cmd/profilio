'use client';
export default function Error({reset}: {reset: () => void}) {return <main className="not-found section-shell"><p className="mono">A LITTLE DETOUR</p><h1>One more<br/><em>try?</em></h1><p>This page hit a temporary problem.</p><button className="button button-blue" onClick={reset}>Try again ↻</button></main>;}
