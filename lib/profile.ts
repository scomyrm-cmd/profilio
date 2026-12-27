export const profile = {
  name: 'Islam Nor Bouya',
  age: 15,
  country: 'Morocco',
  school: 'Collège Anwal, Khénifra',
  nickname: 'SCOMY',
  role: 'student',
  introduction: 'exploring programming, cybersecurity, and whatever sparks my curiosity.',
  bio: 'I enjoy programming because it lets me turn an idea into something real.\n\nI’m also interested in cybersecurity and understanding how things work beneath the surface. Outside of coding, I like skating, getting lost in a good film, exploring new interests, and figuring out who I want to become.\n\nThis website is a collection of what I’m building and learning along the way.',
  githubUsername: 'scomyrm-cmd',
  github: 'https://github.com/scomyrm-cmd',
  instagram: 'https://www.instagram.com/offline.kny/',
  instagramUsername: '@offline.kny',
  discord: '7dka_a',
  spotify: 'https://open.spotify.com/user/31s5tti52qgk36e632snjyizywvm',
  spotifyUserId: '31s5tti52qgk36e632snjyizywvm',
  spotifyPlaylist: {
    title: "Taking What's Not Yours",
    url: 'https://open.spotify.com/playlist/5Jp9Xlp7XCltLxKQYliyfP',
  },
  site: 'https://bouya.xyz',
  interests: ['Programming', 'Cybersecurity', 'Skating', 'Exploring', 'Movies & films'],
  shows: ['Dexter', 'You', 'House', 'Better Call Saul', 'Breaking Bad'],
};

// The existing MP3 supplied by Islam, used without changing its audio.
export const backgroundMusic = {
  src: '/audio/aria-math-slowed.mp3',
  title: 'Aria Math',
  artist: 'C418',
  version: 'Slowed excerpt',
  defaultVolume: 0.18,
  durationSeconds: 195.082449,
} as const;

// Editorial names and summaries are based on these public repositories.
// A feature is displayed only when its repository is present in the public API.
export const featuredProjects = [
  {name: 'ts-lwk-good', title: 'Anwal Digital', kind: 'School website / Campus OS',
    summary: 'A public school website and editorial platform for Collège Anwal, Khénifra, built around the Campus OS workspace.',
    cover: 'campus', source: 'https://github.com/scomyrm-cmd/ts-lwk-good/blob/main/README.md'},
  {name: 'profilio', title: 'This little corner.', kind: 'Personal website',
    summary: 'My own space on the web. Projects, interests, and a few things that make me, me.',
    cover: 'portfolio', source: 'https://github.com/scomyrm-cmd/profilio'},
] as const;

// The repository still advertises this URL, but it returned 404 on verification.
// Remove the override if its owner restores the deployment.
export const unavailableDemos = new Set(['full-shit']);

// 2026 editorial picks, not a claim that Islam has watched or rated them.
// Verified against the year-end Rotten Tomatoes / GamesRadar lists on 2026-12-24.
export const films = [
  {title: 'Project Hail Mary', year: '2026', genre: 'Science fiction', theme: 'space',
    url: 'https://www.rottentomatoes.com/m/project_hail_mary'},
  {title: 'Hoppers', year: '2026', genre: 'Animation / adventure', theme: 'nature',
    url: 'https://www.rottentomatoes.com/m/hoppers'},
  {title: 'Toy Story 5', year: '2026', genre: 'Animation / adventure', theme: 'play',
    url: 'https://www.rottentomatoes.com/m/toy_story_5'},
] as const;
