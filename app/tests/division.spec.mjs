import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../dist/mitose-meiose.html', import.meta.url), 'utf8');
const adapter = await readFile(new URL('../scorm/scorm.js', import.meta.url), 'utf8');
const lms = `<!doctype html><meta charset="utf-8"><script>
window.data = { 'cmi.core.lesson_status': 'not attempted', 'cmi.core.lesson_mode': 'normal' };
window.API = {
  LMSInitialize: () => 'true', LMSGetValue: key => data[key] ?? '', LMSSetValue: (key, value) => { data[key] = value; return 'true'; },
  LMSCommit: () => 'true', LMSFinish: () => 'true', LMSGetLastError: () => '0', LMSGetErrorString: () => '', LMSGetDiagnostic: () => '',
};
</script><iframe id="sco" src="/sco/index.html" style="width:1300px;height:900px"></iframe>`;

test('Mitose und Meiose: Ablauf aller Abschnitte und SCORM-Abschluss', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('http://lms.test/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/sco/index.html') return route.fulfill({ body: html.replace('</body>', '<script src="scorm.js"></script>\n</body>'), contentType: 'text/html' });
    if (path === '/sco/scorm.js') return route.fulfill({ body: adapter, contentType: 'text/javascript' });
    return route.fulfill({ body: lms, contentType: 'text/html' });
  });
  await page.goto('http://lms.test/');
  const frame = page.frameLocator('#sco');
  const status = () => page.evaluate(() => data['cmi.core.lesson_status']);
  const go = step => frame.locator('#timeline').evaluate((input, value) => { input.value = String(value); input.dispatchEvent(new Event('input')); }, step);
  await expect(frame.getByRole('heading', { name: 'Interphase: Die Zelle wächst' })).toBeVisible();
  await expect(frame.locator('#legend')).toBeHidden();
  await expect(frame.locator('#scene').getByText('von der Mutter')).toBeVisible();
  await frame.getByRole('button', { name: 'Nächster Schritt' }).click();
  await expect(frame.getByRole('heading', { name: 'Interphase: Die DNA wird verdoppelt' })).toBeVisible();
  await go(3);
  await expect(frame.locator('#scene').getByText('Äquatorialebene')).toBeVisible();
  await go(6);
  await expect(frame.getByRole('heading', { name: 'Zwei erbgleiche Tochterzellen' })).toBeVisible();
  await frame.getByRole('checkbox', { name: 'Beschriftungen' }).uncheck();
  await expect(frame.locator('#scene text')).toHaveCount(0);
  await frame.getByRole('checkbox', { name: 'Beschriftungen' }).check();
  await frame.getByRole('button', { name: 'Meiose', exact: true }).click();
  await expect(frame.locator('#progress-label')).toHaveText('Schritt 1 von 9');
  await go(8);
  await expect(frame.getByRole('heading', { name: 'Vier Keimzellen' })).toBeVisible();
  expect(await status()).toBe('incomplete');
  await frame.getByRole('button', { name: 'Vergleich', exact: true }).click();
  await go(3);
  await expect(frame.locator('#scene').getByText('4 Zellen · je n = 2 · verschieden')).toBeVisible();
  await expect.poll(status).toBe('completed');
  expect(errors).toEqual([]);
});
