import 'server-only';
import {cache} from 'react';
import {randomUUID} from 'node:crypto';
import {get, put, del, BlobPreconditionFailedError} from '@vercel/blob';
import {unstable_cache, revalidatePath, revalidateTag} from 'next/cache';
import sharp from 'sharp';
import {CredentialError, detectUpload, MAX_UPLOAD_BYTES} from './credentials-core';
import {defaultProfileFields, publicProfile, type ProfileFields} from './profile-core';
import {storageConfigured} from './credentials-store';

const INDEX = 'portfolio/profile/index.json';
const TAG = 'portfolio-public-profile';
type Picture = {id: string; pathname: string};
type ProfileDocument = {version: 1; fields: ProfileFields; picture: Picture | null; revision: string};

async function readProfile(): Promise<{document: ProfileDocument; etag?: string}> {
  if (!storageConfigured()) throw new CredentialError('Profile storage is not connected yet.', 503);
  const result = await get(INDEX, {access: 'private', useCache: false});
  if (!result) return {document: {version: 1, fields: defaultProfileFields(), picture: null, revision: ''}};
  if (result.statusCode !== 200) throw new Error('Unexpected profile response');
  const document: ProfileDocument = await new Response(result.stream).json();
  if (document.version !== 1 || !document.fields || typeof document.revision !== 'string') throw new Error('Invalid profile record');
  return {document, etag: result.blob.etag};
}
function imageSource(picture: Picture | null) {return picture ? `/api/profile/image/${picture.id}` : '/profile.webp';}
export async function getProfileEditor() {
  const {document} = await readProfile();
  return {fields: document.fields, imageSrc: imageSource(document.picture), revision: document.revision};
}
const cachedProfile = unstable_cache(async () => {
  if (!storageConfigured()) return publicProfile();
  const {document} = await readProfile();
  return publicProfile(document.fields, imageSource(document.picture));
}, ['portfolio-public-profile-v1'], {tags: [TAG], revalidate: 300});
export const getPublicProfile = cache(async () => {
  try {return await cachedProfile();}
  catch {return publicProfile();}
});

async function uploadPicture(file: File): Promise<Picture> {
  if (file.size > MAX_UPLOAD_BYTES) throw new CredentialError('Choose a profile picture smaller than 3 MB.');
  const bytes = Buffer.from(await file.arrayBuffer());
  if (detectUpload(bytes) !== 'image') throw new CredentialError('Choose a JPG, PNG, or WebP profile picture.');
  let image: Buffer;
  try {image = await sharp(bytes, {limitInputPixels: 25_000_000, animated: false}).rotate().resize(640, 640, {fit: 'cover', position: 'centre'}).webp({quality: 90}).toBuffer();}
  catch {throw new CredentialError('That image could not be read. Try another JPG, PNG, or WebP.');}
  const id = randomUUID();
  const result = await put(`portfolio/profile/pictures/${id}.webp`, image, {access: 'private', addRandomSuffix: false, contentType: 'image/webp'});
  return {id, pathname: result.pathname};
}

export async function saveProfile(fields: ProfileFields, revision: string, file: File | null, resetPicture: boolean) {
  const before = await readProfile();
  if (revision !== before.document.revision) throw new CredentialError('Your profile changed in another tab. Reload before saving.', 409);
  const uploaded = file?.size ? await uploadPicture(file) : null;
  const picture = uploaded ?? (resetPicture ? null : before.document.picture);
  const document: ProfileDocument = {version: 1, fields, picture, revision: randomUUID()};
  try {
    await put(INDEX, JSON.stringify(document), {access: 'private', addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60,
      ...(before.etag ? {ifMatch: before.etag} : {allowOverwrite: false})});
  } catch (error) {
    // Resolve initial-create races and uncertain network responses before cleanup.
    const latest = await readProfile().catch(() => null);
    if (latest?.document.revision !== document.revision) {
      const conflict = error instanceof BlobPreconditionFailedError || (latest && latest.document.revision !== revision);
      if (conflict && uploaded) await del(uploaded.pathname).catch(() => {});
      if (conflict) throw new CredentialError('Your profile changed in another tab. Reload before saving.', 409);
      throw error;
    }
  }
  if (before.document.picture && before.document.picture.pathname !== picture?.pathname) await del(before.document.picture.pathname).catch(() => {});
  revalidateTag(TAG, {expire: 0});
  revalidateTag('github-projects', {expire: 0});
  revalidatePath('/', 'layout');
  revalidatePath('/api/projects');
  revalidatePath('/opengraph-image');
  return {fields, imageSrc: imageSource(picture), revision: document.revision};
}

export async function readProfilePicture(id: string) {
  const {document} = await readProfile();
  if (document.picture?.id !== id) return null;
  return get(document.picture.pathname, {access: 'private'});
}
