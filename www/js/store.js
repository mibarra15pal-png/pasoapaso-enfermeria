/* Persistencia local: IndexedDB (estado + archivos). Respaldo en localStorage. */
(function (P) {
  'use strict';
  const DB = 'pasoapaso', VER = 1, KEY = 'state';
  let db = null, state = null, timer = null, listeners = [];

  function open() {
    return new Promise((res) => {
      if (!('indexedDB' in window)) return res(null);
      let req;
      try { req = indexedDB.open(DB, VER); } catch (e) { return res(null); }
      req.onupgradeneeded = () => { const d = req.result; if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); if (!d.objectStoreNames.contains('files')) d.createObjectStore('files'); };
      req.onsuccess = () => res(req.result);
      req.onerror = () => res(null);
    });
  }
  function tx(store, mode, fn) {
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode); const st = t.objectStore(store);
      const r = fn(st); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error);
    });
  }
  async function getKV(k) { if (!db) { try { return JSON.parse(localStorage.getItem('pap_' + k)); } catch (e) { return null; } } return new Promise((res) => { const t = db.transaction('kv'); const r = t.objectStore('kv').get(k); r.onsuccess = () => res(r.result); r.onerror = () => res(null); }); }
  async function setKV(k, v) { if (!db) { try { localStorage.setItem('pap_' + k, JSON.stringify(v)); } catch (e) {} return; } return tx('kv', 'readwrite', st => st.put(v, k)); }

  async function init() {
    db = await open();
    let s = await getKV(KEY);
    if (typeof s === 'string') { try { s = JSON.parse(s); } catch (e) { s = null; } }
    // Espejo sincrónico: cubre cierres inmediatos de la app antes de que IndexedDB confirme
    try { const m = JSON.parse(localStorage.getItem('pap_mirror') || 'null'); if (m && (!s || (m.savedAt || 0) > (s.savedAt || 0))) s = m; } catch (e) {}
    state = s ? P.L.migrate(s) : P.L.defaultState();
    if (navigator.storage && navigator.storage.persist) { try { await navigator.storage.persist(); } catch (e) {} }
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
    return state;
  }
  function get() { return state; }
  function save() { clearTimeout(timer); if (state) { state.savedAt = Date.now(); mirror(); } timer = setTimeout(flush, 250); listeners.forEach(f => f()); }
  function mirror() { try { localStorage.setItem('pap_mirror', JSON.stringify(state)); } catch (e) {} }
  function flush() { clearTimeout(timer); if (state) { mirror(); return setKV(KEY, JSON.parse(JSON.stringify(state))); } }
  function onChange(f) { listeners.push(f); }

  async function putFile(key, blob) { if (!db) throw new Error('Sin almacenamiento de archivos'); return tx('files', 'readwrite', st => st.put(blob, key)); }
  async function getFile(key) { if (!db) return null; return new Promise((res) => { const r = db.transaction('files').objectStore('files').get(key); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); }); }
  async function delFile(key) { if (!db) return; return tx('files', 'readwrite', st => st.delete(key)); }
  async function allFileKeys() { if (!db) return []; return new Promise((res) => { const r = db.transaction('files').objectStore('files').getAllKeys(); r.onsuccess = () => res(r.result || []); r.onerror = () => res([]); }); }

  async function replace(newState) { state = P.L.migrate(newState); await flush(); listeners.forEach(f => f()); }
  async function wipe() {
    state = P.L.defaultState();
    if (db) { await tx('files', 'readwrite', st => st.clear()); }
    await flush(); listeners.forEach(f => f());
  }
  const blobToDataURL = b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
  async function exportData(withFiles) {
    const out = { app: 'pasoapaso-enfermeria', exportedAt: new Date().toISOString(), state: JSON.parse(JSON.stringify(state)), files: {} };
    if (withFiles) for (const k of await allFileKeys()) { const b = await getFile(k); if (b) out.files[k] = await blobToDataURL(b); }
    return out;
  }
  async function importData(obj) {
    if (!obj || obj.app !== 'pasoapaso-enfermeria' || !obj.state) throw new Error('El archivo no es una copia de Paso a Paso.');
    for (const k in (obj.files || {})) { const blob = await (await fetch(obj.files[k])).blob(); await putFile(k, blob); }
    await replace(obj.state);
  }

  P.S = { init, get, save, flush, onChange, putFile, getFile, delFile, replace, wipe, exportData, importData, hasDB: () => !!db };
})(window.PAP = window.PAP || {});
