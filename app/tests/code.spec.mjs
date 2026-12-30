import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../dist/genetischer-code.html', import.meta.url), 'utf8');
const adapter = await readFile(new URL('../scorm/scorm.js', import.meta.url), 'utf8');
const lms = `<!doctype html><meta charset="utf-8"><script>
window.data = { 'cmi.core.lesson_status': 'not attempted', 'cmi.core.lesson_mode': 'normal' };
window.API = {
  LMSInitialize: () => 'true', LMSGetValue: key => data[key] ?? '', LMSSetValue: (key, value) => { data[key] = value; return 'true'; },
  LMSCommit: () => 'true', LMSFinish: () => 'true', LMSGetLastError: () => '0', LMSGetErrorString: () => '', LMSGetDiagnostic: () => '',
};
</script><iframe id="sco" src="/sco/index.html" style="width:1300px;height:900px"></iframe>`;
const solutions = [['AUG AAA GGU CUU UGA', 'Met-Lys-Gly-Leu'], ['AUG CCA GAU UGG UAG', 'Met-Pro-Asp-Trp'], ['AUG UCU CAC GUG UAA', 'Met-Ser-His-Val']];

test('Genetischer Code: Codesonne, Üben mit Hilfe und Lösung, Mutationen und SCORM-Abschluss', async ({ page }) => {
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

  await expect(frame.getByRole('heading', { name: 'Die DNA enthält den Bauplan' })).toBeVisible();
  await expect(frame.locator('#scene .sun-3')).toHaveCount(64);
  await go(7);
  await expect(frame.getByRole('heading', { name: 'AUG steht für Methionin' })).toBeVisible();
  await go(13);
  await expect(frame.locator('#progress-label')).toHaveText('Schritt 14 von 14');

  await frame.getByRole('button', { name: 'Üben', exact: true }).click();
  await expect(frame.getByRole('button', { name: 'Start', exact: true })).toBeHidden();
  await expect(frame.getByRole('heading', { name: 'Aufgabe 1 von 6' })).toBeVisible();
  // Falsche Eingabe, gestufte Hilfe, dann die richtige Lösung.
  await frame.locator('#practice-mrna').fill('ATG AAA');
  await frame.getByRole('button', { name: 'Prüfen' }).click();
  await expect(frame.locator('#practice-feedback')).toContainText('kein T');
  await frame.getByRole('button', { name: 'Hilfe 1 von 3' }).click();
  await expect(frame.locator('#practice-feedback')).toContainText('T → A');
  await frame.getByRole('button', { name: 'Hilfe 2 von 3' }).click();
  await frame.getByRole('button', { name: 'Hilfe 3 von 3' }).click();
  await expect(frame.getByRole('button', { name: 'Keine weitere Hilfe' })).toBeDisabled();
  for (const [k, [mrna, acids]] of solutions.entries()) {
    await expect(frame.getByRole('heading', { name: `Aufgabe ${k + 1} von 6` })).toBeVisible();
    await frame.locator('#practice-mrna').fill(mrna);
    await frame.locator('#practice-acids').fill(acids);
    await frame.getByRole('button', { name: 'Prüfen' }).click();
    await expect(frame.locator('#practice-feedback')).toContainText('Richtig!');
    await frame.getByRole('button', { name: 'Nächste Aufgabe' }).click();
  }
  // Die gezeigte Lösung zählt nicht als gelöste Aufgabe.
  await frame.getByRole('button', { name: 'Lösung zeigen' }).click();
  await expect(frame.locator('#practice-acids')).toHaveValue('Met-Thr-Tyr-Arg');
  expect(await status()).toBe('incomplete');

  await frame.getByRole('button', { name: 'Mutationen', exact: true }).click();
  await expect(frame.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
  await go(3);
  await expect(frame.getByRole('heading', { name: 'Nonsense-Mutation' })).toBeVisible();
  await go(5);
  await expect(frame.getByRole('heading', { name: 'Rastermutation durch Deletion' })).toBeVisible();
  await expect.poll(status).toBe('completed');
  expect(errors).toEqual([]);
});
