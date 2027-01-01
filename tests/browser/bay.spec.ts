import { test, expect } from '@playwright/test';

test('play from the home page, collect a token, pin a clue, and keep progress across visits', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // The low-power mode must remain a complete game without a GPU.
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      if (type === 'webgl2') return null;
      return Reflect.apply(get, this, [type, ...args]);
    } as typeof get;
  });
  await page.goto('/');
  await page.locator('.entry-dialog:modal').waitFor();
  await page.getByRole('button', { name: "I'm a robot", exact: true }).click();
  await page.getByRole('link', { name: 'Play Bouya Bay', exact: true }).click();
  await expect(page).toHaveURL(/\/play$/);
  await expect(page.getByText('Overhead mode', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Free drive' }).click();
  await page.keyboard.down('w');
  await expect(page.locator('.bb-score')).toContainText('1 / 16', { timeout: 10000 });
  await page.keyboard.up('w');
  await page.keyboard.press('m');
  await page.getByRole('button', { name: 'Find 2', exact: true }).click();
  await page.getByRole('button', { name: 'Track this find' }).click();
  await expect(page.locator('.bb-goal')).toContainText('Four wheels');
  await page.keyboard.press('g');
  await page.getByRole('button', { name: 'Cherry paint' }).click();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Time trials' }).click();
  await page.getByRole('button', { name: /Palm Sprint/ }).click();
  await expect(page.locator('.bb-goal')).toContainText('Gate 1 / 8');
  await page.keyboard.down('ArrowUp');
  await expect(page.locator('.bb-goal')).toContainText('Gate 2 / 8', { timeout: 10000 });
  await page.keyboard.up('ArrowUp');
  await page.keyboard.press('r');
  await expect(page.locator('.bb-goal')).toContainText('Gate 1 / 8');
  await page.reload();
  await page.getByRole('button', { name: 'Garage' }).click();
  await expect(page.getByRole('button', { name: 'Cherry paint' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Drive Coast GT' }).click();
  await expect(page.locator('.bb-score')).toContainText('1 / 16');
  expect(errors).toEqual([]);
});
test('touch driver can accelerate, pause, open the map and resume in portrait and landscape', async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(60000);
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    await page.goto('/play');
    await page.getByRole('button', { name: 'Free drive' }).tap();
    const gas = page.getByRole('button', { name: 'Accelerate' });
    await expect(gas).toBeInViewport();
    const box = (await gas.boundingBox())!;
    const session = await page.context().newCDPSession(page);
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: box.x + 15, y: box.y + 20 }],
    });
    await expect(page.locator('.bb-score')).toContainText('1 / 16', { timeout: 22000 });
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.getByRole('button', { name: 'Open city map' }).tap();
    await expect(page.getByRole('dialog', { name: 'Map & finds' })).toBeVisible();
    await page.getByRole('button', { name: 'Close', exact: true }).tap();
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(gas).toBeInViewport();
    await page.getByRole('button', { name: 'Pause game' }).tap();
    await page.getByRole('button', { name: 'Resume', exact: true }).tap();
    await expect(page.getByRole('button', { name: 'Steer left' })).toBeInViewport();
    await page.getByRole('button', { name: 'Pause game' }).tap();
    await page.getByRole('button', { name: 'Skate park' }).tap();
    await page.getByRole('button', { name: 'Ollie', exact: true }).tap();
    await expect(page.locator('.bb-points')).toContainText('40 pts', { timeout: 12000 });
    await page.getByRole('button', { name: 'Walk', exact: true }).tap();
    await expect(page.getByRole('button', { name: 'Sprint' })).toBeInViewport();
  } finally {
    await page.close();
  }
});
test('walk, enter the parked GT, spawn at the skate park, score a trick and travel west', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto('/play');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('On foot').click();
  await expect(page.locator('.bb-speed')).toContainText('On foot');
  await page.keyboard.press('e');
  await expect(page.locator('.bb-actions')).toContainText('Exit car');
  await page.keyboard.press('e');
  await page.keyboard.press('b');
  await expect(page.locator('.bb-points')).toContainText('0 pts');
  await page.keyboard.press('Escape');
  await button('Skate park').click();
  await expect(page.locator('.bb-score')).toContainText('Kickflip Park');
  await page.keyboard.down('Shift');
  await page.keyboard.press('Space');
  await expect(page.locator('.bb-points')).toContainText('140 pts');
  await page.keyboard.up('Shift');
  await page.keyboard.press('j');
  await expect(page.locator('.bb-points')).toContainText('60s');
  await page.keyboard.press('m');
  await button('Drift Yard').click();
  await expect(page.locator('.bb-score')).toContainText('Drift Yard');
  await page.keyboard.press('m');
  await button('Salt Airfield').click();
  await expect(page.locator('.bb-score')).toContainText('Salt Airfield');
  await page.keyboard.press('m');
  await button('Half-pipe').click();
  await expect(page.locator('.bb-score')).toContainText('Kickflip Park');
  await expect(page.locator('.bb-actions')).toContainText('Walk');
  expect(errors).toEqual([]);
});
