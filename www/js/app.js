/* Paso a Paso · Enfermería — interfaz. */
(function (P) {
  'use strict';
  const L = P.L, C = P.CONTENT;
  let S; // estado
  const $ = sel => document.querySelector(sel);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const unit = id => L.unitById(id);
  const save = () => P.S.save();
  let reschedTimer = null;
  const resched = () => { clearTimeout(reschedTimer); reschedTimer = setTimeout(() => P.N.reschedule(S).catch(e => console.warn(e)), 400); };

  // ---------- utilidades UI ----------
  function toast(msg, ms) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(() => t.hidden = true, ms || 3500); }
  function modal(html, opts) {
    const m = $('#modal'); m.querySelector('.modal-body').innerHTML = html; m.hidden = false;
    m.dataset.dismiss = opts && opts.noDismiss ? '0' : '1';
    const f = m.querySelector('button, input, select, textarea'); if (f) f.focus();
  }
  function closeModal() { $('#modal').hidden = true; }
  function confirmBox(text, okLabel, onOk) {
    modal(`<p>${esc(text)}</p><div class="row"><button class="btn" data-a="modalClose">Cancelar</button><button class="btn danger" id="okBtn">${esc(okLabel)}</button></div>`);
    $('#okBtn').onclick = () => { closeModal(); onOk(); };
  }
  const badge = (code, label, icon) => `<span class="badge b-${code}"><span aria-hidden="true">${icon}</span> ${esc(label)}</span>`;
  const statusBadge = u => { const st = L.unitStatus(S, u); return badge(st.code, st.label, st.icon); };
  const levelBadge = lvl => ({
    complementario: '<span class="badge b-comp">Complementario · pendiente de validar</span>',
    confirmado: '<span class="badge b-ok">Confirmado con apunte</span>',
    dudosa: '<span class="badge b-dud">Transcripción dudosa</span>',
    transcripcion: '<span class="badge b-dud">Transcripción provisional</span>',
    pendiente: '<span class="badge b-pend">Pendiente de validar</span>',
    demo: '<span class="badge b-demo">Dato de demostración</span>'
  }[lvl] || '');
  const qLevel = q => (S.qFlags[q.id] === 'validada' ? 'confirmado' : q.level || 'complementario');
  const hoursText = m => m >= 60 ? (Math.round(m / 6) / 10).toString().replace('.', ',') + ' h' : m + ' min';

  // ---------- navegación ----------
  const routes = {};
  function go(h) { if (location.hash === h) render(); else location.hash = h; }
  function render() {
    const h = location.hash || '#/hoy';
    const [path, arg] = h.slice(2).split('/');
    const fn = routes[path] || routes.hoy;
    const inSession = path === 'sesion' || path === 'quiz';
    document.body.classList.toggle('in-session', inSession);
    document.querySelectorAll('nav.tabs a').forEach(a => a.setAttribute('aria-current', a.getAttribute('href').slice(2).split('/')[0] === path ? 'page' : 'false'));
    $('#view').innerHTML = fn(arg) || '';
    const after = routes[path + '_after']; if (after) after(arg);
    window.scrollTo(0, 0);
    const h1 = $('#view h1, #view h2'); if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    updateTimerPill();
  }

  // =====================================================================
  // HOY
  // =====================================================================
  routes.hoy = () => {
    const t = L.today(), task = L.nextTask(S);
    const daysLeft = L.diffDays(t, S.dates.exam);
    const due = L.dueReviews(S);
    const day = L.planDay(S, t);
    const missed = L.missedUnits(S);
    const cap = L.capacityReport(S);
    const ev = L.evidenceMessages(S);
    let est = '';
    if (task.type === 'study') est = task.mini ? 'Versión mínima · 15–20 min' : 'Sesión de ' + S.settings.focusMin + ' min para empezar';
    if (task.type === 'review') est = 'Unos 10–15 min';
    if (task.type === 'resume') est = 'Seguís donde dejaste';
    if (task.type === 'simulacro') est = 'Escrito u oral, a tu ritmo';
    return `
<h1>${S.profile.name ? 'Hola, ' + esc(S.profile.name) : 'Hola'}</h1>
<p class="muted">${daysLeft > 0 ? `Faltan ${daysLeft} días para el examen (${esc(L.fmtDate(S.dates.exam, { day: 'numeric', month: 'numeric' }))}).` : daysLeft === 0 ? 'Hoy es el examen. Un repaso breve alcanza.' : 'La fecha de examen ya pasó: podés cambiarla en Ajustes.'}</p>
<section class="card hero" aria-labelledby="nt">
  <p class="eyebrow">Tu siguiente tarea</p>
  <h2 id="nt">${esc(task.label)}</h2>
  ${task.ahead ? '<p class="muted small">Hoy no hay nada planificado: esto es lo que sigue.</p>' : ''}
  <p class="muted">${esc(est)}</p>
  <button class="btn primary big" data-a="startTask">Empezar</button>
  ${task.type !== 'simulacro' && task.unit ? `<button class="btn link" data-a="startMini" data-u="${task.unit}">¿Poca energía? Hacé 10 minutos</button>` : ''}
</section>
${ev.length ? `<p class="evidence">${esc(ev[ev.length - 1])}</p>` : ''}
${!S.profile.onboarded ? welcomeCard() : ''}
${missed.length ? `<section class="card"><h2 class="h3">Quedó pendiente de días anteriores</h2><p class="muted small">No se suma solo a hoy: elegí qué te resulta posible.</p>
${missed.map(u => `<div class="missed"><strong>${esc(unit(u).short)}</strong><div class="chips">
<button class="chip" data-a="move" data-u="${u}" data-how="hoy">Hacerlo hoy</button>
<button class="chip" data-a="move" data-u="${u}" data-how="minima">Versión mínima hoy</button>
<button class="chip" data-a="move" data-u="${u}" data-how="repartir">Repartir en próximos días</button>
<button class="chip" data-a="move" data-u="${u}" data-how="recuperacion">Al día de recuperación</button></div></div>`).join('')}</section>` : ''}
<details class="card"><summary>Plan de hoy y repasos (${(day ? day.units.length : 0) + due.length})</summary>
  <ul class="list">${day && day.units.length ? day.units.map(u => `<li><a href="#/tema/${u}">${esc(unit(u).title)}</a> ${statusBadge(u)}${day.mini && day.mini.includes(u) ? ' <span class="badge">mínima</span>' : ''}</li>`).join('') : `<li class="muted">${day ? kindLabel(day.kind) : 'Sin plan para hoy.'}</li>`}</ul>
  ${due.length ? `<p class="small"><strong>Repasos pendientes:</strong></p><ul class="list">${due.map(u => `<li>${esc(unit(u).short)} <button class="chip" data-a="startReview" data-u="${u}">Repasar</button></li>`).join('')}</ul>` : '<p class="muted small">No hay repasos pendientes hoy.</p>'}
  <p class="small">Hoy tenés ${hoursText(L.hoursFor(S, t) * 60)} disponibles; lo planificado suma ~${hoursText(L.minutesPlanned(S, t))}.</p>
</details>
${!cap.ok ? `<p class="notice">Con tu disponibilidad actual, el plan necesita ~${hoursText(cap.need)} y tenés ~${hoursText(cap.have)}. <a href="#/ajustes/plan">Ver opciones realistas</a></p>` : ''}
`;
  };
  function kindLabel(k) { return { estudio: 'Estudio', recuperacion: 'Recuperación de atrasos', simulacro: 'Simulacro y corrección', simulacro2: 'Segundo simulacro, repaso dirigido y cierre temprano', repaso: 'Repaso breve opcional' }[k] || k; }
  function welcomeCard() {
    return `<section class="card soft"><h2 class="h3">Antes de empezar (opcional)</h2>
<p class="small muted">Podés completarlo ahora o más tarde en Ajustes. Nada de esto es obligatorio.</p>
<label>¿Cómo querés que te llame?<input id="wName" value="${esc(S.profile.name)}" autocomplete="given-name"></label>
<label>¿Qué tanto viste antes de estos temas?<select id="wPrior">${['', 'Casi nada', 'Algo', 'Bastante'].map(o => `<option ${S.profile.prior === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
<label>Modalidad del examen<select id="wMod">${['desconocido', 'oral', 'escrito', 'práctico'].map(o => `<option ${S.profile.modality === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
<label>Horas efectivas por día (promedio)<input id="wHours" type="number" min="0.5" max="12" step="0.5" value="${S.availability.defaultHours}" inputmode="decimal"></label>
<div class="row"><button class="btn" data-a="welcomeSkip">Ahora no</button><button class="btn primary" data-a="welcomeSave">Guardar</button></div></section>`;
  }

  // =====================================================================
  // TEMAS
  // =====================================================================
  routes.temas = () => `<h1>Temas</h1>
<p class="small muted">Programa cargado como <strong>transcripción provisional</strong> de las fotos. Falta una hoja y hay renglones dudosos.</p>
${C.blocks.map(b => `<section class="card"><h2 class="h3">${b.n}. ${esc(b.title)}</h2>
${b.missing ? '<p class="muted small">Hoja faltante: espacio pendiente. No se inventan contenidos.</p>' : ''}
<ul class="list">${C.units.filter(u => u.block === b.n).map(u => { const r = S.reviews[u.id]; return `<li><a class="unit-link" href="#/tema/${u.id}"><span>${esc(u.title)}</span><span class="meta">${statusBadge(u.id)}${r && r.next ? ` <span class="small muted">Próx. repaso: ${esc(L.fmtDay(r.next))}</span>` : ''}</span></a></li>`; }).join('')}</ul></section>`).join('')}
<section class="card"><h2 class="h3">Recursos pendientes de buscar</h2><p class="small">${C.pendingResources.map(esc).join(' · ')}</p><p class="small muted">No se inventaron enlaces.</p></section>`;

  routes.tema = id => {
    const u = unit(id); if (!u) return '<p>Tema no encontrado.</p>';
    const b = C.blocks.find(x => x.n === u.block);
    const st = L.unitStatus(S, id), perf = L.performance(S, id), conf = L.confidence(S, id), r = S.reviews[id], cal = L.calibration(S, id);
    const vids = C.videos.filter(v => v.unit === id);
    const srcs = S.sources.filter(x => x.units.includes(id));
    const qs = L.allQuestions(S).filter(q => q.unit === id);
    return `<p><a href="#/temas">← Temas</a></p><h1>${esc(u.title)}</h1>
<p>${statusBadge(id)}</p>
<div class="row">${S.started[id] ? `<button class="btn primary" data-a="startReview" data-u="${id}">Repasar</button>` : ''}<button class="btn ${S.started[id] ? '' : 'primary'}" data-a="startStudy" data-u="${id}">${S.started[id] ? 'Sesión completa' : 'Estudiar este tema'}</button></div>
<section class="card"><h2 class="h3">Estado</h2>
<dl class="kv"><dt>Desempeño observado</dt><dd>${perf ? perf.pct + ' % en las últimas comprobaciones (' + perf.n + ' preguntas)' : 'Sin comprobaciones todavía'}</dd>
<dt>Confianza percibida</dt><dd>${conf ? conf.capable + ' de 5' + (conf.hardest ? ' · cuesta: ' + esc(conf.hardest) : '') : 'Sin registrar'}</dd>
<dt>Último repaso</dt><dd>${r && r.last ? esc(L.fmtDay(r.last)) : '—'}</dd><dt>Próximo repaso</dt><dd>${r && r.next ? esc(L.fmtDay(r.next)) : '—'}</dd></dl>
${cal ? `<p class="evidence">${esc(cal.text)}</p>` : ''}
${st.crit && st.crit.length ? `<p class="notice">Hay un error de cuidado para revisar: ${st.crit.map(esc).join(', ')}.</p>` : ''}</section>
<section class="card"><h2 class="h3">Programa ${levelBadge('transcripcion')}</h2>
${u.missing ? '<p>Este espacio queda pendiente hasta conseguir la hoja. Cuando la tengas, subila en Material y escribí los temas.</p>' : `<ul class="list">${b.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`}
${u.partial ? '<p class="small notice">El resto del bloque digestivo está pendiente de verificar.</p>' : ''}</section>
<section class="card"><h2 class="h3">Material</h2>
${srcs.length ? srcs.map(sourceCard).join('') : '<p class="muted small">Todavía no cargaste material de este tema.</p>'}
<div class="row"><label class="btn file">Subir foto, PDF o texto<input type="file" accept="image/*,application/pdf,text/plain" multiple data-a="upload" data-u="${id}" hidden></label><button class="btn" data-a="newNote" data-u="${id}">Escribir apunte</button></div></section>
${u.diseases.length ? `<section class="card"><h2 class="h3">Fichas por enfermedad</h2><p class="small muted">Completalas con tu apunte. Lo vacío se muestra como pendiente de validar.</p>${u.diseases.map(d => fichaCard(id, d)).join('')}</section>` : ''}
${u.diagram ? `<section class="card"><h2 class="h3">Imagen</h2>${diagramBlock(u.diagram, 'tema')}</section>` : ''}
<section class="card"><h2 class="h3">Videos</h2>${vids.length ? vids.map(videoCard).join('') : '<p class="muted small">Sin video seleccionado. Recurso pendiente.</p>'}</section>
<section class="card"><h2 class="h3">Preguntas (${qs.length})</h2><p class="small muted">Banco complementario escrito para la app: validalo con tu apunte. Podés marcar cada pregunta.</p>
<details><summary>Ver preguntas</summary>${qs.map(q => `<div class="qrow"><p>${esc(q.prompt)}</p><p>${levelBadge(qLevel(q))} ${q.critical ? '<span class="badge b-crit">Cuidado crítico</span>' : ''}</p>
<div class="chips"><button class="chip" data-a="qflag" data-q="${q.id}" data-v="validada" aria-pressed="${S.qFlags[q.id] === 'validada'}">Coincide con mi apunte</button><button class="chip" data-a="qflag" data-q="${q.id}" data-v="no-coincide">No coincide con la cátedra</button></div></div>`).join('')}
${Object.keys(S.qFlags).some(k => S.qFlags[k] === 'no-coincide' && (L.qById(S, k) || {}).unit === id) ? `<p class="small">Hay preguntas ocultas por no coincidir. <button class="chip" data-a="qunhide" data-u="${id}">Mostrar de nuevo</button></p>` : ''}</details>
<button class="btn" data-a="addQuestion" data-u="${id}">Agregar pregunta desde mi apunte</button></section>`;
  };

  function sourceCard(src) {
    return `<div class="src" data-src="${src.id}"><p><strong>${esc(src.name)}</strong> <span class="small muted">${esc(src.kind)}</span> ${levelBadge(src.textStatus === 'confirmada' ? 'confirmado' : src.text ? 'dudosa' : '')}</p>
${src.kind === 'foto' ? `<img class="thumb" data-file="${src.fileKey}" alt="Foto subida: ${esc(src.name)}">` : ''}
${src.text ? `<details><summary>Texto (${src.textStatus === 'confirmada' ? 'confirmado' : 'revisar'})</summary><pre class="srctext">${esc(src.text)}</pre></details>` : ''}
<div class="chips"><button class="chip" data-a="editSource" data-id="${src.id}">${src.text ? 'Revisar texto' : 'Extraer o escribir texto'}</button>${src.fileKey ? `<button class="chip" data-a="openFile" data-id="${src.id}">Abrir</button>` : ''}<button class="chip" data-a="delSource" data-id="${src.id}">Quitar</button></div></div>`;
  }
  function fichaCard(uid, dis) {
    const f = ((S.fichas[uid] || {})[dis]) || {};
    const done = C.diseaseSections.filter(sec => f[sec] && f[sec].text).length;
    return `<details class="ficha"><summary>${esc(dis)} <span class="small muted">${done}/${C.diseaseSections.length}</span></summary>
${C.diseaseSections.map((sec, i) => { const e = f[sec] || {}; return `<div class="fsec"><p><strong>${esc(sec)}</strong> ${e.text ? levelBadge(e.status || 'dudosa') : levelBadge('pendiente')}</p>${e.text ? `<p class="small">${esc(e.text)}</p>` : ''}<button class="chip" data-a="editFicha" data-u="${uid}" data-d="${esc(dis)}" data-i="${i}">${e.text ? 'Editar' : 'Completar'}</button></div>`; }).join('')}</details>`;
  }

  function videoCard(v) {
    const vs = S.videos[v.id] || {};
    const status = vs.status === 'roto' ? badge('roto', 'Informado como roto', '✕') : vs.status === 'verificado' ? badge('ok', 'Verificado por vos', '✓') : v.check === 'meta' ? '<span class="badge b-dud">Título y canal confirmados; disponibilidad sin verificar</span>' : '<span class="badge b-pend">Seleccionado · pendiente de verificar</span>';
    return `<div class="video" id="v-${v.id}"><p><strong>${esc(v.topic)}</strong><br><span class="small">${esc(v.author)}</span></p><p>${status} <span class="badge">Requiere internet</span></p>
${v.metaTitle ? `<p class="small muted">Título publicado: ${esc(v.metaTitle)}</p>` : ''}${vs.title ? `<p class="small muted">Verificado: “${esc(vs.title)}” · ${esc(vs.author || '')}</p>` : ''}
<p class="small"><strong>Qué observar:</strong> ${esc(v.observe)}</p><p class="small"><strong>Cubre:</strong> ${esc(v.covers)}. <strong>Falta completar:</strong> ${esc(v.missing)}</p>
<div class="player" id="pl-${v.id}"></div>
<div class="chips"><button class="chip" data-a="playVideo" data-id="${v.id}">Reproducir aquí</button><a class="chip" href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener" data-a="extVideo" data-id="${v.id}">Abrir en YouTube</a>
<button class="chip" data-a="checkVideo" data-id="${v.id}">Comprobar enlace</button><button class="chip" data-a="videoOk" data-id="${v.id}">Lo vi: coincide</button><button class="chip" data-a="videoBroken" data-id="${v.id}">Informar enlace roto</button>
<button class="chip" data-a="videoQuiz" data-u="${v.unit}">3 preguntas después del video</button></div></div>`;
  }

  // Imagen con rótulos ocultables
  function diagramBlock(key, ctx) {
    const d = C.diagrams[key]; if (!d) return '';
    return `<figure class="diagram" data-dg="${key}" data-ctx="${ctx}"><figcaption><strong>${esc(d.title)}</strong></figcaption>
<div class="svgwrap" role="img" aria-label="${esc(d.alt)}">${d.svg.replace(' role="img"', ' aria-hidden="true" focusable="false"')}</div>
<p class="small notice">Esquema didáctico creado para esta app: no es una imagen anatómica de referencia y está pendiente de revisión experta. Imagen validada con licencia: pendiente (sugerencia: OpenStax Anatomy & Physiology, CC BY 4.0, o Wikimedia Commons con autor y licencia).</p>
<div class="chips"><button class="chip" data-a="dgHide" data-dg="${key}">Ocultar rótulos y responder</button></div><div class="dgquiz" hidden></div></figure>`;
  }

  // =====================================================================
  // SESIÓN
  // =====================================================================
  const STEP_LABELS = { checkin: 'Cómo estás', objetivo: 'Objetivo', recuerdo: 'Recordar algo anterior', diagnostico: 'Evaluación inicial breve', video: 'Video', lectura: 'Lectura e imagen', explicar: 'Explicar sin mirar', practica: 'Preguntas, caso y corrección', cierre: 'Cierre y próximo repaso' };

  function startSession(uid, kind) {
    if (S.active && S.active.unit === uid) return go('#/sesion');
    if (S.active) { return confirmBox('Tenés una sesión sin terminar de ' + unit(S.active.unit).short + '. ¿La dejás guardada y empezás otra?', 'Empezar otra', () => { S.active = null; startSession(uid, kind); }); }
    const u = unit(uid);
    const first = !S.checks.some(c => c.unit === uid) && !S.started[uid];
    let steps;
    if (kind === 'review') steps = ['checkin', 'objetivo', 'explicar', 'practica', 'cierre'];
    else if (kind === 'mini') steps = ['objetivo', 'practica', 'cierre'];
    else steps = ['checkin', 'objetivo', 'recuerdo', first ? 'diagnostico' : null, C.videos.some(v => v.unit === uid) ? 'video' : null, 'lectura', 'explicar', 'practica', 'cierre'].filter(Boolean);
    if (!S.settings.askFeelings) steps = steps.filter(x => x !== 'checkin');
    const recall = kind === 'study' ? L.recallQuestion(S, uid) : null;
    if (!recall) steps = steps.filter(x => x !== 'recuerdo');
    const diag = steps.includes('diagnostico') ? L.pickQuestions(S, uid, 2).filter(q => q.type === 'mc').slice(0, 2) : [];
    if (steps.includes('diagnostico') && !diag.length) steps = steps.filter(x => x !== 'diagnostico');
    const nQ = kind === 'mini' ? 2 : kind === 'review' ? 4 : 4;
    const prac = L.pickQuestions(S, uid, nQ, { needOpen: kind !== 'mini', exclude: diag.map(q => q.id) });
    S.active = { id: L.uid(), unit: uid, kind, steps, step: 0, startedAt: Date.now(), date: L.today(),
      recall: recall ? recall.id : null, diag: diag.map(q => q.id), prac: prac.map(q => q.id), qi: 0, ans: {}, explain: '', explainHits: [],
      timer: { mode: 'focus', min: kind === 'mini' ? 10 : S.settings.focusMin, endsAt: Date.now() + (kind === 'mini' ? 10 : S.settings.focusMin) * 60000 } };
    S.muteUntil = S.active.timer.endsAt;
    save(); resched();
    go('#/sesion');
  }

  routes.sesion = () => {
    const a = S.active; if (!a) { setTimeout(() => go('#/hoy')); return ''; }
    const u = unit(a.unit), step = a.steps[a.step];
    const head = `<div class="sess-head"><button class="btn link" data-a="sessExit">Salir (se guarda)</button><span class="small">Paso ${a.step + 1} de ${a.steps.length}</span></div>
<p class="eyebrow">${esc(u.short)} · ${a.kind === 'review' ? 'Repaso' : a.kind === 'mini' ? 'Sesión mínima' : 'Sesión'}</p><h1>${esc(STEP_LABELS[step])}</h1>
<div class="progress" role="progressbar" aria-label="Avance de la sesión" aria-valuemin="1" aria-valuemax="${a.steps.length}" aria-valuenow="${a.step + 1}"><span style="width:${Math.round(100 * (a.step + 1) / a.steps.length)}%"></span></div>`;
    return head + `<div id="stepbody">${stepBody(step, a, u)}</div>`;
  };
  routes.sesion_after = () => { loadThumbs(); };

  function nextBtn(label) { return `<button class="btn primary big" data-a="stepNext">${esc(label || 'Seguir')}</button>`; }

  function stepBody(step, a, u) {
    switch (step) {
      case 'checkin': {
        const scale = (k, q) => `<fieldset class="scale"><legend>${q}</legend>${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="${k}" value="${n}"><span>${n}</span></label>`).join('')}</fieldset>`;
        return `<p class="muted">Opcional. Sirve para ajustar la sesión, no para diagnosticar nada.</p>
${scale('energy', '¿Cómo está tu energía? (1 baja · 5 alta)')}${scale('focus', '¿Cómo está tu concentración?')}${scale('worry', '¿Cuánta preocupación sentís? (1 poca · 5 mucha)')}
<div class="row"><button class="btn" data-a="checkinSkip">Omitir</button><button class="btn primary" data-a="checkinSave">Guardar y seguir</button></div>`;
      }
      case 'objetivo': {
        const qs = a.prac.map(id => L.qById(S, id)).filter(Boolean);
        const target = qs.length ? qs.map(q => q.concept.replace(/-/g, ' ')).slice(0, 3).join(', ') : 'el material del tema';
        const obj = a.kind === 'review' ? `Explicar sin mirar y responder preguntas de ${u.short}, con otra formulación que la vez anterior.` : a.kind === 'mini' ? `Diez minutos: responder 2 preguntas de ${u.short} y ver la corrección.` : `Al terminar, poder explicar y aplicar: ${target}.`;
        a.objective = obj;
        return `<p class="lead">${esc(obj)}</p>${a.kind === 'mini' ? '<p class="evidence">Hoy alcanza con empezar por diez minutos.</p>' : ''}
${u.missing ? '<p class="notice">Este tema no tiene material todavía. Si conseguiste la hoja, cargala primero en Temas → Material.</p>' : ''}
<p class="small muted">Bloque de foco: ${a.timer.min} min. Podés descansar antes o extenderlo.</p>${nextBtn('Empezar')}`;
      }
      case 'recuerdo': {
        const q = L.qById(S, a.recall);
        return `<p class="muted">Antes de lo nuevo, recuperá algo que ya estudiaste (${esc(unit(q.unit).short)}).</p>${questionCard(q, 'recall')}`;
      }
      case 'diagnostico': {
        const q = L.qById(S, a.diag[a.qi] || a.diag[0]);
        return `<p class="muted">No cuenta para tu desempeño: sirve para ver de dónde partís. Si no sabés, elegí lo que te parezca.</p>${questionCard(q, 'diag')}`;
      }
      case 'video': {
        const vids = C.videos.filter(v => v.unit === a.unit);
        return `<p class="muted">Opcional. Mirar el video no demuestra aprendizaje: después lo comprobamos con preguntas.</p>${vids.map(videoCard).join('')}
<p class="small muted">Si se abre YouTube afuera, al volver la sesión sigue en este paso.</p><div class="row"><button class="btn" data-a="stepNext">Saltar video</button>${nextBtn('Ya lo vi, seguir')}</div>`;
      }
      case 'lectura': {
        const srcs = S.sources.filter(x => x.units.includes(a.unit));
        return `<p class="muted">Leé tu apunte con atención a lo que dice el objetivo. Después vas a explicarlo sin mirar.</p>
${srcs.length ? srcs.map(sourceCard).join('') : `<p class="notice">No cargaste apunte de este tema: usá tu apunte en papel. Para tenerlo acá, subilo en Temas → ${esc(u.short)} → Material.</p>`}
${u.missing ? '' : `<details><summary>Temas del programa (transcripción provisional)</summary><ul class="list">${C.blocks.find(b => b.n === u.block).items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></details>`}
${u.diagram ? diagramBlock(u.diagram, 'sesion') : '<p class="small muted">Sin imagen para este tema todavía.</p>'}${nextBtn('Terminé de leer')}`;
      }
      case 'explicar': {
        const keys = keyPoints(a.unit);
        if (a.explainDone) return `<p class="muted">Compará tu explicación con estos puntos clave (salen del banco complementario):</p>
<ul class="checklist">${keys.map((k, i) => `<li><label><input type="checkbox" data-a="explainHit" data-i="${i}" ${a.explainHits.includes(i) ? 'checked' : ''}> ${esc(k)}</label></li>`).join('')}</ul>
<p class="small muted">Lo que no marcaste es lo que conviene mirar en el apunte. No cuenta como nota.</p>${nextBtn('Seguir a las preguntas')}`;
        return `<p class="lead">Sin mirar el apunte, explicá con tus palabras lo principal del tema.</p>
<textarea id="explainTxt" rows="6" placeholder="Escribí lo que recuerdes…" aria-label="Tu explicación">${esc(a.explain)}</textarea>
${oralTools()}<div class="row"><button class="btn" data-a="explainDone" data-oral="1">Lo dije en voz alta</button><button class="btn primary" data-a="explainDone">Comparar</button></div>`;
      }
      case 'practica': {
        if (!a.prac.length) return `<p class="notice">No hay preguntas disponibles para este tema todavía${u.missing ? ' (falta material)' : ''}. Podés agregar preguntas desde tu apunte en Temas.</p>${nextBtn('Ir al cierre')}`;
        const q = L.qById(S, a.prac[a.qi]);
        return `<p class="small muted">Pregunta ${a.qi + 1} de ${a.prac.length}</p>${questionCard(q, 'prac')}`;
      }
      case 'cierre': return closingBody(a, u);
    }
    return '';
  }

  function keyPoints(uid) {
    const out = [];
    L.allQuestions(S).filter(q => q.unit === uid && q.criteria).forEach(q => q.criteria.forEach(c => { if (out.length < 6 && !out.includes(c)) out.push(c); }));
    return out;
  }
  function oralTools() {
    return `<details class="oral"><summary>Grabarme (opcional)</summary><p class="small">El audio queda solo en esta pantalla para que te escuches; no se guarda ni se envía.</p>
<label class="small"><input type="checkbox" id="recConsent"> Acepto grabar mi voz en este dispositivo</label>
<div class="row"><button class="btn" data-a="recStart">Grabar</button><button class="btn" data-a="recStop" disabled>Detener</button></div><audio id="recAudio" controls hidden></audio></details>`;
  }

  // ---------- Tarjeta de pregunta ----------
  function questionCard(q, ctx) {
    if (!q) return '<p>Pregunta no disponible.</p>';
    const a = ctx === 'quiz' ? QZ : S.active;
    const st = a.ans[q.id] = a.ans[q.id] || {};
    const head = `<div class="q"><p class="qmeta">${levelBadge(qLevel(q))} ${q.critical ? '<span class="badge b-crit">Cuidado crítico</span>' : ''} ${q.type === 'case' ? '<span class="badge">Caso</span>' : ''}</p>
<p class="qprompt">${esc(q.prompt)}</p>`;
    let body = '';
    if (q.type === 'mc') {
      const order = st.order || (st.order = shuffle(q.options.map((_, i) => i)));
      body = `<div class="opts" role="group" aria-label="Opciones">${order.map(i => {
        let cls = ''; if (st.done) cls = i === q.answer ? 'right' : (i === st.choice ? 'wrong' : '');
        return `<button class="opt ${cls}" data-a="mcPick" data-q="${q.id}" data-i="${i}" data-ctx="${ctx}" ${st.done ? 'disabled' : ''}>${esc(q.options[i])}${st.done && i === q.answer ? ' <span class="sr">(correcta)</span> ✓' : ''}${st.done && i === st.choice && i !== q.answer ? ' <span class="sr">(tu respuesta)</span> ✕' : ''}</button>`;
      }).join('')}</div>`;
      if (st.done) body += feedback(q, st, ctx);
    } else {
      if (!st.revealed) {
        body = `<textarea id="ans-${q.id}" rows="5" placeholder="${st.oral ? 'Respondé en voz alta. Si querés, anotá palabras clave.' : 'Escribí tu respuesta…'}" aria-label="Tu respuesta">${esc(st.text || '')}</textarea>
${st.hintShown ? `<p class="hint">Pista: ${esc(q.hint)}</p>` : ''}
<div class="chips">${q.hint && !st.hintShown ? `<button class="chip" data-a="hint" data-q="${q.id}" data-ctx="${ctx}">Ver pista</button>` : ''}<button class="chip" data-a="toggleOral" data-q="${q.id}" data-ctx="${ctx}">${st.oral ? 'Responder por escrito' : 'Responder en voz alta'}</button></div>
${st.oral ? oralTools() : ''}
<div class="row"><button class="btn" data-a="reveal" data-q="${q.id}" data-ctx="${ctx}" data-nose="1">No sé</button><button class="btn primary" data-a="reveal" data-q="${q.id}" data-ctx="${ctx}">Corregir</button></div>`;
      } else if (!st.done) {
        body = `${st.text ? `<div class="mine"><p class="small muted">Tu respuesta</p><p>${esc(st.text)}</p></div>` : st.nose ? '' : '<p class="small muted">Respondiste en voz alta.</p>'}
<div class="expected"><p class="small muted">Respuesta esperada</p><p>${esc(q.expected)}</p></div>
${st.nose ? '' : `<fieldset class="criteria"><legend>Criterios visibles: marcá lo que tu respuesta incluyó</legend>${q.criteria.map((c, i) => `<label><input type="checkbox" name="crit" value="${i}"> ${esc(c)}</label>`).join('')}</fieldset>
${q.critical ? `<fieldset class="criteria crit"><legend>¿Tu respuesta incluyó alguno de estos errores de cuidado?</legend>${q.pitfalls.map((c, i) => `<label><input type="checkbox" name="pit" value="${i}"> ${esc(c)}</label>`).join('')}</fieldset>` : ''}`}
<p class="small muted">Autoevaluación guiada. No hay corrección con IA en esta versión.</p>
<button class="btn primary" data-a="grade" data-q="${q.id}" data-ctx="${ctx}">${st.nose ? 'Entendido, seguir' : 'Confirmar evaluación'}</button>`;
      } else body = `<div class="expected"><p class="small muted">Respuesta esperada</p><p>${esc(q.expected)}</p></div>` + feedback(q, st, ctx);
    }
    return head + body + '</div>';
  }
  function feedback(q, st, ctx) {
    const ok = st.score >= 0.7 && !st.critical;
    const msg = ok ? (st.score === 1 ? 'Bien.' : 'Bastante bien: mirá lo que faltó.') : 'Esta duda nos muestra qué conviene practicar. Vuelve otro día con otra formulación.';
    return `<div class="fb ${ok ? 'ok' : 'no'}" role="status" aria-live="polite"><p><strong>${ok ? '✓' : '△'} ${esc(msg)}</strong>${q.type !== 'mc' ? ` <span class="small">(${Math.round(st.score * 100)} %)</span>` : ''}</p>
${st.critical ? '<p class="notice">Marcaste un error de cuidado: queda señalado hasta que lo resuelvas en otra comprobación.</p>' : ''}
<p>${esc(q.explanation)}</p><p class="small muted">Para validar: ${esc(q.ref)}</p></div>
<button class="btn primary big" data-a="qNext" data-ctx="${ctx}">Seguir</button>`;
  }
  function shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

  function recordAttempt(q, st, ctx) {
    const kind = ctx === 'diag' ? 'diagnostico' : ctx === 'recall' ? 'recuerdo' : ctx === 'quiz' ? QZ.kind : (S.active.kind === 'review' ? 'repaso' : 'sesion');
    const att = { id: L.uid(), qid: q.id, unit: q.unit, ts: Date.now(), date: L.today(), kind, score: st.score, open: L.isOpen(q), hint: !!st.hintShown, critical: !!st.critical, counted: ctx !== 'diag', oral: !!st.oral };
    S.attempts.push(att);
    if (ctx !== 'diag') L.registerAttemptForRetry(S, q, att);
    return att;
  }

  function closingBody(a, u) {
    if (!a.closed) {
      const atts = S.attempts.filter(x => a.attemptIds && a.attemptIds.includes(x.id) && x.unit === a.unit && x.counted);
      const res = atts.length ? L.recordCheck(S, a.unit, a.kind, atts) : null;
      if (!S.started[a.unit] && a.kind !== 'mini') S.started[a.unit] = a.date;
      if (a.kind === 'mini' && !S.started[a.unit]) S.started[a.unit] = a.date;
      S.sessions.push({ id: a.id, unit: a.unit, kind: a.kind, start: a.startedAt, end: Date.now(), minutes: Math.round((Date.now() - a.startedAt) / 60000) });
      a.closed = true; a.result = res ? { pct: Math.round(res.check.pct * 100), n: res.check.n, next: res.rev.next, adjusted: res.rev.adjusted } : null;
      if (!res && !S.reviews[a.unit]) L.scheduleNext(S, a.unit, 0.5);
      save(); resched();
    }
    const r = a.result, rev = S.reviews[a.unit];
    const ev = L.evidenceMessages(S);
    return `${r ? `<p class="lead">Respondiste ${r.n} preguntas con ${r.pct} % de aciertos según la corrección.</p>` : '<p class="lead">Sesión registrada.</p>'}
<p>Próximo repaso de ${esc(u.short)}: <strong>${rev && rev.next ? esc(L.fmtDate(rev.next, { weekday: 'long', day: 'numeric', month: 'numeric' })) : 'sin fecha (muy cerca del examen)'}</strong>.</p>
<p class="small muted">Intervalos 1 · 3 · 7 días como regla inicial de diseño, ajustados a tu resultado${rev && rev.adjusted ? ' y acortados por la cercanía del examen' : ''}.</p>
${ev.length ? `<p class="evidence">${esc(ev[ev.length - 1])}</p>` : ''}
<fieldset class="scale"><legend>¿Qué tan capaz te sentís de explicarlo sin mirar? (opcional)</legend>${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="capable" value="${n}"><span>${n}</span></label>`).join('')}</fieldset>
<fieldset class="chips-fs"><legend>¿Qué te cuesta más? (opcional)</legend>${['entender', 'recordar', 'diferenciar', 'aplicar'].map(h => `<label class="chip"><input type="radio" name="hardest" value="${h}"> ${h}</label>`).join('')}</fieldset>
<button class="btn primary big" data-a="sessFinish">Terminar</button>`;
  }

  // ---------- Temporizador de foco ----------
  let tick = null;
  function updateTimerPill() {
    const pill = $('#timer'); const a = S && S.active;
    if (!a || !a.timer || a.closed) { pill.hidden = true; return; }
    pill.hidden = false;
    const ms = Math.max(0, a.timer.endsAt - Date.now());
    const m = Math.floor(ms / 60000), s = Math.floor(ms % 60000 / 1000);
    pill.textContent = (a.timer.mode === 'focus' ? 'Foco ' : 'Descanso ') + m + ':' + String(s).padStart(2, '0');
    pill.className = 'timer ' + a.timer.mode;
    if (ms === 0 && !a.timer.notified) { a.timer.notified = true; save(); timerEnded(); }
  }
  function timerEnded() {
    const a = S.active;
    if (a.timer.mode === 'break') { $('#breakOverlay').hidden = true; startFocus(S.settings.focusMin); toast('Volvemos. Retomemos con una tarea pequeña.'); return; }
    const typing = document.activeElement && document.activeElement.tagName === 'TEXTAREA';
    const banner = $('#timeBanner');
    banner.innerHTML = `<p>${typing ? 'Terminó el bloque de foco. Terminá esta respuesta con calma y después descansá.' : 'Terminó el bloque de foco.'}</p>
<div class="row"><button class="btn" data-a="extend">+5 min</button><button class="btn primary" data-a="takeBreak">Descansar ${S.settings.breakMin} min</button></div>`;
    banner.hidden = false;
  }
  function startFocus(min) { const a = S.active; if (!a) return; a.timer = { mode: 'focus', min, endsAt: Date.now() + min * 60000 }; S.muteUntil = a.timer.endsAt; save(); resched(); }
  function startBreak() {
    const a = S.active; if (!a) return;
    a.timer = { mode: 'break', min: S.settings.breakMin, endsAt: Date.now() + S.settings.breakMin * 60000 }; save();
    $('#timeBanner').hidden = true;
    const ideas = ['Levantate y caminá un poco.', 'Mirá algo lejano por la ventana unos segundos.', 'Estirá cuello y hombros.', 'Tomá agua.'];
    $('#breakOverlay').innerHTML = `<div class="break-box"><h2>Descanso</h2><p>${ideas.map(esc).join('<br>')}</p><p class="small">El temporizador ayuda a organizar el esfuerzo; el aprendizaje depende de comprender, recuperar, corregir y repasar.</p><button class="btn primary big" data-a="endBreak">Volver antes</button></div>`;
    $('#breakOverlay').hidden = false;
  }

  // =====================================================================
  // QUIZ (simulacro y preguntas de video)
  // =====================================================================
  let QZ = null;
  routes.simulacro = () => {
    const studied = Object.keys(S.started);
    const sims = S.sessions.filter(x => x.kind === 'simulacro-escrito' || x.kind === 'simulacro-oral');
    return `<h1>Simulacro</h1><p class="muted">Una prueba mezclada para ver qué afianzar. Los resultados se suman a cada tema.</p>
<section class="card"><fieldset class="chips-fs"><legend>Modalidad</legend><label class="chip"><input type="radio" name="simMod" value="escrito" checked> Escrita</label><label class="chip"><input type="radio" name="simMod" value="oral" ${S.profile.modality === 'oral' ? 'checked' : ''}> Oral</label></fieldset>
<fieldset class="chips-fs"><legend>Temas</legend><label class="chip"><input type="radio" name="simScope" value="studied" ${studied.length ? 'checked' : ''}> Trabajados (${studied.length})</label><label class="chip"><input type="radio" name="simScope" value="all" ${studied.length ? '' : 'checked'}> Todos</label></fieldset>
<label>Cantidad de preguntas<select id="simN"><option>8</option><option selected>12</option><option>20</option></select></label>
<button class="btn primary big" data-a="simStart">Empezar simulacro</button></section>
${sims.length ? `<section class="card"><h2 class="h3">Anteriores</h2><ul class="list">${sims.slice(-5).reverse().map(x => `<li>${esc(L.fmtDay(L.ymd(new Date(x.start))))} · ${esc(x.kind.replace('simulacro-', ''))} · ${x.pct != null ? x.pct + ' %' : ''}</li>`).join('')}</ul></section>` : ''}
<p class="small muted">Oral: respondé en voz alta y evaluate con la rúbrica. Grabarte es opcional y el audio no se guarda.</p>`;
  };
  function startQuiz(qs, kind, title) { QZ = { kind, title, qs: qs.map(q => q.id), qi: 0, ans: {}, startedAt: Date.now(), oral: kind === 'simulacro-oral' }; if (QZ.oral) qs.forEach(q => QZ.ans[q.id] = { oral: true }); go('#/quiz'); }
  routes.quiz = () => {
    if (!QZ) { setTimeout(() => go('#/hoy')); return ''; }
    if (QZ.qi >= QZ.qs.length) return quizResults();
    const q = L.qById(S, QZ.qs[QZ.qi]);
    return `<div class="sess-head"><button class="btn link" data-a="quizExit">Salir</button><span class="small">${QZ.qi + 1} de ${QZ.qs.length}</span></div>
<p class="eyebrow">${esc(QZ.title)} · ${esc(unit(q.unit).short)}</p><h1 class="sr">Pregunta ${QZ.qi + 1}</h1>${questionCard(q, 'quiz')}`;
  };
  function quizResults() {
    if (!QZ.closed) {
      const atts = S.attempts.filter(x => (QZ.attemptIds || []).includes(x.id));
      const byU = {}; atts.forEach(x => (byU[x.unit] = byU[x.unit] || []).push(x));
      QZ.byUnit = {};
      for (const u in byU) { QZ.byUnit[u] = Math.round(100 * byU[u].reduce((s, x) => s + x.score, 0) / byU[u].length); if (QZ.kind.startsWith('simulacro') && byU[u].length >= 2) L.recordCheck(S, u, 'simulacro', byU[u]); }
      const pct = atts.length ? Math.round(100 * atts.reduce((s, x) => s + x.score, 0) / atts.length) : null;
      if (QZ.kind.startsWith('simulacro')) S.sessions.push({ id: L.uid(), unit: null, kind: QZ.kind, start: QZ.startedAt, end: Date.now(), pct });
      QZ.pct = pct; QZ.closed = true; save(); resched();
    }
    return `<h1>Resultado</h1><p class="lead">${QZ.pct != null ? QZ.pct + ' % según la corrección.' : ''}</p>
<ul class="list">${Object.keys(QZ.byUnit).map(u => `<li>${esc(unit(u).short)}: ${QZ.byUnit[u]} % ${QZ.byUnit[u] < 70 ? '<span class="badge b-refuerzo">△ conviene repasar</span>' : ''}</li>`).join('')}</ul>
<p class="small muted">Es una muestra de preguntas complementarias: no predice el resultado del examen.</p>
<button class="btn primary big" data-a="quizDone">Volver</button>`;
  }

  // =====================================================================
  // PROGRESO
  // =====================================================================
  routes.progreso = () => {
    const units = C.units;
    const covered = units.filter(u => S.started[u.id]).length;
    const cons = units.filter(u => L.unitStatus(S, u.id).code === 'consolidado').length;
    const refu = units.filter(u => L.unitStatus(S, u.id).code === 'refuerzo').length;
    const errs = recurringErrors();
    const opens = S.attempts.filter(x => x.open && x.counted).slice(-15).reverse();
    return `<h1>Progreso</h1>
<p class="small muted">Se muestran por separado lo que estudiaste y lo que demostraste recuperar. No hay un porcentaje de “preparación para aprobar”.</p>
<section class="card"><h2 class="h3">Cobertura del programa</h2><p>${covered} de ${units.length} temas trabajados al menos una vez.</p><div class="bar"><span style="width:${100 * covered / units.length}%"></span></div></section>
<section class="card"><h2 class="h3">Recuperación demostrada</h2><p>${cons} ${cons === 1 ? 'tema consolidado' : 'temas consolidados'} provisionalmente · ${refu} con refuerzo pendiente.</p><div class="bar alt"><span style="width:${100 * cons / units.length}%"></span></div>
<p class="small muted">Regla operativa: ≥${S.settings.threshold} % en dos comprobaciones de días distintos, con una respuesta abierta o caso y sin errores críticos pendientes. No garantiza competencia ni aprobación.</p></section>
<section class="card"><h2 class="h3">Por tema</h2>${units.map(u => { const p = L.performance(S, u.id), c = L.confidence(S, u.id), r = S.reviews[u.id], cal = L.calibration(S, u.id);
      return `<div class="prow"><p><a href="#/tema/${u.id}"><strong>${esc(u.short)}</strong></a> ${statusBadge(u.id)}</p>
<p class="small">Desempeño observado: ${p ? p.pct + ' %' : '—'} · Confianza percibida: ${c ? c.capable + '/5' : '—'}<br>Último repaso: ${r && r.last ? esc(L.fmtDay(r.last)) : '—'} · Próximo: ${r && r.next ? esc(L.fmtDay(r.next)) : '—'}</p>${cal ? `<p class="evidence small">${esc(cal.text)}</p>` : ''}</div>`; }).join('')}</section>
<section class="card"><h2 class="h3">Errores recurrentes</h2>${errs.length ? `<ul class="list">${errs.map(e => `<li>${esc(unit(e.unit).short)}: ${esc(e.concept.replace(/-/g, ' '))} (${e.n} ${e.n === 1 ? 'vez' : 'veces'})${e.pending ? ' · vuelve ' + esc(L.fmtDay(e.pending)) : ''}</li>`).join('')}</ul>` : '<p class="muted small">Sin errores repetidos por ahora.</p>'}</section>
<section class="card"><h2 class="h3">Revisar correcciones</h2><p class="small muted">Si te evaluaste mal una respuesta abierta, podés corregirla.</p>
${opens.length ? opens.map(x => { const q = L.qById(S, x.qid); return q ? `<div class="qrow"><p class="small">${esc(q.prompt)}</p><label class="small">Puntaje <select data-a="fixScore" data-id="${x.id}">${[0, 0.25, 0.5, 0.75, 1].map(v => `<option value="${v}" ${Math.abs(x.score - v) < 0.13 ? 'selected' : ''}>${v * 100} %</option>`).join('')}</select></label>${q.critical ? `<label class="small"><input type="checkbox" data-a="fixCrit" data-id="${x.id}" ${x.critical ? 'checked' : ''}> Error de cuidado</label>` : ''}</div>` : ''; }).join('') : '<p class="muted small">Todavía no hay respuestas abiertas.</p>'}</section>
<section class="card"><h2 class="h3">Cómo te sentiste</h2>${S.checkins.length ? `<ul class="list small">${S.checkins.slice(-7).reverse().map(c => `<li>${esc(L.fmtDay(c.date))}: energía ${c.energy || '—'} · concentración ${c.focus || '—'} · preocupación ${c.worry || '—'}</li>`).join('')}</ul>` : '<p class="muted small">Sin registros.</p>'}
<button class="btn" data-a="delCheckins">Borrar registros de sensaciones</button></section>`;
  };
  function recurringErrors() {
    const m = {};
    S.attempts.filter(x => x.counted && (x.score < 0.7 || x.critical)).forEach(x => { const q = L.qById(S, x.qid); if (!q) return; const k = q.concept; m[k] = m[k] || { concept: k, unit: q.unit, n: 0 }; m[k].n++; });
    S.retry.filter(r => !r.resolved).forEach(r => { if (m[r.concept]) m[r.concept].pending = r.notBefore; });
    return Object.values(m).filter(e => e.n >= 2 || e.pending).sort((a, b) => b.n - a.n);
  }

  // =====================================================================
  // AJUSTES
  // =====================================================================
  routes.ajustes = sub => {
    if (sub === 'notif') return notifScreen();
    if (sub === 'ciencia') return scienceScreen();
    if (sub === 'plan') return planScreen();
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return `<h1>Ajustes</h1>
<section class="card"><h2 class="h3">Perfil</h2>
<label>Nombre preferido<input data-bind="profile.name" value="${esc(S.profile.name)}"></label>
<label>Conocimientos previos<input data-bind="profile.prior" value="${esc(S.profile.prior)}" placeholder="Ej.: cursé fisiología, me cuesta respiratorio"></label>
<label>Modalidad del examen<select data-bind="profile.modality">${['desconocido', 'oral', 'escrito', 'práctico'].map(o => `<option ${S.profile.modality === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label></section>
<section class="card"><h2 class="h3">Fechas y plan</h2>
<label>Inicio<input type="date" data-bind="dates.start" value="${S.dates.start}"></label>
<label>Examen<input type="date" data-bind="dates.exam" value="${S.dates.exam}"></label>
<p class="small muted">Zona horaria del dispositivo: ${esc(tz)}${tz !== 'America/Argentina/Buenos_Aires' && tz !== 'America/Buenos_Aires' ? ' · distinta de America/Argentina/Buenos_Aires: revisá la hora del teléfono.' : ''}</p>
<a class="btn" href="#/ajustes/plan">Ver y editar plan · disponibilidad</a></section>
<section class="card"><h2 class="h3">Foco y descansos</h2>
<label>Bloque de foco<select data-bind="settings.focusMin" data-num="1">${[15, 25, 40].map(v => `<option value="${v}" ${S.settings.focusMin === v ? 'selected' : ''}>${v} min</option>`).join('')}</select></label>
<label>Descanso<select data-bind="settings.breakMin" data-num="1">${[5, 10].map(v => `<option value="${v}" ${S.settings.breakMin === v ? 'selected' : ''}>${v} min</option>`).join('')}</select></label>
<label class="inline"><input type="checkbox" data-bind="settings.askFeelings" ${S.settings.askFeelings ? 'checked' : ''}> Preguntar cómo me siento antes de cada sesión</label>
<p class="small muted">La app silencia sus propios recordatorios durante el foco. No puede bloquear otras aplicaciones.</p></section>
<section class="card"><h2 class="h3">Repasos y consolidación</h2>
<label>Intervalos (días, separados por coma)<input data-bind="settings.intervals" data-list="1" value="${S.settings.intervals.join(', ')}" inputmode="numeric"></label>
<label>Umbral de consolidación provisional (%)<input type="number" min="50" max="100" data-bind="settings.threshold" data-num="1" value="${S.settings.threshold}"></label>
<p class="small muted">Reglas iniciales de diseño, editables. No son fórmulas óptimas ni garantías.</p></section>
<section class="card"><h2 class="h3">Recordatorios</h2><p class="small">${S.settings.notif.enabled ? 'Activados' : 'Desactivados'} · ${P.N.isNative() ? 'notificaciones del sistema (Android)' : 'versión web: solo con la página abierta'}</p><a class="btn" href="#/ajustes/notif">Configurar recordatorios</a></section>
<section class="card"><h2 class="h3">Privacidad y datos</h2>
<p class="small">Todo se guarda solo en este dispositivo. No hay envío a servicios de IA: la corrección abierta es autoevaluación guiada.</p>
<div class="row wrap"><button class="btn" data-a="export">Exportar copia</button><label class="btn file">Importar copia<input type="file" accept="application/json,.json" data-a="import" hidden></label><button class="btn" data-a="importPaste">Importar pegando texto</button></div>
<div class="row wrap"><button class="btn" data-a="delCheckins">Borrar sensaciones</button><button class="btn danger" data-a="wipe">Borrar todos los datos</button></div></section>
<section class="card"><h2 class="h3">Contenido y validación</h2>
<p class="small">${levelBadge('transcripcion')} Programa: transcripción provisional.<br>${levelBadge('complementario')} Preguntas: ${C.questions.length} complementarias, escritas para la app.<br>${levelBadge('pendiente')} Hoja faltante y resto del bloque digestivo.<br>Videos: preseleccionados, sin verificación integral.<br>Esquemas: propios, pendientes de revisión experta.</p>
<a class="btn" href="#/ajustes/ciencia">Base científica y decisiones de diseño</a></section>
<p class="small muted center">Paso a Paso · Enfermería · v1.0</p>`;
  };

  function planScreen() {
    const t = L.today(), cap = L.capacityReport(S);
    return `<p><a href="#/ajustes">← Ajustes</a></p><h1>Plan y disponibilidad</h1>
<label>Horas efectivas por día (predeterminado)<input type="number" min="0" max="14" step="0.5" data-bind="availability.defaultHours" data-num="1" value="${S.availability.defaultHours}"></label>
<p class="${cap.ok ? 'small muted' : 'notice'}">Necesario estimado: ~${hoursText(cap.need)} · disponible: ~${hoursText(cap.have)}. ${cap.ok ? 'Alcanza con margen razonable.' : 'No alcanza para toda la cobertura prevista. Opciones: subir horas en días puntuales, usar versiones mínimas en temas que ya conocés, o priorizar temas con más peso en el examen.'}</p>
<p class="small muted">Las duraciones son estimaciones de diseño para repartir la carga, no tiempos reales.</p>
<button class="btn" data-a="recalc">Recalcular desde ${esc(L.fmtDay(t > S.dates.start ? t : S.dates.start))}</button>
${S.plan.map(p => { const over = L.minutesPlanned(S, p.date) > L.hoursFor(S, p.date) * 60; return `<section class="card ${p.date === t ? 'today' : ''} ${p.date < t ? 'past' : ''}"><h2 class="h3">${esc(L.fmtDate(p.date, { weekday: 'long', day: 'numeric', month: 'numeric' }))}</h2>
<p class="small">${esc(kindLabel(p.kind))}</p>
<ul class="list">${p.units.map(u => `<li>${esc(unit(u).short)} ${statusBadge(u)} <select aria-label="Mover ${esc(unit(u).short)}" data-a="moveTo" data-u="${u}" data-from="${p.date}"><option value="">Mover a…</option>${S.plan.filter(x => x.date >= t && x.date !== p.date).map(x => `<option value="${x.date}">${esc(L.fmtDate(x.date))}</option>`).join('')}</select></li>`).join('')}</ul>
<label class="inline small">Horas este día <input type="number" min="0" max="14" step="0.5" data-a="dayHours" data-d="${p.date}" value="${L.hoursFor(S, p.date)}" style="width:5em"></label>
${over ? '<p class="small notice">Este día supera tu disponibilidad.</p>' : ''}</section>`; }).join('')}`;
  }

  function notifScreen() {
    const n = S.settings.notif, native = P.N.isNative();
    const dn = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    return `<p><a href="#/ajustes">← Ajustes</a></p><h1>Recordatorios</h1>
${native ? '' : `<p class="notice">Estás en la versión web. Desde acá solo hay avisos mientras la página está abierta. Las notificaciones con la app cerrada funcionan en la app de Android (notificaciones locales programadas). No se implementó Web Push porque requiere un servidor propio.</p>`}
<section class="card" id="nstatus" aria-live="polite"><p class="muted">Consultando estado…</p></section>
<section class="card"><label class="inline"><input type="checkbox" id="nEnabled" ${n.enabled ? 'checked' : ''}> Activar recordatorios</label>
<p class="small muted">Al activarlos se pide el permiso del sistema.</p>
<label>Máximo por día<select id="nMax">${[1, 2, 3, 4].map(v => `<option ${n.max === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
<label>Primer horario (inicio de sesión)<input type="time" id="nT0" value="${n.times[0] || ''}"></label>
<label>Segundo horario (repasos pendientes)<input type="time" id="nT1" value="${n.times[1] || ''}"></label>
<fieldset class="chips-fs"><legend>Días</legend>${dn.map((d, i) => `<label class="chip"><input type="checkbox" name="nDay" value="${i}" ${n.days.includes(i) ? 'checked' : ''}> ${d}</label>`).join('')}</fieldset>
<label>Sin alertas desde<input type="time" id="nQF" value="${n.quietFrom}"></label><label>hasta<input type="time" id="nQT" value="${n.quietTo}"></label>
<div class="row wrap"><button class="btn primary" data-a="nSave">Guardar y reprogramar</button><button class="btn" data-a="nTest">Probar notificación</button>${native ? '<button class="btn" data-a="nExact">Alarmas exactas</button>' : ''}</div></section>
<section class="card"><h2 class="h3">Cómo comprobar que funcionan con la app cerrada</h2><ol class="small"><li>Tocá “Probar notificación”.</li><li>Cerrá la app deslizándola fuera de recientes (no la fuerces a detenerse desde Ajustes de Android).</li><li>A los 15 s debería aparecer con los botones Empezar / Posponer / Descartar.</li><li>Si no llega: revisá el permiso, el ahorro de batería de la app (“Sin restricciones”) y las alarmas exactas.</li></ol>
<p class="small muted">Al cambiar fechas o el plan, los recordatorios viejos se cancelan y se programan los nuevos. “Posponer” abre la app un instante para reprogramar.</p></section>`;
  }
  async function fillNotifStatus() {
    const box = $('#nstatus'); if (!box) return;
    const st = await P.N.status();
    const perm = { granted: 'Concedido ✓', denied: st.platform === 'android' ? 'Denegado ✕ (activalo en Ajustes de Android › Apps › Paso a Paso › Notificaciones)' : 'Denegado o no disponible en este navegador', prompt: 'Sin pedir todavía', 'prompt-with-rationale': 'Sin pedir todavía', 'no-soportado': 'No soportado' }[st.permission] || st.permission;
    const upcoming = (st.pending || []).filter(p => p.schedule && p.schedule.at).sort((a, b) => new Date(a.schedule.at) - new Date(b.schedule.at)).slice(0, 5);
    box.innerHTML = `<h2 class="h3">Estado real</h2><dl class="kv"><dt>Plataforma</dt><dd>${st.platform === 'android' ? 'App Android' : 'Navegador'}</dd><dt>Permiso</dt><dd>${esc(perm)}</dd>
${st.exact ? `<dt>Alarmas exactas</dt><dd>${st.exact === 'granted' ? 'Permitidas ✓' : 'No permitidas: pueden llegar con algunos minutos de demora'}</dd>` : ''}
<dt>Programados</dt><dd>${(st.pending || []).length}</dd></dl>
${upcoming.length ? `<ul class="list small">${upcoming.map(p => `<li>${esc(new Date(p.schedule.at).toLocaleString('es-AR', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }))} · ${esc(p.title)}</li>`).join('')}</ul>` : ''}`;
  }
  routes.ajustes_after = sub => { if (sub === 'notif') fillNotifStatus(); };

  function scienceScreen() {
    return `<p><a href="#/ajustes">← Ajustes</a></p><h1>Base científica</h1>
<p>La app se apoya en estrategias con evidencia general (recuperar de memoria, espaciar repasos, alternar temas parecidos). <strong>Ningún estudio demuestra la eficacia de esta app en particular.</strong></p>
${C.science.map(s => `<section class="card"><h2 class="h3">${esc(s.claim)}</h2><p class="small"><span class="badge">${esc(s.status)}</span></p><p class="small">${esc(s.cite)}</p><p>${esc(s.says)}</p><p class="small muted"><strong>Límites:</strong> ${esc(s.limits)}</p><a class="small" href="${esc(s.url)}" target="_blank" rel="noopener">Abrir fuente</a></section>`).join('')}
<section class="card"><h2 class="h3">Decisiones de diseño (no son evidencia)</h2><ul class="list">${C.designDecisions.map(d => `<li>${esc(d)}</li>`).join('')}</ul></section>`;
  }

  // =====================================================================
  // ACCIONES
  // =====================================================================
  const A = {};
  A.modalClose = closeModal;
  A.startTask = () => {
    const t = L.nextTask(S);
    if (t.type === 'resume') return go('#/sesion');
    if (t.type === 'simulacro') return go('#/simulacro');
    if (t.type === 'review') return startSession(t.unit, 'review');
    if (t.type === 'study' || t.type === 'missed') return startSession(t.unit, t.mini ? 'mini' : 'study');
    if (t.type === 'light' || t.type === 'free') { const due = L.dueReviews(S); const pool = (due.length ? due : Object.keys(S.started)); if (pool.length) return startSession(pool[0], 'review'); return go('#/temas'); }
  };
  A.startMini = el => startSession(el.dataset.u, 'mini');
  A.startStudy = el => startSession(el.dataset.u, 'study');
  A.startReview = el => startSession(el.dataset.u, 'review');
  A.move = el => { const d = L.movePending(S, el.dataset.u, el.dataset.how); save(); resched(); toast('Movido a ' + L.fmtDay(d) + '.'); render(); };
  A.welcomeSave = () => { S.profile.name = $('#wName').value.trim(); S.profile.prior = $('#wPrior').value; S.profile.modality = $('#wMod').value; const h = parseFloat($('#wHours').value); if (h > 0) S.availability.defaultHours = h; S.profile.onboarded = true; save(); resched(); render(); };
  A.welcomeSkip = () => { S.profile.onboarded = true; save(); render(); };

  // sesión
  A.stepNext = () => { const a = S.active; if (a.step < a.steps.length - 1) { a.step++; a.qi = 0; save(); render(); } };
  A.sessExit = () => { save(); toast('Sesión guardada. La retomás desde Hoy.'); go('#/hoy'); };
  A.checkinSkip = () => A.stepNext();
  A.checkinSave = () => {
    const v = k => { const r = document.querySelector(`input[name=${k}]:checked`); return r ? +r.value : null; };
    const c = { ts: Date.now(), date: L.today(), energy: v('energy'), focus: v('focus'), worry: v('worry') };
    if (c.energy || c.focus || c.worry) S.checkins.push(c);
    S.active.checkin = c; save();
    if (c.energy && c.energy <= 2 && S.active.kind === 'study') {
      modal(`<p>Con poca energía, una sesión mínima de 10 minutos también suma.</p><div class="row"><button class="btn" id="keep">Seguir con la sesión completa</button><button class="btn primary" id="mini">Hacer 10 minutos</button></div>`);
      $('#keep').onclick = () => { closeModal(); A.stepNext(); };
      $('#mini').onclick = () => { closeModal(); const u = S.active.unit; S.active = null; startSession(u, 'mini'); };
      return;
    }
    A.stepNext();
  };
  A.explainDone = el => { const tx = $('#explainTxt'); S.active.explain = tx ? tx.value : ''; S.active.explainOral = !!el.dataset.oral; S.active.explainDone = true; save(); render(); };
  A.explainHit = el => { const a = S.active, i = +el.dataset.i; a.explainHits = el.checked ? a.explainHits.concat(i) : a.explainHits.filter(x => x !== i); save(); };

  const ctxState = ctx => ctx === 'quiz' ? QZ : S.active;
  A.mcPick = el => {
    const q = L.qById(S, el.dataset.q), ctx = el.dataset.ctx, a = ctxState(ctx);
    const st = a.ans[q.id] = a.ans[q.id] || {};
    st.choice = +el.dataset.i; st.done = true; st.score = st.choice === q.answer ? 1 : 0; st.critical = !!(q.critical && st.score === 0);
    const att = recordAttempt(q, st, ctx); a.attemptIds = (a.attemptIds || []).concat(att.id);
    save(); rerenderStep(ctx);
  };
  A.hint = el => { const a = ctxState(el.dataset.ctx); const st = a.ans[el.dataset.q] = a.ans[el.dataset.q] || {}; keepText(el.dataset.q, st); st.hintShown = true; save(); rerenderStep(el.dataset.ctx); };
  A.toggleOral = el => { const a = ctxState(el.dataset.ctx); const st = a.ans[el.dataset.q] = a.ans[el.dataset.q] || {}; keepText(el.dataset.q, st); st.oral = !st.oral; save(); rerenderStep(el.dataset.ctx); };
  function keepText(qid, st) { const t = $('#ans-' + CSS.escape(qid)); if (t) st.text = t.value; }
  A.reveal = el => {
    const a = ctxState(el.dataset.ctx); const st = a.ans[el.dataset.q] = a.ans[el.dataset.q] || {};
    keepText(el.dataset.q, st);
    if (!el.dataset.nose && !st.oral && !(st.text || '').trim()) { toast('Escribí algo, respondé en voz alta o tocá “No sé”.'); return; }
    st.revealed = true; st.nose = !!el.dataset.nose; save(); rerenderStep(el.dataset.ctx);
  };
  A.grade = el => {
    const q = L.qById(S, el.dataset.q), ctx = el.dataset.ctx, a = ctxState(ctx), st = a.ans[q.id];
    if (st.nose) { st.score = 0; st.critical = false; }
    else {
      const met = document.querySelectorAll('input[name=crit]:checked').length;
      st.score = Math.round(100 * met / q.criteria.length) / 100;
      st.critical = document.querySelectorAll('input[name=pit]:checked').length > 0;
    }
    if (st.hintShown && st.score > 0.8) st.score = 0.8; // con pista no cuenta como dominio pleno
    st.done = true;
    const att = recordAttempt(q, st, ctx); a.attemptIds = (a.attemptIds || []).concat(att.id);
    save(); rerenderStep(ctx);
  };
  A.qNext = el => {
    const ctx = el.dataset.ctx;
    if (ctx === 'quiz') { QZ.qi++; return render(); }
    const a = S.active, step = a.steps[a.step];
    if (step === 'diagnostico' && a.qi < a.diag.length - 1) { a.qi++; save(); return render(); }
    if (step === 'practica' && a.qi < a.prac.length - 1) { a.qi++; save(); return render(); }
    A.stepNext();
  };
  function rerenderStep(ctx) { if (ctx === 'quiz') return render(); const a = S.active; $('#stepbody').innerHTML = stepBody(a.steps[a.step], a, unit(a.unit)); const f = $('#stepbody .fb, #stepbody .expected'); if (f) f.scrollIntoView({ block: 'nearest' }); }
  A.sessFinish = () => {
    const a = S.active;
    const cap = document.querySelector('input[name=capable]:checked'), hard = document.querySelector('input[name=hardest]:checked');
    if (cap || hard) S.selfAssess.push({ date: L.today(), unit: a.unit, capable: cap ? +cap.value : null, hardest: hard ? hard.value : null });
    S.active = null; S.muteUntil = null; save(); resched();
    $('#timeBanner').hidden = true; $('#breakOverlay').hidden = true;
    toast('Sesión terminada. Retomemos con una tarea pequeña cuando quieras.');
    go('#/hoy');
  };
  A.extend = () => { const a = S.active; a.timer.endsAt = Date.now() + 5 * 60000; a.timer.notified = false; S.muteUntil = a.timer.endsAt; $('#timeBanner').hidden = true; save(); resched(); };
  A.takeBreak = () => startBreak();
  A.endBreak = () => { $('#breakOverlay').hidden = true; startFocus(S.settings.focusMin); };

  // grabación opcional
  let rec = null, recChunks = [];
  A.recStart = async el => {
    const box = el.closest('.oral'); if (!box.querySelector('#recConsent').checked) { toast('Primero marcá el consentimiento para grabar.'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      rec = new MediaRecorder(stream); recChunks = [];
      rec.ondataavailable = e => recChunks.push(e.data);
      rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); const au = box.querySelector('#recAudio'); if (au.src) URL.revokeObjectURL(au.src); au.src = URL.createObjectURL(new Blob(recChunks)); au.hidden = false; };
      rec.start(); el.disabled = true; box.querySelector('[data-a=recStop]').disabled = false;
    } catch (e) { toast('No se pudo acceder al micrófono. Podés explicarlo en voz alta igual.'); }
  };
  A.recStop = el => { if (rec && rec.state !== 'inactive') rec.stop(); el.disabled = true; el.closest('.oral').querySelector('[data-a=recStart]').disabled = false; };

  // videos
  A.playVideo = el => { const id = el.dataset.id; const box = document.getElementById('pl-' + id); if (!navigator.onLine) { toast('Sin conexión: YouTube requiere internet.'); return; } box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}" title="Video de YouTube" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" loading="lazy"></iframe><p class="small muted">Si no se reproduce acá, usá “Abrir en YouTube”.</p>`; };
  A.extVideo = () => { save(); /* el enlace abre afuera; la sesión queda guardada en este paso */ return 'default'; };
  A.videoOk = el => { S.videos[el.dataset.id] = Object.assign(S.videos[el.dataset.id] || {}, { status: 'verificado', checkedAt: Date.now() }); save(); toast('Marcado como verificado por vos.'); render(); };
  A.videoBroken = el => { S.videos[el.dataset.id] = Object.assign(S.videos[el.dataset.id] || {}, { status: 'roto', checkedAt: Date.now() }); save(); toast('Informado. Queda marcado como enlace roto.'); render(); };
  A.checkVideo = async el => {
    const id = el.dataset.id;
    try {
      const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id));
      if (r.status === 404 || r.status === 401 || r.status === 400) { S.videos[id] = Object.assign(S.videos[id] || {}, { status: 'roto', checkedAt: Date.now() }); save(); toast('YouTube no encuentra el video o no permite verlo.'); return render(); }
      const j = await r.json();
      S.videos[id] = Object.assign(S.videos[id] || {}, { title: j.title, author: j.author_name, onlineAt: Date.now() }); save();
      toast('Disponible. Revisá que título y autor coincidan.'); render();
    } catch (e) { toast('No se pudo comprobar automáticamente (sin conexión o bloqueado). Abrilo en YouTube para verificar.'); }
  };
  A.videoQuiz = el => { const qs = L.pickQuestions(S, el.dataset.u, 3); if (!qs.length) return toast('No hay preguntas para este tema.'); startQuiz(qs, 'video', 'Después del video'); };

  // diagramas
  A.dgHide = el => {
    const fig = el.closest('.diagram'), key = fig.dataset.dg, d = C.diagrams[key];
    fig.classList.add('hidden-labels');
    const box = fig.querySelector('.dgquiz'); box.hidden = false;
    box.innerHTML = `<p class="small">¿Qué estructura o proceso indica cada número?</p>${d.labels.map((l, i) => `<label>${i + 1}<input data-n="${i}" autocomplete="off"></label>`).join('')}<button class="btn primary" data-a="dgCheck">Corregir</button>`;
  };
  A.dgCheck = el => {
    const fig = el.closest('.diagram'), key = fig.dataset.dg, d = C.diagrams[key], box = fig.querySelector('.dgquiz');
    const answers = [...box.querySelectorAll('input[data-n]')].map(i => i.value);
    fig.classList.remove('hidden-labels');
    box.innerHTML = `<ul class="checklist">${d.labels.map((l, i) => `<li><label><input type="checkbox" name="dgok" value="${i}"> ${i + 1}. ${esc(l)}<br><span class="small muted">Tu respuesta: ${esc(answers[i] || '—')}</span></label></li>`).join('')}</ul><p class="small">Marcá las que respondiste bien.</p><button class="btn" data-a="dgSave" data-dg="${key}">Guardar</button>`;
  };
  A.dgSave = el => {
    const key = el.dataset.dg, d = C.diagrams[key]; const ok = document.querySelectorAll('input[name=dgok]:checked').length;
    S.imageChecks = (S.imageChecks || []).concat({ date: L.today(), diagram: key, unit: d.unit, ok, total: d.labels.length }); save();
    el.closest('.dgquiz').innerHTML = `<p class="evidence">${ok} de ${d.labels.length} rótulos. ${ok < d.labels.length ? 'Lo que faltó conviene mirarlo de nuevo en el apunte.' : 'Bien.'}</p>`;
  };

  // material
  A.upload = async el => {
    const files = [...el.files]; const uid = el.dataset.u;
    for (const f of files) {
      const kind = f.type.startsWith('image/') ? 'foto' : f.type === 'application/pdf' ? 'pdf' : 'texto';
      const src = { id: L.uid(), kind, name: f.name, units: [uid], createdAt: Date.now(), text: '', textStatus: 'sin_texto', origin: 'apunte' };
      if (kind === 'texto') { src.text = await f.text(); src.textStatus = 'dudosa'; }
      else { try { src.fileKey = 'f_' + src.id; await P.S.putFile(src.fileKey, f); } catch (e) { toast('No se pudo guardar el archivo en este dispositivo.'); continue; } }
      S.sources.push(src);
    }
    save(); toast(files.length + ' archivo(s) guardado(s) en el dispositivo.'); render();
  };
  A.newNote = el => { const src = { id: L.uid(), kind: 'apunte', name: 'Apunte ' + L.fmtDate(L.today()), units: [el.dataset.u], createdAt: Date.now(), text: '', textStatus: 'dudosa', origin: 'apunte' }; S.sources.push(src); save(); editSource(src.id); };
  A.editSource = el => editSource(el.dataset.id);
  function editSource(id) {
    const src = S.sources.find(x => x.id === id);
    modal(`<h2 class="h3">${esc(src.name)}</h2>
${src.fileKey && src.kind !== 'texto' ? `<button class="btn" id="ocrBtn">Extraer texto automáticamente</button><p class="small muted" id="ocrMsg">Usa reconocimiento de texto en el dispositivo; la primera vez descarga el motor (requiere internet). Revisá siempre el resultado.</p>` : ''}
<label>Texto<textarea id="srcText" rows="10">${esc(src.text)}</textarea></label>
<label>Estado<select id="srcStatus"><option value="dudosa" ${src.textStatus !== 'confirmada' ? 'selected' : ''}>Transcripción dudosa</option><option value="confirmada" ${src.textStatus === 'confirmada' ? 'selected' : ''}>Confirmado: coincide con el apunte</option></select></label>
<fieldset class="chips-fs"><legend>Temas relacionados</legend>${C.units.map(u => `<label class="chip"><input type="checkbox" name="srcU" value="${u.id}" ${src.units.includes(u.id) ? 'checked' : ''}> ${esc(u.short)}</label>`).join('')}</fieldset>
<div class="row"><button class="btn" data-a="modalClose">Cancelar</button><button class="btn primary" id="srcSave">Guardar</button></div>`);
    $('#srcSave').onclick = () => { src.text = $('#srcText').value; src.textStatus = src.text.trim() ? $('#srcStatus').value : 'sin_texto'; const us = [...document.querySelectorAll('input[name=srcU]:checked')].map(i => i.value); if (us.length) src.units = us; save(); closeModal(); render(); };
    const ob = $('#ocrBtn'); if (ob) ob.onclick = () => runOCR(src);
  }
  async function runOCR(src) {
    const msg = $('#ocrMsg'); msg.textContent = 'Procesando… puede tardar un poco.';
    try {
      const blob = await P.S.getFile(src.fileKey);
      let text = '';
      if (src.kind === 'pdf') {
        const pdfjs = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs');
        pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
        const doc = await pdfjs.getDocument({ data: await blob.arrayBuffer() }).promise;
        for (let i = 1; i <= doc.numPages; i++) { const pg = await doc.getPage(i); const c = await pg.getTextContent(); text += c.items.map(it => it.str).join(' ') + '\n\n'; }
        if (!text.trim()) text = '[El PDF no tiene texto seleccionable: parece escaneado. Sacale fotos a las páginas y usá la extracción de fotos, o transcribilo.]';
      } else {
        if (!window.Tesseract) await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
        const r = await window.Tesseract.recognize(blob, 'spa', { logger: m => { if (m.status && msg) msg.textContent = m.status + (m.progress ? ' ' + Math.round(m.progress * 100) + ' %' : ''); } });
        text = r.data.text;
      }
      $('#srcText').value = text; $('#srcStatus').value = 'dudosa';
      msg.textContent = 'Listo. Corregí el texto antes de guardarlo; queda como transcripción dudosa hasta que lo confirmes.';
    } catch (e) { msg.textContent = 'No se pudo extraer el texto (sin conexión o motor bloqueado). Podés transcribirlo a mano.'; }
  }
  function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  A.openFile = async el => {
    const src = S.sources.find(x => x.id === el.dataset.id); const blob = await P.S.getFile(src.fileKey); if (!blob) return toast('Archivo no encontrado.');
    const url = URL.createObjectURL(blob);
    if (src.kind === 'foto') modal(`<img src="${url}" alt="${esc(src.name)}" class="full"><button class="btn" data-a="modalClose">Cerrar</button>`);
    else modal(`<p>${esc(src.name)}</p><iframe src="${url}" class="pdf" title="${esc(src.name)}"></iframe><p class="small muted">Si no se ve, exportá tu copia o abrilo desde la galería del teléfono.</p><button class="btn" data-a="modalClose">Cerrar</button>`);
  };
  A.delSource = el => confirmBox('¿Quitar este material del dispositivo?', 'Quitar', async () => { const i = S.sources.findIndex(x => x.id === el.dataset.id); const src = S.sources[i]; if (src.fileKey) await P.S.delFile(src.fileKey); S.sources.splice(i, 1); save(); render(); });
  async function loadThumbs() { for (const img of document.querySelectorAll('img.thumb[data-file]')) { const b = await P.S.getFile(img.dataset.file); if (b) img.src = URL.createObjectURL(b); } }
  routes.tema_after = () => loadThumbs();

  A.editFicha = el => {
    const uid = el.dataset.u, dis = el.dataset.d, sec = C.diseaseSections[+el.dataset.i];
    S.fichas[uid] = S.fichas[uid] || {}; S.fichas[uid][dis] = S.fichas[uid][dis] || {};
    const e = S.fichas[uid][dis][sec] || {};
    modal(`<h2 class="h3">${esc(dis)} · ${esc(sec)}</h2><textarea id="fText" rows="7">${esc(e.text || '')}</textarea>
<label>Origen<select id="fStatus"><option value="confirmado" ${e.status === 'confirmado' ? 'selected' : ''}>De mi apunte de cátedra (confirmado)</option><option value="dudosa" ${!e.status || e.status === 'dudosa' ? 'selected' : ''}>Transcripción dudosa</option><option value="complementario" ${e.status === 'complementario' ? 'selected' : ''}>Complementario (otra fuente)</option></select></label>
<div class="row"><button class="btn" data-a="modalClose">Cancelar</button><button class="btn primary" id="fSave">Guardar</button></div>`);
    $('#fSave').onclick = () => { S.fichas[uid][dis][sec] = { text: $('#fText').value.trim(), status: $('#fStatus').value, at: Date.now() }; save(); closeModal(); render(); };
  };
  A.qflag = el => { const cur = S.qFlags[el.dataset.q]; S.qFlags[el.dataset.q] = cur === el.dataset.v ? undefined : el.dataset.v; if (!S.qFlags[el.dataset.q]) delete S.qFlags[el.dataset.q]; save(); render(); };
  A.qunhide = el => { Object.keys(S.qFlags).forEach(k => { if (S.qFlags[k] === 'no-coincide' && (L.qById(S, k) || {}).unit === el.dataset.u) delete S.qFlags[k]; }); save(); render(); };
  A.addQuestion = el => {
    modal(`<h2 class="h3">Nueva pregunta desde tu apunte</h2><label>Pregunta<textarea id="nqP" rows="3"></textarea></label><label>Respuesta esperada<textarea id="nqE" rows="4"></textarea></label>
<label>Criterios (uno por línea)<textarea id="nqC" rows="3"></textarea></label><label>Fuente (apunte, página)<input id="nqR"></label>
<div class="row"><button class="btn" data-a="modalClose">Cancelar</button><button class="btn primary" id="nqS">Guardar</button></div>`);
    $('#nqS').onclick = () => {
      const p = $('#nqP').value.trim(), e = $('#nqE').value.trim(); if (!p || !e) return toast('Completá pregunta y respuesta.');
      const crit = $('#nqC').value.split('\n').map(x => x.trim()).filter(Boolean);
      S.userQuestions.push({ id: 'u' + L.uid(), unit: el.dataset.u, concept: 'propia-' + L.uid().slice(0, 5), type: 'short', prompt: p, expected: e, criteria: crit.length ? crit : ['Coincide con la respuesta esperada'], explanation: 'Pregunta creada desde tu apunte.', ref: $('#nqR').value.trim() || 'Apunte propio', level: 'confirmado' });
      save(); closeModal(); render();
    };
  };

  // simulacro
  A.simStart = () => {
    const mod = document.querySelector('input[name=simMod]:checked').value, scope = document.querySelector('input[name=simScope]:checked').value, n = +$('#simN').value;
    const units = scope === 'studied' && Object.keys(S.started).length ? Object.keys(S.started) : C.units.map(u => u.id);
    const per = Math.max(1, Math.ceil(n / units.length));
    let qs = [];
    units.forEach(u => { qs = qs.concat(L.pickQuestions(S, u, per, { needOpen: mod === 'oral' || per >= 2 })); });
    if (mod === 'oral') qs = qs.filter(L.isOpen).concat(qs.filter(q => !L.isOpen(q)));
    qs = shuffle(qs).slice(0, n);
    if (!qs.length) return toast('No hay preguntas disponibles.');
    startQuiz(qs, 'simulacro-' + mod, mod === 'oral' ? 'Simulacro oral' : 'Simulacro escrito');
  };
  A.quizExit = () => confirmBox('¿Salir? Lo respondido queda registrado.', 'Salir', () => { QZ.qi = QZ.qs.length; render(); });
  A.quizDone = () => { const k = QZ && QZ.kind; QZ = null; go(k === 'video' ? '#/temas' : '#/progreso'); };

  // progreso
  A.fixScore = el => { const x = S.attempts.find(a => a.id === el.dataset.id); x.score = +el.value; x.corrected = true; recomputeChecks(); save(); toast('Corrección actualizada.'); };
  A.fixCrit = el => { const x = S.attempts.find(a => a.id === el.dataset.id); x.critical = el.checked; recomputeChecks(); save(); render(); };
  function recomputeChecks() { S.checks.forEach(c => { const atts = S.attempts.filter(a => a.checkId === c.id); if (atts.length) { c.pct = atts.reduce((s, a) => s + a.score, 0) / atts.length; c.hasOpen = atts.some(a => a.open && a.score >= 0.7); c.critical = atts.filter(a => a.critical).map(a => (L.qById(S, a.qid) || {}).concept); } }); }
  A.delCheckins = () => confirmBox('¿Borrar todos los registros de cómo te sentiste?', 'Borrar', () => { S.checkins = []; save(); render(); toast('Registros borrados.'); });

  // ajustes
  A.recalc = () => { const r = L.recalcPlan(S); save(); resched(); toast(r.ok ? 'Plan recalculado.' : 'Plan recalculado: la disponibilidad no alcanza para todo. Revisá las opciones.', 5000); render(); };
  A.moveTo = el => { if (!el.value) return; const from = L.planDay(S, el.dataset.from); from.units = from.units.filter(u => u !== el.dataset.u); const to = L.planDay(S, el.value); if (!to.units.includes(el.dataset.u)) to.units.push(el.dataset.u); save(); resched(); render(); };
  A.dayHours = el => { S.availability.byDate[el.dataset.d] = Math.max(0, parseFloat(el.value) || 0); save(); render(); };
  A.export = async () => {
    const data = await P.S.exportData(true);
    const json = JSON.stringify(data); const name = 'pasoapaso-copia-' + L.today() + '.json';
    const cap = window.Capacitor;
    if (P.N.isNative() && cap.Plugins.Filesystem && cap.Plugins.Share) {
      try {
        const r = await cap.Plugins.Filesystem.writeFile({ path: name, data: json, directory: 'CACHE', encoding: 'utf8' });
        await cap.Plugins.Share.share({ title: 'Copia de Paso a Paso', files: [r.uri] }); return;
      } catch (e) { if (String(e).includes('cancel')) return; toast('No se pudo compartir la copia: ' + e.message); return; }
    }
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); } catch (e) {}
    // Respaldo para entornos que bloquean descargas: copiar el texto
    modal(`<h2 class="h3">Copia de tus datos</h2><p class="small">Si la descarga no empezó, copiá este texto y guardalo (por ejemplo, en una nota o un mail a vos).${Object.keys(data.files).length ? ' Incluye tus fotos y PDF, por eso es largo.' : ''}</p>
<textarea id="expTxt" rows="6" readonly>${esc(json.length > 400000 ? JSON.stringify(Object.assign({}, data, { files: {} })) : json)}</textarea>
${json.length > 400000 ? '<p class="small notice">Por tamaño, esta copia de texto no incluye fotos ni PDF.</p>' : ''}
<div class="row"><button class="btn" data-a="modalClose">Cerrar</button><button class="btn primary" id="cpy">Copiar</button></div>`);
    $('#cpy').onclick = async () => { try { await navigator.clipboard.writeText($('#expTxt').value); toast('Copiado.'); } catch (e) { $('#expTxt').select(); toast('Seleccioná el texto y copialo.'); } };
  };
  A.importPaste = () => {
    modal(`<h2 class="h3">Importar desde texto</h2><textarea id="impTxt" rows="6" placeholder="Pegá acá la copia"></textarea><p class="small">Reemplaza tus datos actuales.</p><div class="row"><button class="btn" data-a="modalClose">Cancelar</button><button class="btn danger" id="impOk">Importar</button></div>`);
    $('#impOk').onclick = async () => { try { await P.S.importData(JSON.parse($('#impTxt').value)); S = P.S.get(); closeModal(); resched(); toast('Copia importada.'); go('#/hoy'); } catch (e) { toast(e.message && e.message.includes('Paso') ? e.message : 'El texto no es una copia válida.'); } };
  };
  A.import = el => { const f = el.files[0]; if (!f) return; confirmBox('Importar reemplaza tus datos actuales por los de la copia. ¿Seguir?', 'Importar', async () => { try { await P.S.importData(JSON.parse(await f.text())); S = P.S.get(); resched(); toast('Copia importada.'); go('#/hoy'); } catch (e) { toast(e.message || 'No se pudo importar.'); } }); };
  A.wipe = () => confirmBox('Se borran progreso, material, sensaciones y ajustes de este dispositivo. No se puede deshacer.', 'Borrar todo', async () => { await P.N.cancelAll().catch(() => {}); await P.S.wipe(); S = P.S.get(); toast('Datos borrados.'); go('#/hoy'); });

  // notificaciones
  A.nSave = async () => {
    const n = S.settings.notif; const wasOn = n.enabled;
    n.enabled = $('#nEnabled').checked; n.max = +$('#nMax').value;
    n.times = [$('#nT0').value, $('#nT1').value].filter(Boolean); n.days = [...document.querySelectorAll('input[name=nDay]:checked')].map(i => +i.value);
    n.quietFrom = $('#nQF').value; n.quietTo = $('#nQT').value;
    if (n.enabled && !wasOn) { const p = await P.N.requestPermission(); if (p !== 'granted') { n.enabled = false; toast('Sin permiso no se pueden programar. Activalo en los ajustes del sistema.', 5000); } }
    save();
    const r = await P.N.reschedule(S).catch(e => ({ error: e.message }));
    toast(r.error ? r.error : `Listo: ${r.scheduled} recordatorio(s) programado(s), ${r.cancelled} anterior(es) cancelado(s).${r.webOnly ? ' Solo mientras la página esté abierta.' : ''}`, 5000);
    fillNotifStatus();
  };
  A.nTest = async () => { const r = await P.N.test(); toast(r.msg, 6000); setTimeout(fillNotifStatus, 500); };
  A.nExact = () => P.N.openExactSettings();

  // enlaces de datos simples (data-bind)
  function bindChange(el) {
    const path = el.dataset.bind.split('.'); let obj = S; for (let i = 0; i < path.length - 1; i++) obj = obj[path[i]];
    const k = path[path.length - 1];
    let v = el.type === 'checkbox' ? el.checked : el.value;
    if (el.dataset.num) v = +v;
    if (el.dataset.list) { v = String(v).split(/[,\s]+/).map(Number).filter(x => x > 0).sort((a, b) => a - b); if (!v.length) v = [1, 3, 7]; }
    const datesChanged = path[0] === 'dates' && obj[k] !== v;
    obj[k] = v; save();
    if (datesChanged) {
      modal(`<p>Cambiaste las fechas. ¿Recalcular el plan desde ${esc(L.fmtDay(L.today() > S.dates.start ? L.today() : S.dates.start))}? Los temas ya trabajados no se reprograman.</p><div class="row"><button class="btn" data-a="modalClose">Ahora no</button><button class="btn primary" id="rc">Recalcular</button></div>`);
      $('#rc').onclick = () => { closeModal(); A.recalc(); };
    }
    if (path[0] === 'dates' || path[0] === 'availability') resched();
  }

  // ---------- eventos globales ----------
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a]');
    if (e.target.id === 'modal' && $('#modal').dataset.dismiss === '1') return closeModal();
    if (!el || el.tagName === 'SELECT' || (el.tagName === 'INPUT' && el.type !== 'button')) return;
    const fn = A[el.dataset.a]; if (!fn) return;
    if (el.tagName === 'A' && fn(el) === 'default') return;
    e.preventDefault(); fn(el);
  });
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.dataset.bind) return bindChange(el);
    if (el.dataset.a && A[el.dataset.a] && (el.tagName === 'SELECT' || el.type === 'file' || el.type === 'checkbox' || el.type === 'number')) A[el.dataset.a](el);
  });
  document.addEventListener('input', e => { const t = e.target; if (t.id && t.id.startsWith('ans-') && S.active) { const st = S.active.ans[t.id.slice(4)] = S.active.ans[t.id.slice(4)] || {}; st.text = t.value; save(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });
  window.addEventListener('hashchange', render);

  // acciones desde notificaciones
  function onNotifAction(actionId, extra) {
    if (actionId === 'dismiss') return;
    if (actionId === 'snooze') { P.N.snooze(S, extra).then(r => toast(r.msg)); return; }
    if (extra.route === 'session' && extra.unit) return startSession(extra.unit, L.unitDone(S, extra.unit) ? 'review' : 'study');
    if (extra.route === 'review' && extra.unit) return startSession(extra.unit, 'review');
    if (extra.route === 'simulacro') return go('#/simulacro');
    go('#/hoy');
  }

  async function boot() {
    const qp = new URLSearchParams(location.search); if (qp.get('hoy')) L.setToday(qp.get('hoy'));
    S = await P.S.init();
    P.S.onChange(() => { S = P.S.get(); });
    if (!P.S.hasDB()) toast('Almacenamiento limitado: exportá copias seguido.');
    await P.N.setup(onNotifAction);
    const cap = window.Capacitor;
    if (cap && cap.Plugins && cap.Plugins.App && P.N.isNative()) {
      cap.Plugins.App.addListener('backButton', () => { if (!$('#modal').hidden) return closeModal(); if ((location.hash || '#/hoy') !== '#/hoy') return history.back(); cap.Plugins.App.exitApp(); });
      cap.Plugins.App.addListener('appStateChange', st => { if (st.isActive) { render(); resched(); } else P.S.flush(); });
    }
    if (S.active && S.active.timer && S.active.timer.endsAt < Date.now() - 10 * 60000) { S.active.timer = { mode: 'focus', min: S.settings.focusMin, endsAt: Date.now() + S.settings.focusMin * 60000 }; save(); }
    tick = setInterval(updateTimerPill, 1000);
    if (!location.hash) location.hash = '#/hoy';
    render(); resched();
    document.body.classList.add('ready');
  }
  // filtro de silencio durante el foco
  const origPlan = L.notificationPlan;
  L.notificationPlan = (s, h) => origPlan(s, h).filter(it => !(s.muteUntil && new Date(it.at).getTime() < s.muteUntil));

  P.app = { boot, go, render, _state: () => S, _startSession: startSession };
  document.addEventListener('DOMContentLoaded', boot);
})(window.PAP = window.PAP || {});
