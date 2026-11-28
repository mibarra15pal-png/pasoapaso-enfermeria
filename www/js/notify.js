/* Recordatorios.
   - Android (Capacitor): notificaciones LOCALES programadas con AlarmManager; llegan con la app cerrada,
     sobreviven reinicios (receptor de arranque del plugin) y no necesitan servidor.
   - Navegador: solo avisos mientras la página está abierta. No hay Web Push porque requiere servidor. */
(function (P) {
  'use strict';
  const CAP = () => window.Capacitor;
  const isNative = () => !!(CAP() && CAP().isNativePlatform && CAP().isNativePlatform());
  const LN = () => isNative() && CAP().Plugins && CAP().Plugins.LocalNotifications;
  const BASE_ID = 1000, TEST_ID = 9001, SNOOZE_ID = 9002;
  let webTimers = [];
  let onAction = null;

  async function setup(handler) {
    onAction = handler;
    const ln = LN(); if (!ln) return;
    try {
      await ln.createChannel({ id: 'estudio', name: 'Recordatorios de estudio', description: 'Inicio de sesiones y repasos', importance: 4, visibility: 1, vibration: true });
      await ln.registerActionTypes({ types: [{ id: 'STUDY', actions: [
        { id: 'start', title: 'Empezar' },
        { id: 'snooze', title: 'Posponer 30 min' },
        { id: 'dismiss', title: 'Descartar', destructive: true }] }] });
      ln.addListener('localNotificationActionPerformed', ev => {
        const extra = (ev.notification && ev.notification.extra) || {};
        if (onAction) onAction(ev.actionId, extra, ev.notification);
      });
    } catch (e) { console.warn('notif setup', e); }
  }

  async function status() {
    const st = { platform: isNative() ? 'android' : 'web', permission: 'desconocido', exact: null, pending: [] };
    const ln = LN();
    if (ln) {
      try { st.permission = (await ln.checkPermissions()).display; } catch (e) {}
      try { if (ln.checkExactNotificationSetting) st.exact = (await ln.checkExactNotificationSetting()).exact_alarm; } catch (e) {}
      try { st.pending = (await ln.getPending()).notifications || []; } catch (e) {}
    } else if ('Notification' in window) {
      st.permission = Notification.permission === 'default' ? 'prompt' : Notification.permission;
      st.pending = webTimers.map(t => ({ id: t.id, title: t.title, schedule: { at: t.at } }));
    } else st.permission = 'no-soportado';
    return st;
  }

  async function requestPermission() {
    const ln = LN();
    if (ln) return (await ln.requestPermissions()).display;
    if ('Notification' in window) { const r = await Notification.requestPermission(); return r === 'default' ? 'prompt' : r; }
    return 'no-soportado';
  }
  async function openExactSettings() { const ln = LN(); if (ln && ln.changeExactNotificationSetting) return ln.changeExactNotificationSetting(); }

  async function cancelAll() {
    const ln = LN();
    if (ln) {
      const p = (await ln.getPending()).notifications || [];
      const ids = p.filter(n => n.id !== TEST_ID).map(n => ({ id: n.id }));
      if (ids.length) await ln.cancel({ notifications: ids });
      return ids.length;
    }
    const n = webTimers.length; webTimers.forEach(t => clearTimeout(t.h)); webTimers = []; return n;
  }

  // Reprograma todo a partir del estado: cancela lo obsoleto y agenda lo vigente
  async function reschedule(state) {
    const items = P.L.notificationPlan(state, 30).slice(0, 60);
    const cancelled = await cancelAll();
    if (!state.settings.notif.enabled) return { cancelled, scheduled: 0 };
    const ln = LN();
    if (ln) {
      const perm = (await ln.checkPermissions()).display;
      if (perm !== 'granted') return { cancelled, scheduled: 0, error: 'Falta permiso de notificaciones' };
      if (!items.length) return { cancelled, scheduled: 0 };
      await ln.schedule({ notifications: items.map((it, i) => ({
        id: BASE_ID + i, title: it.title, body: it.body, channelId: 'estudio', actionTypeId: 'STUDY',
        schedule: { at: new Date(it.at), allowWhileIdle: true }, extra: it.extra, autoCancel: true })) });
      return { cancelled, scheduled: items.length };
    }
    // Navegador: solo mientras la página esté abierta (próximas 24 h)
    const lim = Date.now() + 864e5;
    items.filter(it => new Date(it.at).getTime() < lim).forEach((it, i) => {
      const ms = new Date(it.at).getTime() - Date.now();
      const h = setTimeout(() => webShow(it.title, it.body, it.extra), ms);
      webTimers.push({ id: BASE_ID + i, h, title: it.title, at: it.at });
    });
    return { cancelled, scheduled: webTimers.length, webOnly: true };
  }

  function webShow(title, body, extra) {
    if ('Notification' in window && Notification.permission === 'granted') {
      try { const n = new Notification(title, { body, tag: 'pap' }); n.onclick = () => { window.focus(); onAction && onAction('tap', extra || {}); }; return true; } catch (e) {}
    }
    return false;
  }

  async function test() {
    const ln = LN();
    if (ln) {
      const perm = (await ln.checkPermissions()).display;
      if (perm !== 'granted') { const r = await requestPermission(); if (r !== 'granted') return { ok: false, msg: 'No hay permiso de notificaciones.' }; }
      await ln.schedule({ notifications: [{ id: TEST_ID, title: 'Prueba de Paso a Paso', body: 'Si ves esto con la app cerrada, los recordatorios funcionan.', channelId: 'estudio', actionTypeId: 'STUDY', schedule: { at: new Date(Date.now() + 15000), allowWhileIdle: true }, extra: { route: 'today' } }] });
      return { ok: true, msg: 'Programada para dentro de 15 segundos. Cerrá la app (deslizala fuera de recientes) y esperá.' };
    }
    if (!('Notification' in window)) return { ok: false, msg: 'Este navegador no admite notificaciones.' };
    if (Notification.permission !== 'granted') { const r = await requestPermission(); if (r !== 'granted') return { ok: false, msg: 'El navegador no dio permiso.' }; }
    setTimeout(() => webShow('Prueba de Paso a Paso', 'Aviso del navegador: solo funciona con la página abierta.'), 5000);
    return { ok: true, msg: 'Aviso del navegador en 5 segundos. En esta versión web NO llegan avisos con la página cerrada.' };
  }

  async function snooze(state, extra) {
    const ln = LN(); let at = new Date(Date.now() + 30 * 60000);
    const hm = String(at.getHours()).padStart(2, '0') + ':' + String(at.getMinutes()).padStart(2, '0');
    const n = state.settings.notif;
    if (P.L.inQuiet(hm, n.quietFrom, n.quietTo)) return { ok: false, msg: 'Cae en tu horario de descanso: no se reprograma.' };
    if (ln) await ln.schedule({ notifications: [{ id: SNOOZE_ID, title: 'Retomemos', body: 'Una tarea pequeña y posible.', channelId: 'estudio', actionTypeId: 'STUDY', schedule: { at, allowWhileIdle: true }, extra }] });
    else { const h = setTimeout(() => webShow('Retomemos', 'Una tarea pequeña y posible.', extra), 30 * 60000); webTimers.push({ id: SNOOZE_ID, h, title: 'Retomemos', at: at.toISOString() }); }
    return { ok: true, msg: 'Pospuesto hasta las ' + hm + '.' };
  }

  P.N = { setup, status, requestPermission, openExactSettings, reschedule, cancelAll, test, snooze, isNative };
})(window.PAP = window.PAP || {});
