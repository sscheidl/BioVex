// SCORM-1.2-Anbindung für die Lernplattform. Die Simulation selbst bleibt unverändert:
// Dieses Skript beobachtet nur Abschnittsname und Fortschrittsanzeige.
// „Abgeschlossen“ gilt, sobald in allen drei Abschnitten der letzte Schritt erreicht wurde.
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

  var modules = ['Überblick', 'Transkription', 'Translation'];
  var started = Date.now();
  var finished = false;
  var reached = {};
  try {
    reached = JSON.parse(api.LMSGetValue('cmi.suspend_data') || '{}') || {};
  } catch (error) {
    reached = {};
  }
  var status = api.LMSGetValue('cmi.core.lesson_status');
  if (!status || status === 'not attempted') {
    api.LMSSetValue('cmi.core.lesson_status', 'incomplete');
    api.LMSCommit('');
  }

  var progress = document.getElementById('progress-label');
  var moduleName = document.getElementById('module-name');
  function check() {
    var match = /Schritt (\d+) von (\d+)/.exec(progress.textContent || '');
    var name = (moduleName.textContent || '').trim();
    if (!match || match[1] !== match[2] || reached[name]) return;
    reached[name] = true;
    api.LMSSetValue('cmi.suspend_data', JSON.stringify(reached));
    if (modules.every(function (module) { return reached[module]; })) {
      api.LMSSetValue('cmi.core.lesson_status', 'completed');
    }
    api.LMSCommit('');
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
    var done = api.LMSGetValue('cmi.core.lesson_status') === 'completed';
    api.LMSSetValue('cmi.core.exit', done ? '' : 'suspend');
    api.LMSSetValue('cmi.core.session_time', timespan(Date.now() - started));
    api.LMSCommit('');
    api.LMSFinish('');
  }
  window.addEventListener('pagehide', finish);
  window.addEventListener('beforeunload', finish);
})();
