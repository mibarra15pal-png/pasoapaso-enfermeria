"""Verifica la integración con @capacitor/local-notifications usando un doble de prueba de la API.
No reemplaza la prueba en un teléfono real (entrega con la app cerrada)."""
import sys, json
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8765/index.html'
MOCK = r"""
window.__ln = {pending: [], calls: [], listeners: {}, perm: 'prompt'};
const ln = {
  createChannel: async c => { __ln.calls.push(['createChannel', c.id]); },
  registerActionTypes: async t => { __ln.calls.push(['registerActionTypes', t.types[0].actions.map(a=>a.id)]); },
  addListener: (ev, fn) => { __ln.listeners[ev] = fn; return {remove(){}}; },
  checkPermissions: async () => ({display: __ln.perm}),
  requestPermissions: async () => { __ln.perm = 'granted'; return {display: 'granted'}; },
  checkExactNotificationSetting: async () => ({exact_alarm: 'denied'}),
  changeExactNotificationSetting: async () => ({exact_alarm: 'granted'}),
  getPending: async () => ({notifications: __ln.pending.slice()}),
  cancel: async ({notifications}) => { const ids = notifications.map(n=>n.id); __ln.calls.push(['cancel', ids.length]); __ln.pending = __ln.pending.filter(n => !ids.includes(n.id)); },
  schedule: async ({notifications}) => { __ln.calls.push(['schedule', notifications.length]); notifications.forEach(n => { __ln.pending = __ln.pending.filter(p => p.id !== n.id); __ln.pending.push(JSON.parse(JSON.stringify(n))); }); return {notifications: notifications.map(n=>({id:n.id}))}; }
};
window.Capacitor = { isNativePlatform: () => true, Plugins: { LocalNotifications: ln, App: { addListener(){return {remove(){}}}, exitApp(){} } } };
"""
res = []
def ok(n, c, x=''): res.append(bool(c)); print('✓' if c else '✗', n, x)
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(**p.devices['Pixel 7'], timezone_id='America/Argentina/Buenos_Aires')
    ctx.add_init_script(MOCK); page = ctx.new_page(); errs = []; page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto(BASE + '?hoy=2026-11-28#/ajustes/notif'); page.wait_for_selector('body.ready'); page.wait_for_timeout(500)
    calls = page.evaluate('__ln.calls')
    ok('canal y acciones Empezar/Posponer/Descartar registrados', ['createChannel', 'estudio'] in calls and ['registerActionTypes', ['start', 'snooze', 'dismiss']] in calls)
    t = page.inner_text('#view'); ok('estado real: plataforma Android, permiso sin pedir, alarmas exactas', 'App Android' in t and 'Sin pedir' in t and 'Alarmas exactas' in t)
    page.check('#nEnabled'); page.get_by_role('button', name='Guardar y reprogramar').click(); page.wait_for_timeout(700)
    ok('al activar se pide permiso', page.evaluate('__ln.perm') == 'granted')
    pend = page.evaluate('__ln.pending')
    ok('recordatorios programados hasta el examen', len(pend) > 10, f'{len(pend)}')
    days = {}; [days.__setitem__(n['schedule']['at'][:10], days.get(n['schedule']['at'][:10], 0) + 1) for n in pend]
    ok('máximo 2 por día', max(days.values()) <= 2)
    ok('cada aviso con canal, acciones y acceso directo al tema', all(n['channelId'] == 'estudio' and n['actionTypeId'] == 'STUDY' and n['extra'].get('route') for n in pend))
    ok('usa allowWhileIdle (llega con el teléfono en reposo)', all(n['schedule'].get('allowWhileIdle') for n in pend))
    dm = [n for n in pend if n['extra'].get('unit') == 'dm' and n['extra']['route'] == 'session']
    ok('aviso del 30/11 lleva a Diabetes', bool(dm), dm[0]['title'] if dm else '')
    before = {n['schedule']['at'] for n in pend}
    # cambio de fecha de examen → cancelar obsoletos
    page.goto(BASE + '?hoy=2026-11-28#/ajustes'); page.wait_for_selector('body.ready')
    page.fill('input[data-bind="dates.exam"]', '2026-12-05'); page.locator('input[data-bind="dates.exam"]').dispatch_event('change'); page.wait_for_timeout(200)
    page.get_by_role('button', name='Recalcular').click(); page.wait_for_timeout(900)
    pend2 = page.evaluate('__ln.pending'); last = max(n['schedule']['at'] for n in pend2)
    ok('al cambiar fechas se cancelan avisos obsoletos', last[:10] <= '2026-12-05' and any(c[0] == 'cancel' for c in page.evaluate('__ln.calls')), last)
    # prueba
    page.goto(BASE + '?hoy=2026-11-28#/ajustes/notif'); page.wait_for_selector('body.ready')
    page.get_by_role('button', name='Probar notificación').click(); page.wait_for_timeout(400)
    ok('botón Probar programa un aviso a ~15 s', any(n['id'] == 9001 for n in page.evaluate('__ln.pending')))
    # acciones
    page.evaluate("__ln.listeners.localNotificationActionPerformed({actionId:'start', notification:{extra:{route:'session', unit:'dm'}}})"); page.wait_for_timeout(400)
    v = page.inner_text('body'); ok('acción Empezar abre la sesión del tema', 'diabetes' in v.lower() and page.locator('.sess-head').count() == 1, v[:300].replace(chr(10),' '))
    page.evaluate("() => { const s = PAP.app._state(); s.settings.notif.quietFrom = '00:00'; s.settings.notif.quietTo = '00:00'; }")
    page.evaluate("__ln.listeners.localNotificationActionPerformed({actionId:'snooze', notification:{extra:{route:'today'}}})"); page.wait_for_timeout(400)
    ok('acción Posponer reprograma a +30 min', any(n['id'] == 9002 for n in page.evaluate('__ln.pending')))
    page.evaluate("() => { __ln.pending = __ln.pending.filter(n => n.id !== 9002); const s = PAP.app._state(); const h = new Date(Date.now()+30*60000); const hm = String(h.getHours()).padStart(2,'0')+':'+String(h.getMinutes()).padStart(2,'0'); s.settings.notif.quietFrom = '00:00'; s.settings.notif.quietTo = '23:59'; }")
    page.evaluate("__ln.listeners.localNotificationActionPerformed({actionId:'snooze', notification:{extra:{route:'today'}}})"); page.wait_for_timeout(400)
    ok('Posponer respeta el horario de descanso', not any(n['id'] == 9002 for n in page.evaluate('__ln.pending')))
    ok('sin errores JS', not errs, '; '.join(errs[:2]))
    b.close()
print(f'\n{sum(res)}/{len(res)} OK'); sys.exit(0 if all(res) else 1)
