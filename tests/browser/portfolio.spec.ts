import {test, expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('the full portfolio and working project controls', async ({page}) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', {level: 1})).toContainText('Islam Nor');
  for (const title of ['Dexter', 'You', 'House', 'Better Call Saul', 'Breaking Bad']) await expect(page.locator('.show-list')).toContainText(title);
  await expect(page.locator('.film-ticket')).toHaveCount(3);
  await expect(page.getByRole('link', {name: 'Find me on Spotify'})).toHaveAttribute('href', 'https://open.spotify.com/user/31s5tti52qgk36e632snjyizywvm');
  await expect(page.locator('audio, iframe')).toHaveCount(0);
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
    await page.goto('/');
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
  await page.goto('/');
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
  await page.goto('/');
  const results = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(results.violations.map(v => ({id: v.id, nodes: v.nodes.map(n => n.target)}))).toEqual([]);
  expect(await page.locator('.ticker-track').evaluate(el => getComputedStyle(el).animationName)).toBe('none');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', {name: 'Skip to content'})).toBeFocused();
});

test('essential content survives without JavaScript', async ({browser}) => {
  const context = await browser.newContext({javaScriptEnabled: false});
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.getByRole('heading', {name: /A curious mind/})).toBeVisible();
  await expect(page.locator('.repository-row')).toHaveCount(4);
  await expect(page.getByRole('link', {name: 'Find me on Spotify'})).toBeVisible();
  await context.close();
});
