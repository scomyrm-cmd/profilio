'use client';
import {useState, type KeyboardEvent} from 'react';
import {CredentialManager} from './credential-manager';
import {ProfileEditor} from './profile-editor';
type View = 'credentials' | 'profile';
const views: {id: View; label: string}[] = [{id: 'credentials', label: 'Skills & certificates'}, {id: 'profile', label: 'Profile settings'}];

export function OwnerStudio({initialView = 'credentials'}: {initialView?: View}) {
  const [active, setActive] = useState<View>(initialView);
  const [visited, setVisited] = useState({credentials: initialView === 'credentials', profile: initialView === 'profile'});
  function select(id: View) {setActive(id); setVisited(value => ({...value, [id]: true}));}
  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    const index = views.findIndex(view => view.id === active);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? views.length - 1 : event.key === 'ArrowRight' ? (index + 1) % views.length : event.key === 'ArrowLeft' ? (index + views.length - 1) % views.length : -1;
    if (next < 0) return;
    event.preventDefault(); select(views[next].id); document.getElementById(`studio-tab-${views[next].id}`)?.focus();
  }
  return <><div className="studio-tabs" role="tablist" aria-label="Owner studio sections" onKeyDown={keyboard}>{views.map(view => <button key={view.id} id={`studio-tab-${view.id}`} type="button" role="tab" aria-selected={active === view.id} aria-controls={`studio-panel-${view.id}`} tabIndex={active === view.id ? 0 : -1} onClick={() => select(view.id)}>{view.label}</button>)}</div>
    <div id="studio-panel-credentials" role="tabpanel" aria-labelledby="studio-tab-credentials" hidden={active !== 'credentials'}>{visited.credentials && <CredentialManager/>}</div>
    <div id="studio-panel-profile" role="tabpanel" aria-labelledby="studio-tab-profile" hidden={active !== 'profile'}>{visited.profile && <ProfileEditor/>}</div></>;
}
