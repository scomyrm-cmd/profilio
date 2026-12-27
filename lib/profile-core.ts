import {profile as defaults} from './profile';
import {CredentialError} from './credentials-core';

export type ProfileFields = Pick<typeof defaults, 'name' | 'age' | 'country' | 'school' | 'nickname' | 'role' | 'introduction' | 'bio' | 'githubUsername' | 'instagramUsername' | 'discord' | 'spotify' | 'interests' | 'shows'>;
export type ProfileEditorState = {fields: ProfileFields; imageSrc: string; revision: string};
export function defaultProfileFields(): ProfileFields {
  const {name, age, country, school, nickname, role, introduction, bio, githubUsername, discord, spotify} = defaults;
  return {name, age, country, school, nickname, role, introduction, bio, githubUsername, discord, spotify,
    instagramUsername: defaults.instagramUsername.replace(/^@/, ''), interests: [...defaults.interests], shows: [...defaults.shows]};
}

export function parseProfile(data: FormData): ProfileFields {
  function field(key: string, max: number, required = false, multiline = false) {
    const raw = data.get(key);
    if (typeof raw !== 'string') throw new CredentialError(`Check the ${key} field.`);
    const value = raw.trim();
    if ((required && !value) || value.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value) || (!multiline && /[\r\n\t]/.test(value))) throw new CredentialError(`Check the ${key} field.`);
    return value;
  }
  const ageText = field('age', 3, true);
  const age = Number(ageText);
  if (!/^\d+$/.test(ageText) || !Number.isInteger(age) || age < 1 || age > 120) throw new CredentialError('Enter a whole-number age between 1 and 120.');
  const githubUsername = field('githubUsername', 39, true);
  if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(githubUsername)) throw new CredentialError('Enter a valid GitHub username.');
  const instagramUsername = field('instagramUsername', 31).replace(/^@/, '');
  if (instagramUsername && !/^[a-z\d._]{1,30}$/i.test(instagramUsername)) throw new CredentialError('Enter an Instagram username, without a link.');
  let spotify = field('spotify', 200);
  if (spotify) {
    let url: URL;
    try {url = new URL(spotify);} catch {throw new CredentialError('Enter your complete Spotify profile link.');}
    if (url.protocol !== 'https:' || url.hostname !== 'open.spotify.com' || url.port || url.username || url.password || !/^\/user\/[a-z\d._-]{1,80}\/?$/i.test(url.pathname)) throw new CredentialError('Use a Spotify profile link starting with https://open.spotify.com/user/.');
    spotify = `https://open.spotify.com${url.pathname.replace(/\/$/, '')}`;
  }
  function labels(key: string, maxLength: number) {
    const values = [...new Set(field(key, 1200, false, true).split(/[,\n]/).map(value => value.trim()).filter(Boolean))];
    if (values.length > 12 || values.some(value => value.length > maxLength)) throw new CredentialError(`Use up to 12 short ${key} labels.`);
    return values;
  }
  return {name: field('name', 60, true), age, country: field('country', 60, true), school: field('school', 120),
    nickname: field('nickname', 40), role: field('role', 60, true), introduction: field('introduction', 300),
    bio: field('bio', 3000, false, true), githubUsername, instagramUsername, discord: field('discord', 64), spotify,
    interests: labels('interests', 40), shows: labels('shows', 80)};
}

export function publicProfile(fields = defaultProfileFields(), imageSrc = '/profile.webp') {
  return {...defaults, ...fields, imageSrc,
    github: `https://github.com/${fields.githubUsername}`,
    instagramUsername: fields.instagramUsername ? `@${fields.instagramUsername.replace(/^@/, '')}` : '',
    instagram: fields.instagramUsername ? `https://www.instagram.com/${fields.instagramUsername.replace(/^@/, '')}/` : '',
    spotifyUserId: fields.spotify ? fields.spotify.split('/user/')[1]?.replace(/\/$/, '') ?? '' : '',
  };
}
export type PublicProfile = ReturnType<typeof publicProfile>;
export function profileDescription(value: ProfileFields) {return `${value.age}-year-old ${value.role} in ${value.country}${value.introduction ? ` ${value.introduction}` : '.'}`;}
export function displayNameParts(name: string) {
  const words = name.trim().split(/\s+/);
  return words.length > 1 ? {first: words.slice(0, -1).join(' '), last: words.at(-1)!} : {first: name, last: ''};
}
