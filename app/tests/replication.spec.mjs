import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const build = new URL('../dist/replikation.html', import.meta.url).href;
const html = await readFile(new URL('../dist/replikation.html', import.meta.url), 'utf8');
const adapter = await readFile(new URL('../scorm/scorm.js', import.meta.url), 'utf8');
const scene = '#scene';

test('Replikation: Offline-Ablauf durch Überblick und Replikationsgabel', async ({ page }) => {
  const errors = [];
  const network = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (/^https?:/.test(request.url())) network.push(request.url()); });
  await page.goto(build);
  const go = step => page.locator('#timeline').evaluate((input, value) => { input.value = String(value); input.dispatchEvent(new Event('input')); }, step);
  await expect(page.getByRole('heading', { name: 'Replikation', exact: true })).toBeVisible();
  // Die Replikation hat keine Einführung. Ihre Legende zeigt die vier DNA-Basen.
  await expect(page.getByRole('button', { name: 'Einführung überspringen' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Reise in die Zelle abspielen' })).toBeHidden();
  await expect(page.locator('#legend')).toContainText('Thymin');
  await expect(page.locator('#uracil')).toBeHidden();
  await expect(page.getByText('Schritt 1 von 6')).toBeVisible();
  await expect(page.locator(scene).getByText('DNA-Doppelhelix')).toBeVisible();
  await go(5);
  await expect(page.getByRole('heading', { name: 'Die Replikation ist semikonservativ' })).toBeVisible();
  await expect(page.locator(scene).getByText('Neuer Strang')).toHaveCount(2);

  await page.getByRole('button', { name: 'Replikationsgabel', exact: true }).click();
  await expect(page.getByText('Schritt 1 von 15')).toBeVisible();
  await expect(page.locator(scene).getByText('DNA-Doppelhelix')).toBeVisible();
  await page.getByRole('button', { name: 'Nächster Schritt' }).click();
  await expect(page.getByRole('heading', { name: 'Die Doppelhelix wird zur Strickleiter entwunden' })).toBeVisible();
  await go(4);
  await expect(page.getByRole('heading', { name: 'Die Primase setzt RNA-Primer' })).toBeVisible();
  await expect(page.locator(scene).getByText('Primase')).toHaveCount(2);
  await expect(page.locator(scene).getByText('RNA-Primer')).toBeVisible();
  await go(5);
  for (const enzyme of ['Helicase', 'Topoisomerase', 'Primase']) await expect(page.locator(scene).getByText(enzyme, { exact: true })).toBeVisible();
  await expect(page.locator(scene).getByText('DNA-Polymerase')).toHaveCount(2);
  await expect(page.locator(scene).getByText('Leitstrang · kontinuierlich')).toBeVisible();
  await expect(page.locator(scene).getByText('Folgestrang · diskontinuierlich')).toBeVisible();
  await expect(page.locator(scene).getByText('Syntheserichtung 5′ → 3′')).toBeVisible();
  await go(9);
  await expect(page.getByRole('heading', { name: 'Die Ligase verknüpft die Fragmente' })).toBeVisible();
  await expect(page.locator(scene).getByText('Ligase')).toBeVisible();
  await expect(page.locator(`${scene} .bond-flash`)).toHaveCount(2);
  await page.getByRole('checkbox', { name: 'Beschriftungen' }).uncheck();
  await expect(page.locator(`${scene} text`)).toHaveCount(0);
  await go(14);
  await expect(page.getByRole('heading', { name: 'Zwei identische DNA-Doppelstränge' })).toBeVisible();
  expect(errors).toEqual([]);
  expect(network).toEqual([]);
});

test('Replikation: SCORM-Abschluss nach beiden Abschnitten', async ({ page }) => {
  const lms = `<!doctype html><meta charset="utf-8"><script>
window.data = { 'cmi.core.lesson_status': 'not attempted', 'cmi.core.lesson_mode': 'normal' };
window.API = {
  LMSInitialize: () => 'true', LMSGetValue: key => data[key] ?? '', LMSSetValue: (key, value) => { data[key] = value; return 'true'; },
  LMSCommit: () => 'true', LMSFinish: () => 'true', LMSGetLastError: () => '0', LMSGetErrorString: () => '', LMSGetDiagnostic: () => '',
};
</script><iframe id="sco" src="/sco/index.html" style="width:1300px;height:900px"></iframe>`;
  await page.route('http://lms.test/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/sco/index.html') return route.fulfill({ body: html.replace('</body>', '<script src="scorm.js"></script>\n</body>'), contentType: 'text/html' });
    if (path === '/sco/scorm.js') return route.fulfill({ body: adapter, contentType: 'text/javascript' });
    return route.fulfill({ body: lms, contentType: 'text/html' });
  });
  await page.goto('http://lms.test/');
  const frame = page.frameLocator('#sco');
  const status = () => page.evaluate(() => data['cmi.core.lesson_status']);
  const end = async (module, step) => {
    await frame.getByRole('button', { name: module, exact: true }).click();
    await frame.locator('#timeline').evaluate((input, value) => { input.value = String(value); input.dispatchEvent(new Event('input')); }, step);
    await expect(frame.locator('#progress-label')).toHaveText(`Schritt ${step + 1} von ${step + 1}`);
  };
  await expect.poll(status).toBe('incomplete');
  await end('Überblick', 5);
  expect(await status()).toBe('incomplete');
  await end('Replikationsgabel', 14);
  await expect.poll(status).toBe('completed');
});
