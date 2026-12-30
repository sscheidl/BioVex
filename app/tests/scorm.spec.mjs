import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

// Die SCORM-Anbindung läuft hier in einer nachgebauten Lernplattform (SCORM 1.2).
// Die Seite entsteht wie in package.mjs aus dem Build und scorm/scorm.js.
const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
const adapter = await readFile(new URL('../scorm/scorm.js', import.meta.url), 'utf8');
const sco = html.replace('</body>', '<script src="scorm.js"></script>\n</body>');

const lms = `<!doctype html><meta charset="utf-8"><script>
const setup = JSON.parse(decodeURIComponent(location.hash.slice(1) || '%7B%7D'));
window.data = Object.assign({ 'cmi.core.lesson_status': 'not attempted', 'cmi.core.lesson_mode': 'normal' }, setup.data);
window.log = [];
let rejects = setup.reject || [];
window.API = {
  LMSInitialize: () => { log.push('LMSInitialize'); return 'true'; },
  LMSGetValue: key => data[key] ?? '',
  LMSSetValue: (key, value) => {
    const entry = key + '=' + value;
    if (rejects.includes(entry)) { rejects = rejects.filter(item => item !== entry); log.push('abgelehnt ' + entry); return 'false'; }
    data[key] = value; log.push(entry); return 'true';
  },
  LMSCommit: () => { log.push('LMSCommit'); return 'true'; },
  LMSFinish: () => { log.push('LMSFinish'); return 'true'; },
  LMSGetLastError: () => '0', LMSGetErrorString: () => '', LMSGetDiagnostic: () => '',
};
</script><iframe id="sco" src="/sco/index.html" style="width:1300px;height:900px"></iframe>`;

async function open(page, setup = {}) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('http://lms.test/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/sco/index.html') return route.fulfill({ body: sco, contentType: 'text/html' });
    if (path === '/sco/scorm.js') return route.fulfill({ body: adapter, contentType: 'text/javascript' });
    return route.fulfill({ body: lms, contentType: 'text/html' });
  });
  await page.goto('http://lms.test/#' + encodeURIComponent(JSON.stringify(setup)));
  const frame = page.frameLocator('#sco');
  await expect(frame.getByRole('heading', { name: 'Die DNA bleibt im Zellkern' })).toBeVisible();
  const value = key => page.evaluate(k => data[k], key);
  const log = () => page.evaluate(() => log);
  const reach = async (module, step) => {
    await frame.getByRole('button', { name: module, exact: true }).click();
    await frame.locator('#timeline').evaluate((input, v) => { input.value = String(v); input.dispatchEvent(new Event('input')); }, step);
    await expect(frame.locator('#progress-label')).toHaveText(new RegExp(`^Schritt ${step + 1} von`));
  };
  const close = async () => {
    await page.evaluate(() => document.getElementById('sco').remove());
    await expect.poll(log).toContain('LMSFinish');
  };
  return { errors, value, log, reach, close };
}

const ends = [['Überblick', 4], ['Transkription', 20], ['Translation', 18]];

test('SCORM: Status, Fortsetzen und Abschluss', async ({ page }) => {
  const lms = await open(page);
  expect(await lms.value('cmi.core.lesson_status')).toBe('incomplete');
  await lms.reach(...ends[0]);
  expect(JSON.parse(await lms.value('cmi.suspend_data'))).toEqual({ 'Überblick': true });
  await lms.close();
  expect(await lms.value('cmi.core.exit')).toBe('suspend');
  expect(await lms.value('cmi.core.session_time')).toMatch(/^\d{4}:\d{2}:\d{2}$/);
  const saved = await lms.value('cmi.suspend_data');

  // Zweite Sitzung setzt mit dem gespeicherten Fortschritt fort.
  const next = await open(await page.context().newPage(), { data: { 'cmi.core.lesson_status': 'incomplete', 'cmi.suspend_data': saved } });
  await next.reach(...ends[1]);
  expect(await next.value('cmi.core.lesson_status')).toBe('incomplete');
  await next.reach(...ends[2]);
  expect(await next.value('cmi.core.lesson_status')).toBe('completed');
  await next.close();
  expect(await next.value('cmi.core.exit')).toBe('');
  expect((await next.log()).filter(entry => entry === 'LMSFinish')).toHaveLength(1);
  expect(await next.value('cmi.core.score.raw')).toBeUndefined();
  expect([...lms.errors, ...next.errors]).toEqual([]);
});

test('SCORM: Ein abgelehnter Abschluss wird erneut versucht', async ({ page }) => {
  const lms = await open(page, { reject: ['cmi.core.lesson_status=completed'] });
  for (const end of ends) await lms.reach(...end);
  expect(await lms.value('cmi.core.lesson_status')).toBe('incomplete');
  expect(await lms.log()).toContain('abgelehnt cmi.core.lesson_status=completed');
  await lms.reach('Translation', 0);
  await lms.reach(...ends[2]);
  expect(await lms.value('cmi.core.lesson_status')).toBe('completed');
  expect(lms.errors).toEqual([]);
});

test('SCORM: Unbrauchbare Fortschrittsdaten führen zu keinem Fehler', async ({ page }) => {
  for (const stored of ['true', '[1,2]', '"Text"', '{"Überblick":"ja"}', 'kein JSON']) {
    const lms = await open(await page.context().newPage(), { data: { 'cmi.suspend_data': stored } });
    await lms.reach(...ends[0]);
    expect(JSON.parse(await lms.value('cmi.suspend_data'))).toEqual({ 'Überblick': true });
    expect(lms.errors).toEqual([]);
  }
});

test('SCORM: Im Wiederholungsmodus bleibt der Status unverändert', async ({ page }) => {
  const lms = await open(page, { data: { 'cmi.core.lesson_mode': 'review', 'cmi.core.lesson_status': 'passed' } });
  for (const end of ends) await lms.reach(...end);
  await lms.close();
  expect(await lms.value('cmi.core.lesson_status')).toBe('passed');
  expect((await lms.log()).filter(entry => /lesson_status|suspend_data|cmi\.core\.exit/.test(entry))).toEqual([]);
  // Auch außerhalb des Wiederholungsmodus wird „passed“ nicht zu „completed“.
  const normal = await open(await page.context().newPage(), { data: { 'cmi.core.lesson_status': 'passed' } });
  for (const end of ends) await normal.reach(...end);
  expect(await normal.value('cmi.core.lesson_status')).toBe('passed');
  expect([...lms.errors, ...normal.errors]).toEqual([]);
});
