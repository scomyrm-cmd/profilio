import {test, expect, type Page} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function skipEntryGate(page: Page, nativeOnly = false) {
  const gate = page.getByTestId('entry-gate');
  await expect(gate).toBeVisible();
  if (!nativeOnly) await expect.poll(() => gate.evaluate(element => element.matches(':modal'))).toBe(true);
  await gate.getByRole('button', {name: "I'm a robot", exact: true}).click();
  await expect(gate).toBeHidden();
}
async function openPortfolio(page: Page) {
  await page.goto('/');
  await skipEntryGate(page);
}


test('the full portfolio and working project controls', async ({page}) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await openPortfolio(page);
  await expect(page.getByRole('heading', {level: 1})).toContainText('Islam Nor');
  for (const title of ['Dexter', 'You', 'House', 'Better Call Saul', 'Breaking Bad']) await expect(page.locator('.show-list')).toContainText(title);
  await expect(page.locator('.film-ticket')).toHaveCount(3);
  await expect(page.getByRole('link', {name: 'Find me on Spotify'})).toHaveAttribute('href', 'https://open.spotify.com/user/31s5tti52qgk36e632snjyizywvm');
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.getByTestId('background-audio')).toHaveAttribute('src', '/audio/aria-math-slowed.mp3');
  await expect(page.getByRole('link', {name: 'Open playlist in Spotify'})).toHaveAttribute('href', 'https://open.spotify.com/playlist/5Jp9Xlp7XCltLxKQYliyfP');
  const rows = page.locator('.repository-row');
  await expect(rows).toHaveCount(4);
  await page.getByRole('button', {name: 'A little more'}).click();
  await expect(rows).toHaveCount(5);
  await page.getByRole('searchbox', {name: 'Search projects'}).fill('campus');
  await expect(rows).toHaveCount(1);
  await page.getByRole('searchbox', {name: 'Search projects'}).fill('nothing-matches-this');
  await expect(page.getByText('Nothing in this corner.')).toBeVisible();
  await page.getByRole('button', {name: 'Clear filters'}).click();
  await expect(rows).toHaveCount(4);
  await page.getByRole('combobox', {name: 'Sort projects'}).selectOption('name');
  await expect(rows.first()).toContainText('campus-os-vercel');
  expect(errors).toEqual([]);
});

test('small phones, tablets, and desktop never overflow', async ({page}) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({width, height: 900});
    await openPortfolio(page);
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(() => ({page: document.documentElement.scrollWidth, viewport: innerWidth,
      offenders: [...document.querySelectorAll('main, section, header, footer')].filter(el => el.getBoundingClientRect().right > innerWidth + 1 || el.getBoundingClientRect().left < -1).map(el => el.className),
      elements: [...document.querySelectorAll('h1,h2,h3,svg,.hero-actions,.hero-scene,.code-window,.profile-sticker,.name-star,.about-note,.contact-heading')].filter(el => el.getBoundingClientRect().right > innerWidth + 1).map(el => ({tag:el.tagName,cls:el.getAttribute('class'),right:el.getBoundingClientRect().right}))}));
    expect(overflow.page, `${width}px viewport: ${JSON.stringify(overflow)}`).toBeLessThanOrEqual(width);
    expect(overflow.offenders, `${width}px layout`).toEqual([]);
    if (process.env.REVIEW_DIR && [390, 1440].includes(width)) {await page.screenshot({path: `${process.env.REVIEW_DIR}/portfolio-${width}.png`, fullPage: true}); await page.locator('.hero').screenshot({path: `${process.env.REVIEW_DIR}/hero-${width}.png`});}
  }
});

