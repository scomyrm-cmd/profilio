// The immutable GitHub account ID is verified against the repository owner.
// Usernames and client-supplied session updates never grant access.
export const OWNER_GITHUB_ID = '350811452';
export const OWNER_GITHUB_LOGIN = 'scomyrm-cmd';
export const OWNER_STUDIO_PATH = '/blablablabliblibliblublublu';

export function isOwnerId(id: unknown): boolean {
  return String(id ?? '') === OWNER_GITHUB_ID;
}

export function maySignIn(provider: unknown, profile: {id?: unknown} | undefined): boolean {
  return provider === 'github' && isOwnerId(profile?.id);
}
