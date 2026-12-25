# Bouya — Islam Nor Bouya’s portfolio

A complete personal portfolio built with Next.js App Router, TypeScript, Tailwind CSS 4, and custom CSS/SVG artwork. Near-black surfaces, dim blue, violet, teal and rose accents, editorial typography, and a few skate-inspired details.

## Run

Node.js 24 and npm:

```sh
npm ci
npm run dev
```

```sh
npm run typecheck
npm test
npm run build
npm start
npx playwright test
```

Browser tests expect a running production server at `http://127.0.0.1:3000`. Set `TEST_URL` to change it. Install Chromium with `npx playwright install chromium` if needed.

## Edit the content

- `lib/profile.ts`: personal details, social links, interests, shows, film picks, and verified featured-project choices.
- `public/profile.webp`: the original user-supplied profile picture, used unchanged.
- `app/globals.css`: colors, responsive layouts, and animations.
- `components/`: reusable navigation, copy control, artwork, project explorer, and icons.

## GitHub

The server fetches **all public repositories** owned by `scomyrm-cmd`, follows pagination, excludes private repositories even if an optional server-side `GITHUB_TOKEN` is configured, and caches successful requests for one hour. Tokens never go to the browser. The repository index has search, language filtering, updated/name sorting, load more, fork/archive labels, and honest empty/error states. Invalid demo URLs are excluded. Descriptions come directly from GitHub; missing descriptions stay explicitly missing.

Selected project summaries are editorial text grounded in the linked public README or this repository. Covers are original abstract/typographic artwork, not screenshots. The Anwal project identifies itself as an independent demonstration in its README; this portfolio makes no claim of official school authorization.

If GitHub is unavailable, a dated public metadata snapshot is shown with a retry action. `data/projects-snapshot.json` contains only public metadata verified on 24 December 2026. Update it when needed. `/api/projects` exposes sanitized public metadata only.

## Spotify

The supplied Spotify profile is linked directly. A public profile URL does **not** grant access to private listening statistics. No track rankings are invented and no Spotify audio is downloaded or embedded. The supplied playlist, “Taking What’s Not Yours,” links directly to Spotify.

The optional server-only metadata integration supports the real account’s top five tracks from the past four weeks. Configure `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, and a `SPOTIFY_REFRESH_TOKEN` authorized for `user-top-read`. It verifies the token belongs to the exact supplied profile before requesting statistics. Track titles and artists link out to Spotify. Missing credentials, mismatched accounts, expired authorization, and API failures fall back to the profile card without exposing secrets or fabricated tracks. Consult Spotify’s current developer access-tier requirements when creating an app.

## Playful entry screen

Every full visit shows a centered popup over a dimmed, blurred view of the portfolio, with one of twelve randomly chosen welcome challenges: the fake robot checkbox, cursed maths, the “islam is the goat” phrase with hints, a missing semicolon, developer fuel, emotional buttons, a confidence slider, browser tabs, a suspicious door, a skateboard trick, a stuck progress bar, or a random-button survey. The previous challenge is remembered in session storage to avoid immediate repeats; passing is never saved.

All choice and slider answers show a joke, and the phrase challenge has progressive hints. Accepted answers display an animated green checkmark and “you’re tuff not a robot,” followed by the challenge’s joke. Completing a challenge keeps the popup open. The visible **I’m a robot** button is the only in-page entry action, and works with the keyboard. Escape and backdrop clicks do not dismiss it. Native dialog focus containment prevents interaction with the page underneath, and a normal `method="dialog"` form keeps the robot shortcut usable without JavaScript. Browsing the portfolio’s anchor links does not trigger the gate again; a new full visit does. Entry interactions do not start the music.

This is a welcome joke, not authentication or a real CAPTCHA service. Answers stay in the browser and do not affect server permissions. Edit the questions and replies in `lib/entry-challenges.ts`.

## Uploaded background music

The user supplied `C418 - Aria Math (Only The Good Part) (Slowed).mp3` for this website. Its exact original bytes are served from `public/audio/aria-math-slowed.mp3`; no other audio is fetched or reconstructed. The track is approximately 3:15 long. SHA-256: `b909b351376434c811e5c6c1223d7432771b344e7c9dd76941da041f3bec5e8b`.

A single player lives in the root layout and continues while visitors browse the page. It starts silent, does not autoplay, and uses `preload="none"` to avoid downloading the audio before a visitor presses play. Initial volume is 18%; volume preferences are stored locally, but playback never restarts automatically after a reload. Play/pause and mute are available in a small fixed control bar. The music section also supports seeking and volume, has a native audio fallback without JavaScript, and handles blocked or failed playback. Only the supplied MP3 repeats. Playlist tracks are opened in Spotify.

## Movies and series

The series list is provided by Islam: Dexter, You, House, Better Call Saul, Breaking Bad. The 2026 films are editorial movie-night picks, not invented personal ratings or watch history. Selection verified against these year-end lists:

- https://editorial.rottentomatoes.com/guide/best-new-movies/
- https://www.gamesradar.com/entertainment/movies/the-25-best-movies-of-2026/

Each film links to its review page. All cover art is original abstract CSS artwork; no film footage, soundtracks, stills, or official posters are bundled.

## Accessibility and performance

Semantic landmarks, skip link, visible focus, keyboard navigation, accessible mobile menu, copy confirmation with a manual fallback, and `prefers-reduced-motion`. The header can pause animations. Content remains visible when JavaScript/animation enhancement is unavailable. Responsive layouts support 320px phones through large desktops. Fonts are bundled locally. The profile image uses Next.js image optimization. Metadata, original social preview, robots, sitemap, and security headers are included.

## Deployment

Vercel project: `bouya-portfolio`, Next.js, Node.js 24, `npm ci`, `npm run build`. Custom domain: `bouya.xyz`.

As of setup, the domain uses external registrar nameservers and its apex points to a parking IP. Add the Vercel-recommended apex A record at the authoritative DNS provider to finish custom-domain routing; verify the current recommendation in the project’s Domains settings before changing DNS. Keep unrelated mail/TXT records intact. Vercel owns the project configuration; the external registrar owns DNS.

API references:
- https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user
- https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api
- https://developer.spotify.com/documentation/web-api/reference/get-users-top-artists-and-tracks
