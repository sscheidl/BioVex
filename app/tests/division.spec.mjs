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

test('Mitose und Meiose: Ablauf aller Abschnitte mit Meiosefehler, Karyogramm, Übung und SCORM-Abschluss', async ({ page }) => {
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
  await frame.getByRole('button', { name: 'Meiosefehler', exact: true }).click();
  await go(2);
  await expect(frame.getByRole('heading', { name: 'Der Fehler: Ein Paar wird nicht getrennt' })).toBeVisible();
  await go(7);
  await expect(frame.getByRole('heading', { name: 'Trisomie: Ein Chromosom ist dreifach vorhanden' })).toBeVisible();
  await expect(frame.locator('#scene').getByText('anderer Elternteil')).toBeVisible();
  await frame.getByRole('button', { name: 'Karyogramm', exact: true }).click();
  await go(5);
  await expect(frame.getByRole('heading', { name: 'Gonosomen beim Mann: XY' })).toBeVisible();
  await expect(frame.locator('#scene').getByText('X Y', { exact: true })).toBeVisible();
  // Üben: falsche Antwort, Hilfen, dann drei richtig gelöste Karyogramme.
  await frame.getByRole('button', { name: 'Üben', exact: true }).click();
  await expect(frame.getByRole('heading', { name: 'Aufgabe 1 von 6' })).toBeVisible();
  await frame.locator('#practice-count').fill('47');
  await frame.getByRole('button', { name: 'Prüfen' }).click();
  await expect(frame.locator('#practice-feedback')).toContainText('Noch nicht richtig');
  await frame.getByRole('button', { name: 'Hilfe 1 von 3' }).click();
  await frame.getByRole('button', { name: 'Hilfe 2 von 3' }).click();
  await expect(frame.locator('#scene').getByText('X Y', { exact: true })).toBeVisible();
  for (const [k, [count, sex, finding]] of [['46', 'XY', 'unauffällig'], ['47', 'XX', 'Trisomie 21'], ['46', 'XX', 'unauffällig']].entries()) {
    await expect(frame.getByRole('heading', { name: `Aufgabe ${k + 1} von 6` })).toBeVisible();
    await frame.locator('#practice-count').fill(count);
    await frame.locator('#practice-sex').selectOption(sex);
    await frame.locator('#practice-finding').selectOption(finding);
    await frame.getByRole('button', { name: 'Prüfen' }).click();
    await expect(frame.locator('#practice-feedback')).toContainText('Richtig!');
    await frame.getByRole('button', { name: 'Nächste Aufgabe' }).click();
  }
  await frame.getByRole('button', { name: 'Lösung zeigen' }).click();
  await expect(frame.locator('#practice-feedback')).toContainText('47, XY, +21');
  expect(await status()).toBe('incomplete');
  await frame.getByRole('button', { name: 'Vergleich', exact: true }).click();
  await go(3);
  await expect(frame.locator('#scene').getByText('4 Zellen · je n = 2 · verschieden')).toBeVisible();
  await expect.poll(status).toBe('completed');
  expect(errors).toEqual([]);
});