test('mobile menu, animation controls, and Discord copy work', async ({page, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({width: 390, height: 844});
  await openPortfolio(page);
  const menu = page.getByRole('button', {name: 'Menu', exact: true});
  await menu.click();
  await expect(page.getByRole('navigation')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.click();
  await page.getByRole('navigation').getByRole('link', {name: /Off screen/}).click();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('button', {name: 'Pause animations'}).click();
  await expect(page.getByRole('button', {name: 'Resume animations'})).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', {name: /Discord/}).click();
  await expect(page.locator('.copy-label')).toHaveText('Copied ✓');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('7dka_a');
});

test('accessible content and reduced motion', async ({page}) => {
  await openPortfolio(page);
  const results = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(results.violations.map(v => ({id: v.id, nodes: v.nodes.map(n => n.target)}))).toEqual([]);
  expect(await page.locator('.ticker-track').evaluate(el => getComputedStyle(el).animationName)).toBe('none');
  await page.getByRole('link', {name: 'Skip to content'}).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
});

test('essential content survives without JavaScript', async ({browser}) => {
  const context = await browser.newContext({javaScriptEnabled: false});
  const page = await context.newPage();
  await page.goto('/');
  await skipEntryGate(page, true);
  await expect(page.getByRole('heading', {name: /A curious mind/})).toBeVisible();
  await expect(page.locator('.repository-row')).toHaveCount(4);
  await expect(page.getByRole('link', {name: 'Find me on Spotify'})).toBeVisible();
  await expect(page.locator('.music-native audio[controls]')).toBeVisible();
  await context.close();
});

test('uploaded background audio plays only on request with working volume, seeking, and pause', async ({page}) => {
  const requests: string[] = [];
  page.on('request', request => {if (request.url().includes('/audio/')) requests.push(request.url());});
  await openPortfolio(page);
  await page.evaluate(() => document.fonts.ready);
  const audio = page.getByTestId('background-audio');
  const dock = page.getByRole('region', {name: 'Background music controls'});
  await expect(audio).toHaveJSProperty('paused', true);
  await expect(audio).toHaveJSProperty('autoplay', false);
  await expect(audio).toHaveJSProperty('preload', 'none');
  await expect(audio).toHaveJSProperty('volume', 0.18);
  expect(requests).toEqual([]);
  await dock.getByRole('button', {name: 'Play background music'}).click();
  await expect(audio).toHaveJSProperty('paused', false);
  await expect.poll(async () => audio.evaluate(el => (el as HTMLAudioElement).currentTime)).toBeGreaterThan(0);
  await expect(dock.getByRole('button', {name: 'Pause background music'})).toHaveAttribute('aria-pressed', 'true');
  await dock.getByRole('button', {name: 'Mute background music', exact: true}).click();
  await expect(audio).toHaveJSProperty('muted', true);
  await dock.getByRole('button', {name: 'Unmute background music', exact: true}).click();
  await expect(audio).toHaveJSProperty('muted', false);
  await dock.getByRole('button', {name: 'Pause background music'}).click();
  await expect(audio).toHaveJSProperty('paused', true);
  const player = page.getByRole('group', {name: 'Background track player'});
  const seek = player.getByRole('slider', {name: 'Music playback position'});
  await seek.press('Home'); await seek.press('ArrowRight'); await seek.press('ArrowRight'); await seek.press('ArrowRight');
  await expect.poll(async () => audio.evaluate(el => (el as HTMLAudioElement).currentTime)).toBeCloseTo(3, 0);
  const volume = player.getByRole('slider', {name: 'Background music volume'});
  await volume.press('Home'); await volume.press('ArrowRight');
  await expect(audio).toHaveJSProperty('volume', 0.01);
  await page.reload();
  await skipEntryGate(page);
  await expect(page.getByTestId('background-audio')).toHaveJSProperty('volume', 0.01);
  await expect(page.getByTestId('background-audio')).toHaveJSProperty('paused', true);
});

test('a failed audio load leaves a useful retry control', async ({page}) => {
  await page.route('**/audio/aria-math-slowed.mp3', route => route.abort());
  await openPortfolio(page);
  const dock = page.getByRole('region', {name: 'Background music controls'});
  await dock.getByRole('button', {name: 'Play background music'}).click();
  await expect(dock).toContainText('MUSIC UNAVAILABLE');
  await expect(dock.getByRole('button', {name: 'Play background music'})).toBeEnabled();
  await expect(page.getByTestId('background-audio')).toHaveJSProperty('paused', true);
});

test('the scene switcher brings each photograph forward and wraps in both directions', async ({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await openPortfolio(page);
  const current = page.locator('.panorama .current');
  const next = page.getByRole('button',{name:'Next scene'});
  await expect(current).toHaveAttribute('src','/skate.webp');
  await expect(page.locator('.panorama')).toHaveCSS('animation-name','drift');
  for (const id of ['medina','vinyl','skate']){
    await next.click();
    await expect(current).toHaveAttribute('src','/'+id+'.webp');
    await expect(page.locator('html')).toHaveAttribute('data-scene',id);
    await expect.poll(()=>current.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  await page.getByRole('button',{name:'Pause animations'}).click();
  await expect(page.locator('.panorama')).toHaveCSS('animation-play-state','paused');
  await page.getByRole('button',{name:'Previous scene'}).click();
  await expect(current).toHaveAttribute('src','/vinyl.webp');
  await expect(page.locator('.hero-actions')).toHaveCSS('opacity','1');
});
