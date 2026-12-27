'use client';
import {useEffect, useState} from 'react';
import {signOut} from 'next-auth/react';
import {Arrow} from './icons';
import {OWNER_STUDIO_PATH} from '@/lib/owner';

export function OwnerMenu() {
  const [owner, setOwner] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/owner', {cache: 'no-store', signal: controller.signal}).then(r => r.ok ? r.json() : null).then(data => setOwner(data?.owner === true)).catch(() => {});
    return () => controller.abort();
  }, []);
  if (!owner) return null;
  return <details className="owner-menu"><summary><Arrow diagonal/> Owner menu</summary><div><span className="mono">JUST YOUR CORNER</span><a href={OWNER_STUDIO_PATH}>Skills & certificates <Arrow diagonal/></a><a href={`${OWNER_STUDIO_PATH}?view=profile`}>Profile settings <Arrow diagonal/></a><button onClick={() => signOut({redirectTo: '/'})}>Sign out</button></div></details>;
}
