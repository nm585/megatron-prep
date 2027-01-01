// Shared presenter notes for lesson/presenters.html (Nevo, 1.1.2027).
// Deploy: script.google.com > New project > paste this > Deploy > New deployment > Web app,
// Execute as: Me, Who has access: Anyone. Put the /exec URL in lesson/presenters.html.
// Each step is one script property ('n:' + step id) holding { html, rev }. A higher rev wins.
function doGet() { return out(loadAll()); }

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const props = PropertiesService.getScriptProperties();
    const incoming = JSON.parse(e.postData.contents || '{}').notes || {};
    Object.keys(incoming).slice(0, 100).forEach(function (id) {
      if (!/^[a-z0-9-]{1,60}$/.test(id)) return;
      const n = incoming[id], key = 'n:' + id, cur = props.getProperty(key);
      const old = cur ? JSON.parse(cur) : null;
      if (typeof n.rev === 'number' && (!old || n.rev > old.rev)) {
        props.setProperty(key, JSON.stringify({ html: String(n.html || '').slice(0, 8000), rev: n.rev }));
      }
    });
    return out(loadAll());
  } finally { lock.releaseLock(); }
}

function loadAll() {
  const all = PropertiesService.getScriptProperties().getProperties(), notes = {};
  Object.keys(all).forEach(function (k) { if (k.indexOf('n:') === 0) notes[k.slice(2)] = JSON.parse(all[k]); });
  return { v: 1, notes: notes };
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
