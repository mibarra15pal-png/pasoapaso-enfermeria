"""Prueba de punta a punta en viewport de celular. Uso: python3 e2e.py <url_base>"""
import sys, json, os, re
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8765/index.html'
OUT = os.path.join(os.path.dirname(__file__), 'shots'); os.makedirs(OUT, exist_ok=True)
AXE = open(os.path.join(os.path.dirname(__file__), 'node_modules/axe-core/axe.min.js')).read()
results = []
def ok(name, cond, extra=''):
    results.append((name, bool(cond), extra)); print(('✓' if cond else '✗'), name, extra)

def shot(page, name): page.screenshot(path=os.path.join(OUT, name + '.png'), full_page=True)

def axe(page, label):
    page.add_script_tag(content=AXE)
    r = page.evaluate("async () => (await axe.run(document, {runOnly:['wcag2a','wcag2aa']})).violations.map(v => ({id:v.id, impact:v.impact, n:v.nodes.length, t:v.nodes.slice(0,2).map(n=>n.target.join(' '))}))")
    serious = [v for v in r if v['impact'] in ('serious', 'critical')]
    ok(f'accesibilidad sin fallas graves: {label}', not serious, json.dumps(serious, ensure_ascii=False) if serious else f'{len(r)} menores')

def answer_current(page):
    """Responde la pregunta visible (opción múltiple o abierta)."""
    if page.locator('.opt').count():
        qid = page.locator('.opt').first.get_attribute('data-q')
        ans = page.evaluate("q => PAP.L.qById(PAP.app._state(), q).answer", qid)
        page.locator(f'.opt[data-i="{ans}"]').click()
    else:
        page.locator('textarea[id^=ans-]').fill('Respuesta de prueba escrita sin mirar.')
        page.get_by_role('button', name='Corregir').click()
        for cb in page.locator('input[name=crit]').all(): cb.check()
        page.get_by_role('button', name='Confirmar evaluación').click()
    page.locator('.fb').wait_for()
    page.get_by_role('button', name='Seguir', exact=True).click()

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(**p.devices['Pixel 7'], locale='es-AR', timezone_id='America/Argentina/Buenos_Aires')
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(BASE + '?hoy=2026-11-28'); page.wait_for_selector('body.ready')
    ok('Hoy muestra la tarea del 28/11', 'Aspectos generales y Virginia Henderson' in page.inner_text('#view'))
    ok('primer uso no bloqueado (bienvenida opcional)', page.get_by_role('button', name='Ahora no').is_visible() and page.get_by_role('button', name='Empezar').is_visible())
    shot(page, '01_hoy'); axe(page, 'Hoy')
    page.fill('#wName', 'Mauri'); page.get_by_role('button', name='Guardar').click()
    ok('nombre guardado', 'Hola, Mauri' in page.inner_text('#view'))

    # --- sesión completa ---
    page.get_by_role('button', name='Empezar').click(); page.wait_for_selector('.sess-head')
    ok('sesión: paso de sensaciones opcional', 'Cómo estás' in page.inner_text('#view'))
    page.locator('input[name=energy][value="4"]').check(force=True); page.locator('input[name=worry][value="3"]').check(force=True)
    shot(page, '02_checkin'); axe(page, 'Sensaciones')
    page.get_by_role('button', name='Guardar y seguir').click()
    ok('objetivo explícito', 'Objetivo' in page.inner_text('h1'))
    page.get_by_role('button', name='Empezar').click()
    h = page.inner_text('h1')
    ok('evaluación inicial breve en el primer tema', 'Evaluación inicial' in h, h)
    while 'Evaluación inicial' in page.inner_text('h1'): answer_current(page)
    ok('paso de video con alternativa externa', page.locator('a:has-text("Abrir en YouTube")').count() > 0 and 'youtube.com/watch?v=gDXoDaYyQUU' in page.locator('a:has-text("Abrir en YouTube")').first.get_attribute('href'))
    ok('video marcado como pendiente de verificar', 'pendiente de verificar' in page.inner_text('#view'))
    shot(page, '03_video')
    page.get_by_role('button', name='Ya lo vi, seguir').click()
    ok('lectura sin apunte cargado avisa', 'No cargaste apunte' in page.inner_text('#view'))
    page.get_by_role('button', name='Terminé de leer').click()
    page.fill('#explainTxt', 'Signo objetivo, síntoma subjetivo; Henderson 14 necesidades.')
    page.get_by_role('button', name='Comparar').click()
    page.locator('input[data-a=explainHit]').first.check()
    shot(page, '04_explicar')
    page.get_by_role('button', name='Seguir a las preguntas').click()
    n_q = 0
    while 'Preguntas' in page.inner_text('h1'):
        if n_q == 0: shot(page, '05_pregunta')
        if page.locator('textarea[id^=ans-]').count() and n_q < 6:
            # prueba "no avanza en blanco"
            page.get_by_role('button', name='Corregir').click()
            ok('no se puede corregir en blanco', page.locator('textarea[id^=ans-]').count() == 1) if n_q == 0 else None
        answer_current(page); n_q += 1
        if n_q > 8: break
    ok('práctica con 4 preguntas', n_q == 4, str(n_q))
    txt = page.inner_text('#view')
    ok('cierre programa el próximo repaso (29/11)', '29/11' in txt, re.findall(r'Próximo repaso[^\n]*', txt)[0] if 'Próximo repaso' in txt else txt[:200])
    ok('aclara que intervalos son regla de diseño', 'regla inicial de diseño' in txt)
    page.locator('input[name=capable][value="2"]').check(force=True); page.locator('input[name=hardest][value="diferenciar"]').check(force=True)
    shot(page, '06_cierre'); axe(page, 'Cierre')
    page.get_by_role('button', name='Terminar').click()

    # --- persistencia tras cerrar ---
    page.wait_for_timeout(600)
    page.close(); page = ctx.new_page(); page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(BASE + '?hoy=2026-11-28#/temas'); page.wait_for_selector('body.ready')
    t = page.inner_text('#view')
    ok('persistencia: estado del tema tras reabrir', 'En aprendizaje' in t or 'Consolidado' in t or 'refuerzo' in t, t[:120])
    page.goto(BASE + '?hoy=2026-11-28#/progreso'); page.wait_for_selector('body.ready'); page.wait_for_timeout(200)
    t = page.inner_text('#view')
    ok('cobertura y recuperación por separado', '1 de 13 temas trabajados' in t and 'Recuperación demostrada' in t)
    ok('confianza y desempeño separados', 'Desempeño observado' in t and 'Confianza percibida: 2/5' in t)
    ok('sin porcentaje único de aprobación', 'preparación para aprobar' in t and 'No hay un porcentaje' in t)
    shot(page, '07_progreso'); axe(page, 'Progreso')

    # --- día siguiente: repaso ---
    page.goto(BASE + '?hoy=2026-11-29#/hoy'); page.wait_for_selector('body.ready'); page.wait_for_timeout(200)
    t = page.inner_text('#view')
    ok('29/11: la próxima tarea es el repaso programado', 'Repaso: Generales y Henderson' in t, t[:160])
    page.get_by_role('button', name='Empezar').click()
    page.get_by_role('button', name='Omitir').click()
    page.get_by_role('button', name='Empezar').click()
    # salir a mitad y retomar
    page.get_by_role('button', name='Salir (se guarda)').click()
    page.reload(); page.wait_for_selector('body.ready')
    ok('sesión a medias se retoma', 'Retomar la sesión' in page.inner_text('#view'))
    page.get_by_role('button', name='Empezar').click(); page.wait_for_selector('.sess-head')
    ok('retoma en el mismo paso', 'Explicar sin mirar' in page.inner_text('h1'), page.inner_text('h1'))
    page.get_by_role('button', name='Lo dije en voz alta').click()
    page.get_by_role('button', name='Seguir a las preguntas').click()
    while 'Preguntas' in page.inner_text('h1'): answer_current(page)
    t = page.inner_text('#view')
    ok('repaso reprograma a +3 días (2/12) si va bien', 'miércoles 2/12' in t, re.findall(r'Próximo repaso[^\n]*', t)[0] if 'Próximo repaso' in t else '')
    page.get_by_role('button', name='Terminar').click()

    # --- pendientes de días anteriores sin acumular ---
    page.goto(BASE + '?hoy=2026-11-30#/hoy'); page.wait_for_selector('body.ready'); page.wait_for_timeout(200)
    t = page.inner_text('#view')
    ok('pendientes con opciones, sin acumular solos', 'Quedó pendiente' in t and 'Versión mínima hoy' in t and 'Diabetes mellitus' in t)
    shot(page, '08_pendientes')

    # --- temporizador ---
    page.evaluate("() => { PAP.app._startSession('dm','mini'); }"); page.wait_for_timeout(300)
    ok('temporizador visible en sesión', page.locator('#timer').is_visible() and 'Foco' in page.inner_text('#timer'))
    page.evaluate("() => { const s = PAP.app._state(); s.active.timer.endsAt = Date.now() - 1; }"); page.wait_for_timeout(1300)
    ok('fin de foco: avisa y deja extender o descansar', page.locator('#timeBanner').is_visible() and 'Descansar' in page.inner_text('#timeBanner'))
    page.get_by_role('button', name=re.compile('Descansar')).click()
    ok('descanso sugiere moverse o descansar la vista', 'Levantate' in page.inner_text('#breakOverlay'))
    shot(page, '09_descanso')
    page.get_by_role('button', name='Volver antes').click()

    # --- imagen con rótulos ocultos ---
    page.goto(BASE + '?hoy=2026-11-30#/tema/dm'); page.wait_for_selector('body.ready'); page.wait_for_timeout(200)
    page.get_by_role('button', name='Ocultar rótulos y responder').click()
    ok('rótulos ocultables', page.locator('.diagram.hidden-labels').count() == 1)
    shot(page, '10_tema'); axe(page, 'Tema')

    # --- notificaciones en navegador: estado real ---
    page.goto(BASE + '?hoy=2026-11-30#/ajustes/notif'); page.wait_for_selector('body.ready'); page.wait_for_timeout(500)
    t = page.inner_text('#view')
    ok('notificaciones: estado real y aclaración web', 'Estado real' in t and 'Navegador' in t and 'versión web' in t)
    shot(page, '11_notif'); axe(page, 'Recordatorios')

    # --- simulacro oral ---
    page.goto(BASE + '?hoy=2026-12-08#/simulacro'); page.wait_for_selector('body.ready')
    page.locator('input[name=simMod][value=oral]').check(force=True); page.select_option('#simN', '8')
    page.get_by_role('button', name='Empezar simulacro').click()
    ok('simulacro oral ofrece responder en voz alta', 'voz alta' in page.inner_text('#view').lower() or page.locator('.opt').count() > 0)
    for _ in range(8):
        if 'Resultado' in page.inner_text('#view'): break
        if page.locator('.opt').count(): page.locator('.opt').first.click()
        else:
            page.get_by_role('button', name='Corregir').click()
            for cb in page.locator('input[name=crit]').all()[:1]: cb.check()
            page.get_by_role('button', name='Confirmar evaluación').click()
        page.get_by_role('button', name='Seguir', exact=True).click()
    t = page.inner_text('#view')
    ok('simulacro termina con resultado por tema y sin predicción', 'Resultado' in t and 'no predice' in t)

    # --- exportar / borrar / importar ---
    page.goto(BASE + '?hoy=2026-12-08#/ajustes'); page.wait_for_selector('body.ready')
    with page.expect_download() as dl: page.get_by_role('button', name='Exportar copia').click()
    path = dl.value.path(); data = json.load(open(path))
    ok('exporta copia con progreso', data['app'] == 'pasoapaso-enfermeria' and len(data['state']['attempts']) > 5)
    ok('exportar ofrece copiar como respaldo', page.locator('#expTxt').count() == 1); page.get_by_role('button', name='Cerrar').click()
    page.get_by_role('button', name='Borrar todos los datos').click(); page.locator('#okBtn').click(); page.wait_for_timeout(500)
    page.goto(BASE + '?hoy=2026-12-08#/progreso'); page.wait_for_selector('body.ready')
    ok('borrado de datos', '0 de 13' in page.inner_text('#view'))
    page.goto(BASE + '?hoy=2026-12-08#/ajustes'); page.wait_for_selector('body.ready')
    page.set_input_files('input[data-a=import]', path); page.locator('#okBtn').click(); page.wait_for_timeout(800)
    page.goto(BASE + '?hoy=2026-12-08#/progreso'); page.wait_for_selector('body.ready')
    ok('importación restaura el progreso', '0 de 13' not in page.inner_text('#view'))

    # --- textos: ausencia de falsas garantías ---
    html = open(os.path.join(os.path.dirname(__file__), '../www/js/app.js'), encoding='utf8').read() + open(os.path.join(os.path.dirname(__file__), '../www/js/content.js'), encoding='utf8').read()
    bad = [w for w in ['vas a aprobar', 'aprobás seguro', 'garantizado', 'probabilidad de aprobar', 'racha', 'perdiste'] if w in html.lower()]
    ok('sin garantías, rachas ni culpas en los textos', not bad, str(bad))

    ok('sin errores de JavaScript', not errors, '; '.join(errors[:3]))
    b.close()

fails = [r for r in results if not r[1]]
print(f'\n{len(results) - len(fails)}/{len(results)} comprobaciones OK')
sys.exit(1 if fails else 0)
