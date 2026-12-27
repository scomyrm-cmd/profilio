'use client';
import {useEffect, useRef, useState, type FormEvent} from 'react';
import type {Credential} from '@/lib/credentials-core';
import {Arrow} from './icons';

export function CredentialManager() {
  const [items, setItems] = useState<Credential[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<Credential | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [kind, setKind] = useState('certificate');
  const [filter, setFilter] = useState('all');
  const titleInput = useRef<HTMLInputElement>(null);
  const newButton = useRef<HTMLButtonElement>(null);

  async function load(signal?: AbortSignal) {
    setLoading(true); setError('');
    try {
      const response = await fetch('/api/admin/credentials', {cache: 'no-store', signal});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setItems(data.items);
    } catch (cause) {if (!signal?.aborted) setError(cause instanceof Error ? cause.message : 'The shelf could not load.');}
    finally {if (!signal?.aborted) setLoading(false);}
  }
  useEffect(() => {const controller = new AbortController(); void load(controller.signal); return () => controller.abort();}, []);
  useEffect(() => {if (formOpen) titleInput.current?.focus();}, [formOpen, editing]);

  function open(entry: Credential | null) {
    setEditing(entry); setKind(entry?.kind ?? 'certificate'); setFormOpen(true); setError(''); setNotice('');
  }
  function close() {setFormOpen(false); setEditing(null); newButton.current?.focus();}
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    data.set('published', data.get('published') === 'on' ? 'true' : 'false');
    data.set('removeFile', data.get('removeFile') === 'on' ? 'true' : 'false');
    if (editing) data.set('revision', editing.updatedAt);
    const file = data.get('file');
    if (file instanceof File && file.size > 3 * 1024 * 1024) {setError('Choose a file smaller than 3 MB.'); return;}
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch(editing ? `/api/admin/credentials/${editing.id}` : '/api/admin/credentials', {method: editing ? 'PUT' : 'POST', body: data});
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      close();
      await load();
      setNotice(result.item.published ? 'Saved. This entry is now on your portfolio.' : 'Draft saved. Only you can see it.');
    } catch (cause) {setError(cause instanceof Error ? cause.message : 'Your changes could not be saved.');}
    finally {setBusy(false);}
  }
  async function remove(entry: Credential) {
    if (!window.confirm(`Remove “${entry.title}” and its uploaded file? This cannot be undone.`)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch(`/api/admin/credentials/${entry.id}`, {method: 'DELETE', headers: {'If-Match': entry.updatedAt}});
      if (!response.ok) throw new Error((await response.json()).error);
      if (editing?.id === entry.id) close();
      await load(); setNotice('Entry removed.');
    } catch (cause) {setError(cause instanceof Error ? cause.message : 'This entry could not be removed.');}
    finally {setBusy(false);}
  }
  const visible = items.filter(item => filter === 'all' || (filter === 'draft' ? !item.published : item.published));

  return <div className="credential-manager">
    <div className="admin-toolbar"><div className="admin-filters" role="group" aria-label="Filter entries">{[['all', 'Everything'], ['public', 'Public'], ['draft', 'Drafts']].map(([value, label]) => <button key={value} onClick={() => setFilter(value)} aria-pressed={filter === value}>{label}</button>)}</div><button ref={newButton} className="button button-blue button-small" onClick={() => open(null)} disabled={busy}>＋ Add an entry</button></div>
    {notice && <p className="admin-notice" role="status">✓ {notice}</p>}
    {error && <div className="admin-error" role="alert"><p>{error}</p>{!formOpen && <button className="text-link" onClick={() => load()}>Reload shelf</button>}</div>}
    {formOpen && <section className="admin-editor" aria-labelledby="editor-title"><div className="admin-editor-heading"><div><span className="mono">{editing ? 'MAKE IT YOURS' : 'SOMETHING NEW'}</span><h2 id="editor-title">{editing ? 'Edit your entry.' : 'Add to the shelf.'}</h2></div><button className="text-link" onClick={close} disabled={busy}>Cancel ×</button></div>
      <form key={editing?.id ?? 'new'} onSubmit={save}>
        <div className="admin-form-grid"><label className="admin-field admin-span">Title <input ref={titleInput} name="title" defaultValue={editing?.title ?? ''} required maxLength={120} placeholder="e.g. Google Cloud fundamentals"/></label>
          <label className="admin-field">Entry type <select name="kind" value={kind} onChange={event => setKind(event.target.value)}><option value="certificate">Certificate</option><option value="skill">Skill / learning</option></select></label>
          <label className="admin-field">Issuer / learning source <input name="issuer" list="credential-issuers" defaultValue={editing?.issuer ?? 'Google'} required maxLength={80}/><datalist id="credential-issuers"><option value="Google"/><option value="Google Cloud"/><option value="Anthropic / Claude"/><option value="IBM"/><option value="Self-directed"/></datalist></label>
          <label className="admin-field">Month earned <input name="date" type="month" defaultValue={editing?.date ?? ''}/><small>Optional</small></label>
          <label className="admin-field">Credential / related link <input name="url" type="url" defaultValue={editing?.url ?? ''} maxLength={2000} placeholder="https://…"/><small>Use the issuer’s credential link if you have one.</small></label>
          <label className="admin-field admin-span">A short note <textarea name="description" defaultValue={editing?.description ?? ''} rows={3} maxLength={600} placeholder="What did you learn?"/><small>Optional · 600 characters max</small></label>
          <div className="admin-field admin-span"><label htmlFor="credential-file">Certificate file {kind === 'skill' && '(optional)'}</label><input id="credential-file" name="file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp"/><small>PDF, JPG, PNG, or WebP · up to 3 MB. {kind === 'certificate' ? 'Add a file or a credential link.' : 'No proof needed for a skill entry.'}</small>{editing?.file && <div className="admin-current-file"><a className="text-link" href={`/api/credentials/${editing.id}/file`} target="_blank" rel="noopener noreferrer">Open current file <Arrow diagonal/></a><label><input name="removeFile" type="checkbox"/> Remove current file</label></div>}</div>
        </div>
        <div className="admin-form-footer"><label className="admin-publish"><input name="published" type="checkbox" defaultChecked={editing?.published ?? false}/><span><strong>Show on my portfolio</strong><small>Leave unchecked to keep it as a private draft.</small></span></label><button className="button button-blue" disabled={busy} type="submit">{busy ? 'Saving…' : <>Save entry <Arrow diagonal/></>}</button></div>
      </form>
    </section>}
    <div className="admin-entry-list" aria-busy={loading}>
      {loading ? <p className="shelf-message" role="status">Opening your shelf…</p> : visible.length === 0 ? !formOpen && <div className="admin-empty"><span aria-hidden="true">＋</span><h2>{items.length ? 'Nothing in this view.' : 'Your next chapter starts here.'}</h2><p>{items.length ? 'Try another filter or add something new.' : 'Add a certificate or a skill from Google, Claude, IBM, or anywhere your curiosity takes you.'}</p></div> : visible.map(entry => <article className="admin-entry" key={entry.id}><div className="admin-entry-mark" aria-hidden="true">{entry.issuer.slice(0, 1)}.</div><div className="admin-entry-copy"><div className="credential-meta mono"><span>{entry.issuer} / {entry.kind}</span><span className={entry.published ? 'entry-public' : 'entry-draft'}>{entry.published ? 'PUBLIC' : 'DRAFT'}</span></div><h2>{entry.title}</h2>{entry.date && <p className="mono">{entry.date}</p>}{entry.description && <p>{entry.description}</p>}</div><div className="admin-entry-actions"><button onClick={() => open(entry)} disabled={busy}>Edit <Arrow diagonal/></button><button className="admin-delete" onClick={() => remove(entry)} disabled={busy} aria-label={`Remove ${entry.title}`}>Remove</button></div></article>)}
    </div>
  </div>;
}
