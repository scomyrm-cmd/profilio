# Bouya — Islam Nor Bouya’s portfolio

A personal portfolio built with Next.js App Router, TypeScript and Tailwind CSS 4. Use the arrow buttons or swipe to bring a different photograph to the front of the collage. The accent colour changes with the photo. The header pause button and reduced-motion preference disable drift and pointer parallax.

## Photography

The site serves local WebP copies of these photographs under the [Unsplash License](https://unsplash.com/license).

- [Skateboarding by Haewon Oh](https://unsplash.com/photos/qJ1kUxwcNO4)
- [Marrakesh medina by Zoltan Fekeshazy](https://unsplash.com/photos/EP0riOCqb_M)
- [Vinyl record by Angelica Teran](https://unsplash.com/photos/KYkdqJCWPkc)
- [Code by Shahadat Rahman](https://unsplash.com/photos/BfrQnKBulYQ)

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

## Owner studio: skills and certificates

Open `https://bouya.xyz/blablablabliblibliblublublu` to sign in with GitHub. Access is restricted to the immutable GitHub ID `350811452` (the verified owner of this repository, `scomyrm-cmd`). Other accounts are rejected at the OAuth callback and every management endpoint. Public visitors never see the owner menu. After signing in, a small owner menu appears on the portfolio.

The studio supports certificates and skill/learning entries from Google, Google Cloud, Anthropic/Claude, IBM, or any custom source. Add a title, issuer, optional earned month, short description, HTTPS credential link, and PDF/JPG/PNG/WebP attachment (up to 3 MB). Certificates require a file or credential link; skills can stand alone. New entries start as private drafts. Check **Show on my portfolio** to publish to the Learning section. Edit, unpublish, or remove entries in the studio. Nothing is automatically described as issuer-verified.

Uploads and the metadata index live in the connected **private** Vercel Blob store `bouya-certificates`. Files and drafts are not committed to GitHub or stored in browser storage. Published file downloads go through an authorization-aware route; draft files require an owner session. Metadata is read from origin for current publish decisions, with ETag conditional writes and revision checks to avoid overwriting another tab’s edits. Images are validated, re-encoded as WebP, and stripped of metadata. PDFs are served as downloads with `nosniff` and a sandbox CSP. All writes verify the owner session and configured request origin. Auth.js manages GitHub OAuth state, PKCE, CSRF protection, and encrypted HttpOnly session cookies (eight-hour lifetime, Secure on HTTPS). No repository or write permissions are requested and GitHub access tokens are never exposed to browser code.

### Public profile settings

The **Profile settings** tab lets the owner edit name, nickname, age, country, school, role, introduction, biography, interests, series, and social accounts. The same settings are available directly at `https://bouya.xyz/blablablabliblibliblublublu?view=profile`. Updates persist in a separate private Blob metadata record with revision and ETag checks; they require the existing GitHub owner session and same-origin write checks. Public display settings never change the immutable owner login allowlist.

Upload a JPG, PNG, or WebP profile picture up to 3 MB, preview it, and save. Images are validated from their bytes, decoded with a pixel limit, stripped of metadata, and normalized to a 640px square WebP. The public image route serves only the current picture by an opaque version ID. **Use original picture** restores the supplied original. The hero, About section, footer, social links, page metadata, and social sharing image all read the saved public profile. Cache tags and affected pages are invalidated after a successful save, without requiring a redeployment. A new image URL avoids stale optimized thumbnails.

The biography editor contains the paragraphs below the generated introduction. Name, age, school, role, and country in that introduction update automatically from their fields. Public GitHub username edits update the repository source; a missing account’s projects are never replaced with another account’s fallback snapshot. Spotify edits change profile metadata links only; they do not add audio embeds or fetch protected music.

### One-time GitHub connection

1. Register an OAuth app at https://github.com/settings/applications/new . Name: **Bouya Owner Studio**. Homepage: `https://bouya.xyz`. Authorization callback: `https://bouya.xyz/api/auth/callback/github`.
2. Generate the app’s client secret. In the **bouya-portfolio** Vercel project’s Production environment variables, privately save `AUTH_GITHUB_ID` (Client ID) and `AUTH_GITHUB_SECRET` (Client secret). Do not put secrets in chat or GitHub.
3. `AUTH_SECRET`, `AUTH_URL=https://bouya.xyz`, and `BLOB_READ_WRITE_TOKEN` are already provisioned on the production project. Redeploy after adding the GitHub values, then visit `/blablablabliblibliblublublu` and continue with the `scomyrm-cmd` GitHub account.

When a client secret is already saved in a sensitive Vercel variable with another name, set `AUTH_GITHUB_SECRET_ENV` to that variable’s name. The server reads that protected value directly; it does not copy it into GitHub or browser code. `AUTH_GITHUB_SECRET`, when set, takes precedence over this optional alias.

Missing OAuth configuration leaves sign-in disabled and all management endpoints protected. This is independent of the portfolio’s playful welcome puzzle. The studio is excluded from indexing; obscuring a URL is never used as authentication.

For local development, use a separate OAuth app with callback `http://localhost:3000/api/auth/callback/github`, set `AUTH_URL=http://localhost:3000`, a random `AUTH_SECRET`, the app credentials, and a private development Blob store in `.env.local`.

The credential browser tests use Auth.js-signed **test-only** sessions and an in-process Blob emulator, with no production auth bypass or live data changes. Run them against a local production build with `CERTIFICATE_E2E=1`, test OAuth variables, `AUTH_URL=http://127.0.0.1:3000`, `AUTH_TRUST_HOST=true`, `BLOB_READ_WRITE_TOKEN=vercel_blob_rw_teststore_test`, and `NODE_OPTIONS=--import=./tests/fixtures/blob-emulator.mjs`. Use a disposable random test `AUTH_SECRET`. The emulator activates only with both the explicit test flag and exact dummy Blob token. Regular browser tests skip these isolated cases.

References: https://authjs.dev/guides/configuring-github and https://vercel.com/docs/vercel-blob/private-storage .

## Public GitHub projects

The server fetches **all public repositories** owned by `scomyrm-cmd`, follows pagination, excludes private repositories even if an optional server-side `GITHUB_TOKEN` is configured, and caches successful requests for one hour. Tokens never go to the browser. The repository index has search, language filtering, updated/name sorting, load more, fork/archive labels, and honest empty/error states. Invalid demo URLs are excluded. Descriptions come directly from GitHub; empty descriptions are omitted.

Selected project summaries are editorial text grounded in the linked public README or this repository. Project covers combine photographs with custom typography. The Anwal project identifies itself as an independent demonstration in its README; this portfolio makes no claim of official school authorization.

If GitHub is unavailable, a dated public metadata snapshot is shown with a retry action. `data/projects-snapshot.json` contains only public metadata verified on 24 December 2026. Update it when needed. `/api/projects` exposes sanitized public metadata only.

## Spotify

The supplied Spotify profile is linked directly. A public profile URL does **not** grant access to private listening statistics. No track rankings are invented and no Spotify audio is downloaded or embedded. The supplied playlist, “Taking What’s Not Yours,” links directly to Spotify.

The optional server-only metadata integration supports the real account’s top five tracks from the past four weeks. Configure `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, and a `SPOTIFY_REFRESH_TOKEN` authorized for `user-top-read`. It verifies the token belongs to the exact supplied profile before requesting statistics. Track titles and artists link out to Spotify. Missing credentials, mismatched accounts, expired authorization, and API failures fall back to the profile card without exposing secrets or fabricated tracks. Consult Spotify’s current developer access-tier requirements when creating an app.

## Playful entry screen

Every full visit shows a centered popup over a dimmed, blurred view of the portfolio, with one of twelve randomly chosen welcome challenges: the fake robot checkbox, cursed maths, the “islam is the goat” phrase with hints, a missing semicolon, developer fuel, emotional buttons, a confidence slider, browser tabs, a suspicious door, a skateboard trick, a stuck progress bar, or a random-button survey. The previous challenge is remembered in session storage to avoid immediate repeats; passing is never saved.

All choice and slider answers show a joke, and the phrase challenge has progressive hints. Accepted answers display an animated green checkmark and “you’re tuff not a robot,” followed by the challenge’s joke, then automatically open the portfolio after 1.6 seconds. A wrong phrase stays on the challenge with hints. The visible **I’m a robot** button always offers an immediate shortcut and works with the keyboard. Escape and backdrop clicks do not dismiss an unanswered challenge. Native dialog focus containment prevents interaction with the page underneath, and a normal `method="dialog"` form keeps the robot shortcut usable without JavaScript. Browsing the portfolio’s anchor links does not trigger the gate again; a new full visit does. Entry interactions do not start the music.

This is a welcome joke, not authentication or a real CAPTCHA service. Answers stay in the browser and do not affect server permissions. Edit the questions and replies in `lib/entry-challenges.ts`.

## Uploaded background music

The user supplied `C418 - Aria Math (Only The Good Part) (Slowed).mp3` for this website. Its exact original bytes are served from `public/audio/aria-math-slowed.mp3`; no other audio is fetched or reconstructed. The track is approximately 3:15 long. SHA-256: `b909b351376434c811e5c6c1223d7432771b344e7c9dd76941da041f3bec5e8b`.

A single player lives in the root layout and continues while visitors browse the page. It starts silent, does not autoplay, and uses `preload="none"` to avoid downloading the audio before a visitor presses play. Initial volume is 18%; volume preferences are stored locally, but playback never restarts automatically after a reload. Play and pause are in the fixed header. Mute appears during playback. The music section also supports seeking and volume, has a native audio fallback without JavaScript, and handles blocked or failed playback. Only the supplied MP3 repeats. Playlist tracks are opened in Spotify.

## Movies and series

The series list is provided by Islam: Dexter, You, House, Better Call Saul, Breaking Bad. The 2026 films are editorial movie-night picks, not invented personal ratings or watch history. Selection verified against these year-end lists:

- https://editorial.rottentomatoes.com/guide/best-new-movies/
- https://www.gamesradar.com/entertainment/movies/the-25-best-movies-of-2026/

Each film links to its review page. All cover art is original abstract CSS artwork; no film footage, soundtracks, stills, or official posters are bundled.

## Accessibility and performance

Semantic landmarks, skip link, visible focus, keyboard navigation, accessible mobile menu, copy confirmation with a manual fallback, and `prefers-reduced-motion`. The header can pause animations. Content remains visible when JavaScript/animation enhancement is unavailable. Responsive layouts support 320px phones through large desktops. Fonts are bundled locally. The profile image uses Next.js image optimization. Metadata, original social preview, robots, sitemap, and security headers are included.

## Deployment

Vercel project: `bouya-portfolio`, Next.js, Node.js 24, `npm ci`, `npm run build`. Custom domain: `bouya.xyz`.

API references:
- https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user
- https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api
- https://developer.spotify.com/documentation/web-api/reference/get-users-top-artists-and-tracks

## Bouya Bay

Use **Play** in the site header or visit `/play`. The game runs entirely in the browser. Three.js loads only on the game route. The car, map, signs, scenery and sound effects are built in code. The portfolio card uses a screenshot from the game.

- Drive with WASD or arrows. Hold Shift with the throttle to boost, and Space while steering to drift. On a touch screen use the pedal controls.
- Stop and press E to leave or enter your Coast GT. B toggles the board, Space jumps, Shift runs or pushes faster, and J starts a skate jam. Use Shift + Space for a kickflip, or steer and press Space for a pop shove-it. Approach a rail lengthwise for a grind.
- M opens the map, G the garage, R recovers the car or restarts the active trial, and Escape pauses. The map pin gives a bearing and straight-line distance.
- C changes camera height, V switches between 3D and overhead driving when WebGL 2 is available, N cycles lighting and H sounds the horn.
- Finds, car tuning, paint, sound and lighting preferences, stunt records and best times stay in local storage under `bouya-bay:v1`. The position and active race reset on a new visit.
- Layout and physics are shared between the two views. Run `npm test` to verify driving, reachability and all four time trials. The browser suite covers keyboard, touch, persistence and the no-WebGL fallback.
