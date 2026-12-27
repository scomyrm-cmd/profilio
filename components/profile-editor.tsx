'use client';
import {useEffect, useRef, useState, type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import type {ProfileEditorState} from '@/lib/profile-core';
import {Arrow} from './icons';

export function ProfileEditor() {
  const router = useRouter();
  const [data, setData] = useState<ProfileEditorState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [preview, setPreview] = useState('');
  const [resetPicture, setResetPicture] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => () => {if (preview) URL.revokeObjectURL(preview);}, [preview]);
  async function load(signal?: AbortSignal) {
    setLoading(true); setError('');
    try {
      const response = await fetch('/api/admin/profile', {cache: 'no-store', signal});
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setData(result);
    } catch (cause) {if (!signal?.aborted) setError(cause instanceof Error ? cause.message : 'Your profile could not load.');}
    finally {if (!signal?.aborted) setLoading(false);}
  }
  useEffect(() => {const controller = new AbortController(); void load(controller.signal); return () => controller.abort();}, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data) return;
    const form = new FormData(event.currentTarget);
    form.set('revision', data.revision);
    form.set('resetPicture', String(resetPicture));
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch('/api/admin/profile', {method: 'PUT', body: form});
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setData(result); setPreview(''); setResetPicture(false);
      setNotice('Profile saved. Your website is updated.');
      router.refresh();
    } catch (cause) {setError(cause instanceof Error ? cause.message : 'Your profile could not be saved.');}
    finally {setBusy(false);}
  }
  return <section className="profile-settings" aria-labelledby="profile-settings-title">
    <div className="profile-settings-heading"><span className="mono eyebrow">THE PERSON BEHIND THE PAGE</span><h2 id="profile-settings-title">Make it feel <em>like you.</em></h2><p>Update your details, words, and picture. Saving publishes your changes to the website.</p></div>
    {notice && <p className="admin-notice" role="status">✓ {notice}</p>}
    {error && <div className="admin-error" role="alert"><p>{error}</p><button className="text-link" onClick={() => load()} disabled={busy}>Reload saved profile</button></div>}
    {loading ? <p className="shelf-message" role="status">Opening your profile…</p> : data && <form key={data.revision} onSubmit={save}>
      <fieldset className="profile-fieldset" disabled={busy}><legend className="sr-only">Your public profile</legend>
        <div className="profile-picture-editor"><div className="profile-editor-avatar"><img src={preview || (resetPicture ? '/profile.webp' : data.imageSrc)} alt="Profile picture preview" width={128} height={128}/></div><div className="admin-field"><label htmlFor="profile-picture-file">Profile picture</label><input ref={fileInput} id="profile-picture-file" name="file" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => {
          const file = event.target.files?.[0]; setNotice('');
          if (!file) {setPreview(''); return;}
          if (file.size > 3 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {setError('Choose a JPG, PNG, or WebP picture smaller than 3 MB.'); event.target.value = ''; return;}
          setError(''); setResetPicture(false); setPreview(URL.createObjectURL(file));
        }}/><small>JPG, PNG, or WebP · up to 3 MB. Your picture appears in the hero, About section, and profile icon.</small>{data.imageSrc !== '/profile.webp' && <button className="text-link profile-reset-picture" type="button" aria-pressed={resetPicture} onClick={() => {setResetPicture(true); setPreview(''); if (fileInput.current) fileInput.current.value = '';}}>Use original picture <Arrow diagonal/></button>}</div></div>
        <div className="profile-form-group"><h3>The basics</h3><div className="admin-form-grid">
          <label className="admin-field">Full name <input name="name" defaultValue={data.fields.name} required maxLength={60} autoComplete="name"/></label>
          <label className="admin-field">Nickname <input name="nickname" defaultValue={data.fields.nickname} maxLength={40}/></label>
          <label className="admin-field">Age <input name="age" type="number" min="1" max="120" step="1" defaultValue={data.fields.age} required inputMode="numeric"/></label>
          <label className="admin-field">Country <input name="country" defaultValue={data.fields.country} required maxLength={60} autoComplete="country-name"/></label>
          <label className="admin-field">School / education <input name="school" defaultValue={data.fields.school} maxLength={120}/></label>
          <label className="admin-field">Short role <input name="role" defaultValue={data.fields.role} maxLength={60} required placeholder="e.g. student"/></label>
          <label className="admin-field admin-span">Short introduction <textarea name="introduction" rows={2} maxLength={300} defaultValue={data.fields.introduction}/><small>Appears after your age, role, and country in the hero.</small></label>
        </div></div>
        <div className="profile-form-group"><h3>A little more about you</h3><div className="admin-form-grid">
          <label className="admin-field admin-span">About me <textarea name="bio" rows={7} maxLength={3000} defaultValue={data.fields.bio}/><small>Your name, age, school, and country appear automatically above this text. Leave a blank line between paragraphs.</small></label>
          <label className="admin-field">Interests <textarea name="interests" rows={3} maxLength={1200} defaultValue={data.fields.interests.join(', ')}/><small>Separate labels with commas or new lines. Up to 12.</small></label>
          <label className="admin-field">Favorite series <textarea name="shows" rows={3} maxLength={1200} defaultValue={data.fields.shows.join('\n')}/><small>One per line, up to 12.</small></label>
        </div></div>
        <div className="profile-form-group"><h3>Find you elsewhere</h3><div className="admin-form-grid">
          <label className="admin-field">GitHub username <input name="githubUsername" defaultValue={data.fields.githubUsername} maxLength={39} required autoCapitalize="off" spellCheck={false}/><small>The public account linked to your projects.</small></label>
          <label className="admin-field">Instagram username <input name="instagramUsername" defaultValue={data.fields.instagramUsername} maxLength={31} autoCapitalize="off" spellCheck={false} placeholder="offline.kny"/></label>
          <label className="admin-field">Discord username <input name="discord" defaultValue={data.fields.discord} maxLength={64} autoCapitalize="off" spellCheck={false}/></label>
          <label className="admin-field">Spotify profile link <input name="spotify" type="url" defaultValue={data.fields.spotify} maxLength={200} placeholder="https://open.spotify.com/user/…"/></label>
        </div></div>
        <div className="admin-form-footer"><p className="profile-save-note">Your changes are saved online and appear on the public portfolio.</p><button className="button button-blue" disabled={busy} type="submit">{busy ? 'Saving…' : <>Save profile <Arrow diagonal/></>}</button></div>
      </fieldset>
    </form>}
  </section>;
}
