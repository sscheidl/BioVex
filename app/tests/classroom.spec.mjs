import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const build = new URL('../dist/index.html', import.meta.url).href;
const screenshots = new URL('../screenshots/', import.meta.url);
const scene = '#scene';

test('Offline-Unterrichtsablauf, Touch-Layout und Screenshots', async ({ page }, info) => {
  const errors = [];
  const network = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (/^https?:/.test(request.url())) network.push(request.url()); });
  await page.goto(build);
  await expect(page.getByRole('heading', { name: 'Die DNA bleibt im Zellkern' })).toBeVisible();
  await page.getByRole('button', { name: 'Einführung überspringen' }).click();
  await expect(page.locator(scene).getByText('Kernpore')).toBeVisible();
  const fits = () => page.evaluate(() => {
    const controls = document.querySelector('.controls').getBoundingClientRect();
    return document.documentElement.scrollWidth <= document.documentElement.clientWidth
      && controls.bottom <= document.documentElement.clientHeight + 1;
  });
  await expect.poll(fits).toBe(true);
  await mkdir(screenshots, { recursive: true });
  const capture = name => page.screenshot({ path: fileURLToPath(new URL(`${info.project.name}-${name}.png`, screenshots)) });
  const go = async index => {
    await page.locator('#timeline').evaluate((input, value) => {
      input.value = String(value);
      input.dispatchEvent(new Event('input'));
    }, index);
  };
  await capture('01-ueberblick');
  await page.getByRole('button', { name: 'Transkription', exact: true }).click();
  await expect.poll(fits).toBe(true);
  await expect(page.getByText('Schritt 1 von 21')).toBeVisible();
  await page.getByRole('button', { name: 'Nächster Schritt' }).click();
  await expect(page.getByRole('heading', { name: 'Die Doppelhelix wird zur Strickleiter entwunden' })).toBeVisible();
  await page.getByRole('button', { name: 'Vorheriger Schritt' }).click();
  await expect(page.getByRole('heading', { name: 'Die DNA liegt als Doppelhelix vor' })).toBeVisible();
  await go(12);
  await expect(page.locator(scene).getByText('Wachsende mRNA')).toBeVisible();
  await capture('02-transkription');
  await page.getByRole('checkbox', { name: 'Beschriftungen' }).uncheck();
  await expect(page.locator(`${scene} text`)).toHaveCount(0);
  await page.getByRole('checkbox', { name: 'Beschriftungen' }).check();
  await go(20);
  await expect(page.getByRole('heading', { name: 'Die mRNA wird freigesetzt' })).toBeVisible();
  await page.getByRole('button', { name: 'Neustart' }).click();
  await expect(page.getByText('Schritt 1 von 21')).toBeVisible();
  await page.getByRole('button', { name: 'Translation', exact: true }).click();
  await expect.poll(fits).toBe(true);
  await go(9);
  await expect(page.getByRole('heading', { name: 'Eine Peptidbindung entsteht' })).toBeVisible();
  await capture('03-translation');
  await go(16);
  await expect(page.locator(scene).getByText('Freisetzungsfaktor')).toBeVisible();
  await capture('04-stoppcodon');
  await go(17);
  await expect(page.getByText('Methionin – Alanin – Phenylalanin – Glutaminsäure')).toBeVisible();
  await page.getByRole('button', { name: 'Großansicht öffnen' }).click();
  await expect(page.locator('body')).toHaveClass('expanded');
  await expect.poll(fits).toBe(true);
  await page.getByRole('button', { name: 'Großansicht schließen' }).click();
  await expect(page.locator('body')).not.toHaveClass('expanded');
  expect(errors).toEqual([]);
  expect(network).toEqual([]);
});

test('Einführung: Reise in eine Zelle der Mundschleimhaut', async ({ page, browser }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(build);
  const skip = page.getByRole('button', { name: 'Einführung überspringen' });
  const level = page.locator('#intro [data-level="0"]');
  await expect(skip).toBeVisible();
  await expect(page.locator('#intro [data-caption="0"]')).toHaveAttribute('opacity', '1');
  await expect.poll(() => level.getAttribute('transform'), { timeout: 8000 }).not.toBe('matrix(1 0 0 1 0 0)');
  await skip.click();
  await expect(skip).toBeHidden();
  await expect(page.locator('#intro')).toHaveCount(0);
  await expect(page.locator(scene).getByText('Kernpore')).toBeVisible();
  await page.getByRole('button', { name: 'Transkription', exact: true }).click();
  await page.getByRole('button', { name: 'Reise in die Zelle abspielen' }).click();
  await expect(skip).toBeVisible();
  await expect(page.getByText('Schritt 1 von 5')).toBeVisible();
  await page.getByRole('button', { name: 'Nächster Schritt' }).click();
  await expect(page.locator('#intro')).toHaveCount(0);
  await expect(page.getByText('Schritt 2 von 5')).toBeVisible();
  expect(errors).toEqual([]);
  // Bei reduzierter Bewegung startet die Einführung nicht von selbst.
  const reduced = await browser.newPage({ reducedMotion: 'reduce' });
  await reduced.goto(build);
  await expect(reduced.getByRole('heading', { name: 'Die DNA bleibt im Zellkern' })).toBeVisible();
  await expect(reduced.getByRole('button', { name: 'Einführung überspringen' })).toBeHidden();
  await reduced.close();
});

test('Flüssige Bewegung, Pause und Modulwechsel', async ({ page }) => {
  await page.goto(build);
  await page.getByRole('button', { name: 'Transkription', exact: true }).click();
  const svg = page.locator(scene);
  const initial = await svg.innerHTML();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect.poll(() => svg.innerHTML()).not.toBe(initial);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  const paused = await svg.innerHTML();
  await page.waitForTimeout(140);
  expect(await svg.innerHTML()).toBe(paused);
  await page.getByLabel('Tempo').selectOption('2');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText('Schritt 2 von 21')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(page.getByText('Schritt 2 von 21')).toBeVisible();
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press('Space');
  await expect(page.getByText('Schritt 3 von 21')).toBeVisible();
  await page.getByRole('checkbox', { name: 'Automatisch abspielen' }).check();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect.poll(() => page.locator('#timeline').inputValue().then(Number)).toBeGreaterThanOrEqual(4);
  await page.getByRole('button', { name: 'Überblick', exact: true }).click();
  await expect(page.getByText('Schritt 1 von 5')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
});

test('Touch-Eingabe im Tablet-Querformat', async ({ browser, browserName }) => {
  test.skip(browserName === 'webkit', 'Windows-WebKit skaliert emulierte Touch-Koordinaten mit der Bildschirm-DPI.');
  const context = await browser.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true });
  try {
    const page = await context.newPage();
    await page.goto(build);
    await page.getByRole('button', { name: 'Translation', exact: true }).tap();
    await page.getByRole('button', { name: 'Nächster Schritt' }).tap();
    await expect(page.getByText('Schritt 2 von 19')).toBeVisible();
    expect(await page.locator('#next').evaluate(button => button.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
  } finally {
    await context.close();
  }
});
