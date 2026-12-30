// SCORM-1.2-Anbindung für die Lernplattform. Die Simulation selbst bleibt unverändert:
// Dieses Skript beobachtet nur Abschnittsname und Fortschrittsanzeige.
// „Abgeschlossen“ gilt, sobald in allen Abschnitten der letzte Schritt erreicht wurde.
(function () {
  'use strict';
  function findApi(win) {
    for (var depth = 0; win && depth < 12; depth += 1) {
      try {
        if (win.API) return win.API;
      } catch (error) {
        return null;
      }
      if (win.parent === win) break;
      win = win.parent;
    }
    return null;
  }
  var api = findApi(window);
  if (!api && window.opener) api = findApi(window.opener);
  if (!api || String(api.LMSInitialize('')) !== 'true') return;

  function get(key) { return String(api.LMSGetValue(key) || ''); }
  function set(key, value) { return String(api.LMSSetValue(key, value)) === 'true'; }

  // Die Abschnitte stehen als Reiter in der Kopfzeile der jeweiligen Simulation.
  var modules = Array.prototype.map.call(document.querySelectorAll('button[data-module]'), function (tab) { return (tab.textContent || '').trim(); });
  if (!modules.length) return;
  var started = Date.now();
  var finished = false;
  // Nur ein einfaches Objekt aus früheren Sitzungen übernehmen. Alles andere gilt als leerer Fortschritt.
  var reached = {};
  try {
    var stored = JSON.parse(get('cmi.suspend_data') || '{}');
    if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
      modules.forEach(function (module) { if (stored[module] === true) reached[module] = true; });
    }
  } catch (error) {
    reached = {};
  }
  // Im Wiederholungsmodus und nach einem Abschluss schreibt die Anbindung keinen Status.
  var review = get('cmi.core.lesson_mode') === 'review';
  function done() {
    var status = get('cmi.core.lesson_status');
    return status === 'completed' || status === 'passed';
  }
  var status = get('cmi.core.lesson_status');
  if (!review && (!status || status === 'not attempted')) {
    set('cmi.core.lesson_status', 'incomplete');
    api.LMSCommit('');
  }

  var progress = document.getElementById('progress-label');
  var moduleName = document.getElementById('module-name');
  function check() {
    var match = /Schritt (\d+) von (\d+)/.exec(progress.textContent || '');
    var name = (moduleName.textContent || '').trim();
    if (!match || match[1] !== match[2] || modules.indexOf(name) < 0) return;
    var changed = !reached[name];
    reached[name] = true;
    if (changed && !review) set('cmi.suspend_data', JSON.stringify(reached));
    // Ein abgelehnter Abschluss wird beim nächsten Erreichen eines Endschritts erneut versucht.
    var complete = modules.every(function (module) { return reached[module]; });
    if (complete && !review && !done()) {
      set('cmi.core.lesson_status', 'completed');
      changed = true;
    }
    if (changed && !review) api.LMSCommit('');
  }
  new MutationObserver(check).observe(progress, { childList: true, characterData: true, subtree: true });

  function timespan(milliseconds) {
    var seconds = Math.floor(milliseconds / 1000);
    var pad = function (value, width) { return String(value).padStart(width, '0'); };
    return pad(Math.min(9999, Math.floor(seconds / 3600)), 4) + ':' + pad(Math.floor(seconds / 60) % 60, 2) + ':' + pad(seconds % 60, 2);
  }
  function finish() {
    if (finished) return;
    finished = true;
    if (!review) set('cmi.core.exit', done() ? '' : 'suspend');
    set('cmi.core.session_time', timespan(Date.now() - started));
    api.LMSCommit('');
    api.LMSFinish('');
  }
  window.addEventListener('pagehide', finish);
  window.addEventListener('beforeunload', finish);
})();
