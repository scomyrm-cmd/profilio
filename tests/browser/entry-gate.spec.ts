import {test, expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {entryChallenges, entryHints} from '../../lib/entry-challenges';

for (const [index, challenge] of entryChallenges.entries()) {
  test(`${challenge.id}: joke works and only the robot button admits the visitor`, async ({page}) => {
    await page.setViewportSize({width: 320, height: 640});
    await page.addInitScript(sample => {Math.random = () => sample;}, (index + .1) / entryChallenges.length);
    await page.goto('/');
    const gate = page.getByTestId('entry-gate');
    await expect.poll(() => gate.evaluate(element => element.matches(':modal'))).toBe(true);
    await expect(gate).toHaveAttribute('data-challenge', challenge.id);
    const robot = gate.getByRole('button', {name: "I'm a robot", exact: true});
    await expect(robot).toBeInViewport();
    expect(await gate.evaluate(element => element.scrollWidth <= innerWidth)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(gate).toBeVisible();
    await page.mouse.click(2, 2);
    await expect(gate).toBeVisible();

    if (challenge.kind === 'captcha') {
      await gate.getByRole('button', {name: 'I’m not a robot', exact: true}).click();
    } else if (challenge.kind === 'phrase') {
      await gate.getByRole('textbox', {name: 'Your four-word answer'}).fill('wrong answer');
      await gate.getByRole('button', {name: 'Check answer'}).click();
      await expect(gate).toHaveAttribute('data-stage', 'challenge');
      await expect(gate.getByTestId('entry-success-check')).toHaveCount(0);
      await expect(gate.locator('#entry-feedback')).toContainText('Not quite');
      await gate.getByRole('button', {name: 'Need a hint?'}).click();
      await expect(gate.locator('#entry-hint')).toHaveText(entryHints[0]);
      await expect(gate.locator('#entry-hint')).toBeInViewport();
      await gate.getByRole('button', {name: 'Another hint'}).click();
      await gate.getByRole('button', {name: 'Show the answer'}).click();
      await expect(gate.locator('#entry-hint')).toContainText('islam is the goat');
      await gate.getByRole('textbox', {name: 'Your four-word answer'}).fill('  ISLAM is THE goat! ');
      await gate.getByRole('button', {name: 'Check answer'}).click();
    } else if (challenge.kind === 'slider') {
      await gate.getByRole('slider', {name: 'Main-character energy'}).press('Home');
      await gate.getByRole('button', {name: 'That feels correct'}).click();
    } else {
      await gate.getByRole('button', {name: challenge.choices![challenge.choices!.length - 1], exact: false}).click();
    }
    await expect(gate).toHaveAttribute('data-stage', 'punchline');
    await expect(gate.getByRole('heading', {name: "you're tuff not a robot", exact: true})).toBeVisible();
    await expect(gate.getByTestId('entry-success-check')).toBeVisible();
    await expect(gate.getByText(challenge.answer, {exact: true})).toBeVisible();
    await expect(robot).toBeFocused();
    await expect(robot).toBeInViewport();
    await page.keyboard.press('Escape');
    await expect(gate).toBeVisible();
    await robot.click();
    await expect(gate).toBeHidden();
    await expect(page.locator('#main')).toBeFocused();
    await expect(page.getByTestId('background-audio')).toHaveJSProperty('paused', true);
  });
}

test('a fresh full visit chooses another challenge and anchor navigation does not reopen it', async ({page}) => {
  await page.addInitScript(() => {Math.random = () => 0;});
  await page.goto('/');
  const gate = page.getByTestId('entry-gate');
  await expect.poll(() => gate.evaluate(element => element.matches(':modal'))).toBe(true);
  const first = await gate.getAttribute('data-challenge');
  await gate.getByRole('button', {name: "I'm a robot", exact: true}).click();
  await page.getByRole('link', {name: 'Explore my projects'}).click();
  await expect(gate).toBeHidden();
  await page.reload();
  await expect.poll(() => gate.evaluate(element => element.matches(':modal'))).toBe(true);
  await expect(gate).not.toHaveAttribute('data-challenge', first!);
});

test('entry screen contains keyboard focus and has accessible contrast at phone height', async ({page}) => {
  await page.setViewportSize({width: 320, height: 568});
  await page.addInitScript(() => {Math.random = () => .18;});
  await page.goto('/');
  const gate = page.getByTestId('entry-gate');
  await expect.poll(() => gate.evaluate(element => element.matches(':modal'))).toBe(true);
  await expect(gate.getByRole('button', {name: "I'm a robot", exact: true})).toBeInViewport();
  for (let index = 0; index < 12; index++) {
    await page.keyboard.press('Tab');
    expect(await gate.evaluate(element => element.contains(document.activeElement))).toBe(true);
  }
  const results = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(results.violations.map(violation => ({id: violation.id, nodes: violation.nodes.map(node => node.target)}))).toEqual([]);
  if (process.env.REVIEW_DIR) await page.screenshot({path: `${process.env.REVIEW_DIR}/entry-gate-phone.png`});
  const robot = gate.getByRole('button', {name: "I'm a robot", exact: true});
  await robot.focus(); await page.keyboard.press('Enter');
  await expect(gate).toBeHidden();
});

test('the centered popup blurs the portfolio and shows the checkmark confirmation', async ({page}) => {
  await page.setViewportSize({width: 1440, height: 900});
  await page.addInitScript(() => {Math.random = () => 0;});
  await page.goto('/');
  const gate = page.getByTestId('entry-gate');
  await expect.poll(() => gate.evaluate(element => element.matches(':modal'))).toBe(true);
  await page.evaluate(() => document.fonts.ready);
  const bounds = await gate.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.width).toBeLessThan(650);
  expect(bounds!.x).toBeGreaterThan(250);
  expect(bounds!.y).toBeGreaterThan(30);
  expect(bounds!.y + bounds!.height).toBeLessThan(880);
  expect(await gate.evaluate(element => getComputedStyle(element, '::backdrop').backdropFilter)).toContain('blur(');
  if (process.env.REVIEW_DIR) await page.screenshot({path: `${process.env.REVIEW_DIR}/entry-popup-desktop.png`});
  await gate.getByRole('button', {name: 'I’m not a robot', exact: true}).click();
  await expect(gate.getByTestId('entry-success-check')).toBeVisible();
  await expect(gate.getByRole('heading', {name: "you're tuff not a robot", exact: true})).toBeVisible();
  await expect(gate.getByText('just kidding LOL xD', {exact: true})).toBeVisible();
  const results = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(results.violations.map(violation => ({id: violation.id, nodes: violation.nodes.map(node => node.target)}))).toEqual([]);
  if (process.env.REVIEW_DIR) await page.screenshot({path: `${process.env.REVIEW_DIR}/entry-popup-success.png`});
  await gate.getByRole('button', {name: "I'm a robot", exact: true}).click();
  await expect(gate).toBeHidden();
  expect(await page.locator('main').evaluate(element => getComputedStyle(element).filter)).toBe('none');
});
