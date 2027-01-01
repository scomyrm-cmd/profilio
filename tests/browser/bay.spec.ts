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
  await expect(page.locator('.bb-score')).toContainText('1 / 12', { timeout: 10000 });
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
  await expect(page.locator('.bb-score')).toContainText('1 / 12');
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
    await expect(page.locator('.bb-score')).toContainText('1 / 12', { timeout: 22000 });
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.getByRole('button', { name: 'Open city map' }).tap();
    await expect(page.getByRole('dialog', { name: 'Map & finds' })).toBeVisible();
    await page.getByRole('button', { name: 'Close', exact: true }).tap();
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(gas).toBeInViewport();
    await page.getByRole('button', { name: 'Pause game' }).tap();
    await page.getByRole('button', { name: 'Resume', exact: true }).tap();
    await expect(page.getByRole('button', { name: 'Steer left' })).toBeInViewport();
  } finally {
    await page.close();
  }
});
