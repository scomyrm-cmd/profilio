import 'server-only';
import {auth} from '@/auth';
import {isOwnerId} from './owner';
import {CredentialError, MAX_REQUEST_BYTES} from './credentials-core';
import {revalidatePath} from 'next/cache';
import {profile} from './profile';

export const privateHeaders = {'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow'};
export async function requireOwner(request?: Request) {
  const session = await auth();
  if (!isOwnerId(session?.user?.id)) throw new CredentialError('Sign in with your owner GitHub account first.', 401);
  if (request) {
    const origin = request.headers.get('origin');
    // Next's internal request URL may use the server hostname behind a proxy.
    // Compare with the configured public origin, never an untrusted Host header.
    const expectedOrigin = new URL(process.env.AUTH_URL || profile.site).origin;
    if (origin !== expectedOrigin || request.headers.get('sec-fetch-site') === 'cross-site') throw new CredentialError('Reload this page before saving.', 403);
  }
}
export async function readUploadForm(request: Request) {
  const length = Number(request.headers.get('content-length') ?? 0);
  if (length > MAX_REQUEST_BYTES) throw new CredentialError('Choose a file smaller than 3 MB.', 413);
  const reader = request.body?.getReader();
  if (!reader) throw new CredentialError('The form is empty.');
  const chunks: Uint8Array[] = []; let size = 0;
  while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_REQUEST_BYTES) {await reader.cancel(); throw new CredentialError('Choose a file smaller than 3 MB.', 413);}
    chunks.push(value);
  }
  try {return await new Response(Buffer.concat(chunks), {headers: {'Content-Type': request.headers.get('content-type') ?? ''}}).formData();}
  catch {throw new CredentialError('The upload was interrupted. Try again.');}
}
export function uploadedFile(data: FormData) {
  const value = data.get('file');
  if (value === null || (typeof value !== 'string' && !value.size)) return null;
  if (typeof value === 'string') throw new CredentialError('Choose a certificate file.');
  return value;
}
export function refreshCredentials() {revalidatePath('/');}
export function requestError(error: unknown) {
  const expected = error instanceof CredentialError;
  if (!expected) console.error('Credential operation failed', error instanceof Error ? error.name : 'UnknownError');
  return Response.json({error: expected ? error.message : 'Your changes could not be saved. Please try again.'}, {status: expected ? error.status : 503, headers: privateHeaders});
}
