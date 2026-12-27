export type CredentialFile = {pathname: string; type: 'application/pdf' | 'image/webp'; size: number};
export type Credential = {
  id: string; kind: 'certificate' | 'skill'; title: string; issuer: string;
  date: string; description: string; url: string; published: boolean;
  file: CredentialFile | null; createdAt: string; updatedAt: string;
};
export type PublicCredential = Omit<Credential, 'file' | 'published' | 'createdAt' | 'updatedAt'> & {hasFile: boolean; fileType: string | null};
export type CredentialInput = Pick<Credential, 'kind' | 'title' | 'issuer' | 'date' | 'description' | 'url' | 'published'>;
export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
export const MAX_REQUEST_BYTES = MAX_UPLOAD_BYTES + 64 * 1024;

export class CredentialError extends Error {
  constructor(message: string, public status = 400) {super(message);}
}
export function validId(id: string) {return /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id);}

export function parseCredential(data: FormData): CredentialInput {
  function field(key: string, max: number, required = false) {
    const raw = data.get(key);
    if (raw !== null && typeof raw !== 'string') throw new CredentialError(`Invalid ${key}.`);
    const value = (raw ?? '').trim();
    if ((required && !value) || value.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) throw new CredentialError(`Check the ${key} field.`);
    return value;
  }
  const kind = field('kind', 20);
  if (kind !== 'certificate' && kind !== 'skill') throw new CredentialError('Choose certificate or skill.');
  const title = field('title', 120, true);
  const issuer = field('issuer', 80, true);
  const date = field('date', 7);
  if (date && !/^\d{4}-(0[1-9]|1[0-2])$/.test(date)) throw new CredentialError('Choose a valid month and year.');
  const description = field('description', 600);
  const url = field('url', 2000);
  if (url) {
    let parsed: URL;
    try {parsed = new URL(url);} catch {throw new CredentialError('Enter a complete HTTPS credential link.');}
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new CredentialError('Credential links must use HTTPS.');
  }
  const published = data.get('published');
  if (published !== 'true' && published !== 'false') throw new CredentialError('Choose draft or public.');
  return {kind, title, issuer, date, description, url, published: published === 'true'};
}

export function toPublicCredential(item: Credential): PublicCredential {
  return {id: item.id, kind: item.kind, title: item.title, issuer: item.issuer, date: item.date,
    description: item.description, url: item.url, hasFile: Boolean(item.file), fileType: item.file?.type ?? null};
}

export function detectUpload(bytes: Uint8Array): 'pdf' | 'image' | null {
  const b = Buffer.from(bytes);
  if (b.subarray(0, 5).toString() === '%PDF-') return 'pdf';
  if (b.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ||
      (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) ||
      (b.subarray(0,4).toString() === 'RIFF' && b.subarray(8,12).toString() === 'WEBP')) return 'image';
  return null;
}
