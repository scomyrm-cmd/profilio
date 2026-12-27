import 'server-only';
import {randomUUID} from 'node:crypto';
import {get, put, del, BlobPreconditionFailedError} from '@vercel/blob';
import sharp from 'sharp';
import {CredentialError, detectUpload, MAX_UPLOAD_BYTES, type Credential, type CredentialFile, type CredentialInput} from './credentials-core';

const INDEX = 'portfolio/credentials/index.json';
type Index = {version: 1; items: Credential[]};
export function storageConfigured() {return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);}

async function readIndex(): Promise<{data: Index; etag?: string}> {
  if (!storageConfigured()) throw new CredentialError('Certificate storage is not connected yet.', 503);
  // Always use origin reads for mutable metadata, including publish/unpublish decisions.
  const result = await get(INDEX, {access: 'private', useCache: false});
  if (!result) return {data: {version: 1, items: []}};
  if (result.statusCode !== 200) throw new Error('Unexpected index response');
  const data: Index = await new Response(result.stream).json();
  if (data.version !== 1 || !Array.isArray(data.items)) throw new Error('Invalid certificate index');
  return {data, etag: result.blob.etag};
}
export async function listCredentials() {return (await readIndex()).data.items.sort((a,b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));}

async function mutate(change: (items: Credential[]) => Credential[]) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const current = await readIndex();
    const items = change(current.data.items);
    try {
      await put(INDEX, JSON.stringify({version: 1, items}), {access: 'private', addRandomSuffix: false,
        contentType: 'application/json', cacheControlMaxAge: 60,
        ...(current.etag ? {ifMatch: current.etag} : {allowOverwrite: false})});
      return;
    } catch (error) {
      if (attempt < 3 && (error instanceof BlobPreconditionFailedError || !current.etag)) continue;
      throw error;
    }
  }
}

export async function uploadCredentialFile(file: File): Promise<CredentialFile> {
  if (file.size > MAX_UPLOAD_BYTES) throw new CredentialError('Choose a file smaller than 3 MB.');
  const bytes = Buffer.from(await file.arrayBuffer());
  const format = detectUpload(bytes);
  if (!format) throw new CredentialError('Upload a PDF, JPG, PNG, or WebP file.');
  let output = bytes;
  if (format === 'image') {
    try {output = await sharp(bytes, {limitInputPixels: 25_000_000, animated: false}).rotate().resize({width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true}).webp({quality: 88}).toBuffer();}
    catch {throw new CredentialError('That image could not be read. Try another JPG, PNG, or WebP.');}
  }
  const type = format === 'pdf' ? 'application/pdf' : 'image/webp';
  const result = await put(`portfolio/credentials/files/${randomUUID()}.${format === 'pdf' ? 'pdf' : 'webp'}`, output,
    {access: 'private', addRandomSuffix: false, contentType: type});
  return {pathname: result.pathname, type, size: output.length};
}

export async function saveCredential(input: CredentialInput, file: File | null, existing?: {id: string; revision: string; removeFile: boolean}) {
  const before = existing ? (await listCredentials()).find(item => item.id === existing.id) : undefined;
  if (existing && !before) throw new CredentialError('That entry was already removed.', 404);
  if (existing && before?.updatedAt !== existing.revision) throw new CredentialError('This entry changed in another tab. Reload before editing.', 409);
  let uploaded: CredentialFile | null = null;
  const previousFile = before?.file ?? null;
  try {
    if (file?.size) uploaded = await uploadCredentialFile(file);
    const nextFile = uploaded ?? (existing?.removeFile ? null : previousFile);
    if (input.kind === 'certificate' && !input.url && !nextFile) throw new CredentialError('Add a credential link or certificate file.');
    const now = new Date().toISOString();
    const entry: Credential = {...input, id: before?.id ?? randomUUID(), file: nextFile, createdAt: before?.createdAt ?? now, updatedAt: now};
    await mutate(items => {
      if (existing) {
        const latest = items.find(item => item.id === existing.id);
        if (!latest) throw new CredentialError('That entry was already removed.', 404);
        if (latest.updatedAt !== existing.revision) throw new CredentialError('This entry changed in another tab. Reload before editing.', 409);
        return items.map(item => item.id === entry.id ? entry : item);
      }
      if (items.length >= 200) throw new CredentialError('The shelf is full (200 entries). Remove an old entry first.');
      return [...items, entry];
    });
    // Metadata now points at the new file. A failed cleanup cannot undo a saved entry.
    if (previousFile && previousFile.pathname !== nextFile?.pathname) await del(previousFile.pathname).catch(() => {});
    return entry;
  } catch (error) {
    if (uploaded) await del(uploaded.pathname).catch(() => {});
    throw error;
  }
}

export async function removeCredential(id: string, revision: string) {
  let oldFile: CredentialFile | null = null;
  await mutate(items => {
    const entry = items.find(item => item.id === id);
    if (!entry) throw new CredentialError('That entry was already removed.', 404);
    if (entry.updatedAt !== revision) throw new CredentialError('This entry changed in another tab. Reload first.', 409);
    oldFile = entry.file;
    return items.filter(item => item.id !== id);
  });
  if (oldFile) await del((oldFile as CredentialFile).pathname).catch(() => {});
}

export async function readCredentialFile(file: CredentialFile) {return get(file.pathname, {access: 'private'});}
