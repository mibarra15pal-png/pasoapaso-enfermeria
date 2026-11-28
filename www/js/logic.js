/* Lógica pura: fechas, estados, repasos, plan y agenda de recordatorios. Sin DOM. */
(function (P) {
  'use strict';
  const C = () => P.CONTENT;
  const DAY = 86400000;

  // ---------- Fechas (cadenas AAAA-MM-DD en hora local del dispositivo) ----------
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
  const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / DAY); // b − a
  let fakeToday = null, fakeNowOffset = 0;
  function setToday(s) { fakeToday = s; if (s) { const real = new Date(); const t = parse(s); t.setHours(real.getHours(), real.getMinutes(), real.getSeconds()); fakeNowOffset = t - real; } else fakeNowOffset = 0; }
  const now = () => new Date(Date.now() + fakeNowOffset);
  const today = () => fakeToday || ymd(new Date());
  const WD = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const WDS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  // Formato fijo d/m (no depende del motor del dispositivo)
  const fmtDate = (s, opts) => { const d = parse(s); const dm = d.getDate() + '/' + (d.getMonth() + 1); opts = opts || { weekday: 'short' }; return opts.weekday === 'long' ? WD[d.getDay()] + ' ' + dm : opts.weekday ? WDS[d.getDay()] + ' ' + dm : dm; };
  const fmtDay = s => { const d = diffDays(today(), s); if (d === 0) return 'hoy'; if (d === 1) return 'mañana'; if (d === -1) return 'ayer'; return fmtDate(s); };
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

  function defaultState() {
    return {
      version: 1,
      createdAt: new Date().toISOString(),
      profile: { name: '', prior: '', modality: 'desconocido', onboarded: false },
      dates: { start: '2026-11-28', exam: '2026-12-10' },
      availability: { defaultHours: 3, byDate: {} },
      plan: JSON.parse(JSON.stringify(C().plan)),
      planNotes: [],
      attempts: [],   // {id, qid, unit, ts, date, kind, score, open, hint, critical, counted, checkId}
      checks: [],     // {id, unit, date, kind, pct, n, hasOpen, critical:[concept]}
      reviews: {},    // unit -> {step, last, next}
      retry: [],      // {concept, qid, unit, notBefore, resolved}
      selfAssess: [], // {date, unit, capable, hardest}
      checkins: [],   // {ts, date, energy, focus, worry}
      sessions: [],   // {id, unit, kind, start, end, minutes, mini}
      active: null,   // sesión en curso
      started: {},    // unit -> fecha de primera sesión
      sources: [],    // material subido
      fichas: {},     // unit -> enfermedad -> sección -> {text, status}
      qFlags: {},     // qid -> 'validada' | 'no-coincide'
      userQuestions: [],
      videos: {},     // id -> {status, checkedAt, title, author, note}
      settings: {
        focusMin: 25, breakMin: 5, intervals: [1, 3, 7], threshold: 80, askFeelings: true,
        notif: { enabled: false, times: ['09:30', '19:00'], days: [0, 1, 2, 3, 4, 5, 6], quietFrom: '22:30', quietTo: '08:00', max: 2 },
        ai: false
      }
    };
  }

  function migrate(s) {
    const d = defaultState();
    for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k];
    s.settings = Object.assign(d.settings, s.settings || {});
    s.settings.notif = Object.assign(d.settings.notif, (s.settings && s.settings.notif) || {});
    return s;
  }

  // ---------- Preguntas ----------
  const allQuestions = s => C().questions.concat(s.userQuestions || []).filter(q => (s.qFlags || {})[q.id] !== 'no-coincide');
  const qById = (s, id) => C().questions.concat(s.userQuestions || []).find(q => q.id === id);
  const unitById = id => C().units.find(u => u.id === id);
  const isOpen = q => q.type === 'short' || q.type === 'case';

  // ---------- Estado de un tema ----------
  function unresolvedCritical(s, unit) {
    const out = new Set();
    const byConcept = {};
    s.attempts.filter(a => a.unit === unit && a.counted !== false).forEach(a => {
      const q = qById(s, a.qid); if (!q || !q.critical) return;
      byConcept[q.concept] = a; // el último intento manda
    });
    for (const c in byConcept) { const a = byConcept[c]; if (a.critical || a.score < 0.7) out.add(c); }
    return out;
  }

  function unitChecks(s, unit) { return s.checks.filter(c => c.unit === unit).sort((a, b) => a.ts - b.ts); }

  function unitStatus(s, unit) {
    const u = unitById(unit);
    const checks = unitChecks(s, unit);
    const thr = s.settings.threshold / 100;
    if (!checks.length) {
      if (s.started[unit]) return { code: 'aprendizaje', label: 'En aprendizaje', icon: '◐' };
      return { code: 'pendiente', label: u && u.missing ? 'Pendiente (falta material)' : 'Pendiente', icon: '○' };
    }
    const last = checks[checks.length - 1];
    const crit = unresolvedCritical(s, unit);
    if (last.pct < 0.6 || crit.size) return { code: 'refuerzo', label: 'Necesita refuerzo', icon: '△', crit: [...crit] };
    if (last.pct >= thr) {
      const earlier = checks.slice(0, -1).filter(c => c.pct >= thr && c.date !== last.date);
      const goods = [last].concat(earlier);
      const openOk = goods.some(c => c.hasOpen);
      if (earlier.length && openOk) return { code: 'consolidado', label: 'Consolidado provisionalmente', icon: '●' };
    }
    return { code: 'aprendizaje', label: 'En aprendizaje', icon: '◐' };
  }

  function performance(s, unit) {
    const checks = unitChecks(s, unit);
    if (!checks.length) return null;
    const last2 = checks.slice(-2);
    return { pct: Math.round(100 * last2.reduce((a, c) => a + c.pct, 0) / last2.length), n: last2.reduce((a, c) => a + c.n, 0), last: checks[checks.length - 1] };
  }

  function confidence(s, unit) {
    const l = s.selfAssess.filter(x => x.unit === unit);
    return l.length ? l[l.length - 1] : null;
  }

  // ---------- Repasos ----------
  function scheduleNext(s, unit, pct, date) {
    date = date || today();
    const iv = s.settings.intervals;
    const thr = s.settings.threshold / 100;
    const r = s.reviews[unit] || { step: -1 };
    let step;
    if (r.step < 0) step = 0;
    else if (pct >= thr) step = Math.min(r.step + 1, iv.length - 1);
    else if (pct >= 0.6) step = Math.max(0, Math.min(r.step, iv.length - 1));
    else step = 0;
    let days = pct < 0.6 ? iv[0] : iv[step];
    const exam = s.dates.exam;
    const left = diffDays(date, exam);
    if (left >= 2) days = Math.min(days, Math.max(1, Math.floor(left / 2)));
    let next = addDays(date, days);
    if (diffDays(next, exam) < 1) next = left >= 2 ? addDays(exam, -1) : null;
    s.reviews[unit] = { step, last: date, next, adjusted: days !== (pct < 0.6 ? iv[0] : iv[step]) };
    return s.reviews[unit];
  }

  function dueReviews(s, date) {
    date = date || today();
    return Object.keys(s.reviews).filter(u => s.reviews[u].next && s.reviews[u].next <= date)
      .sort((a, b) => s.reviews[a].next.localeCompare(s.reviews[b].next));
  }

  // Registra una comprobación a partir de los intentos de una sesión
  function recordCheck(s, unit, kind, attempts, date) {
    date = date || today();
    const counted = attempts.filter(a => a.counted !== false && a.unit === unit);
    if (!counted.length) return null;
    const pct = counted.reduce((x, a) => x + a.score, 0) / counted.length;
    const check = { id: uid(), unit, date, ts: Date.now(), kind, pct, n: counted.length,
      hasOpen: counted.some(a => a.open && a.score >= 0.7),
      critical: counted.filter(a => a.critical).map(a => (qById(s, a.qid) || {}).concept) };
    counted.forEach(a => a.checkId = check.id);
    s.checks.push(check);
    const rev = scheduleNext(s, unit, pct, date);
    return { check, rev };
  }

  // Cola de reformulación: un error vuelve otro día, con otra pregunta del mismo concepto si existe
  function registerAttemptForRetry(s, q, attempt) {
    const open = s.retry.filter(r => !r.resolved && r.concept === q.concept);
    if (attempt.score >= 0.7 && !attempt.critical) {
      open.forEach(r => { if (attempt.date >= r.notBefore) { r.resolved = true; r.resolvedAt = attempt.date; r.resolvedWith = q.id; } });
    } else if (!open.length) {
      s.retry.push({ concept: q.concept, qid: q.id, unit: q.unit, notBefore: addDays(attempt.date, 1), resolved: false, ts: Date.now() });
    }
  }

  function pickQuestions(s, unit, n, opts) {
    opts = opts || {};
    const pool = allQuestions(s).filter(q => q.unit === unit);
    if (!pool.length) return [];
    const exclude = new Set(opts.exclude || []);
    const date = today();
    const answered = {}; s.attempts.forEach(a => { answered[a.qid] = (answered[a.qid] || 0) + 1; });
    const chosen = [];
    const take = q => { if (q && !exclude.has(q.id) && !chosen.find(c => c.id === q.id || c.concept === q.concept)) { chosen.push(q); return true; } return false; };
    // 1) reformulaciones pendientes (no el mismo día del error)
    s.retry.filter(r => !r.resolved && r.unit === unit && r.notBefore <= date).forEach(r => {
      const variants = pool.filter(q => q.concept === r.concept && q.id !== r.qid);
      const v = variants.sort((a, b) => (answered[a.id] || 0) - (answered[b.id] || 0))[0];
      take(v || pool.find(q => q.id === r.qid));
    });
    // 2) asegurar una abierta o caso
    if (opts.needOpen && !chosen.some(isOpen)) {
      const opens = pool.filter(isOpen).sort((a, b) => (answered[a.id] || 0) - (answered[b.id] || 0) || (b.type === 'case') - (a.type === 'case'));
      for (const q of opens) if (take(q)) break;
    }
    // 3) menos respondidas primero
    pool.slice().sort((a, b) => (answered[a.id] || 0) - (answered[b.id] || 0)).forEach(q => { if (chosen.length < n) take(q); });
    return chosen.slice(0, n);
  }

  // Pregunta de recuerdo de un tema anterior
  function recallQuestion(s, unit) {
    const studied = Object.keys(s.started).filter(u => u !== unit);
    if (!studied.length) return null;
    const due = dueReviews(s).filter(u => u !== unit);
    const target = due[0] || studied.sort((a, b) => ((s.reviews[a] || {}).last || '').localeCompare((s.reviews[b] || {}).last || ''))[0];
    const qs = pickQuestions(s, target, 1);
    return qs[0] || null;
  }

  // ---------- Plan ----------
  function planDay(s, date) { return s.plan.find(p => p.date === date) || null; }
  function hoursFor(s, date) { const v = s.availability.byDate[date]; return v === undefined ? s.availability.defaultHours : v; }
  function unitDone(s, unit) { return !!s.started[unit]; }

  function missedUnits(s, date) {
    date = date || today();
    const out = [];
    s.plan.filter(p => p.date < date).forEach(p => p.units.forEach(u => { if (!unitDone(s, u) && !out.includes(u)) out.push(u); }));
    return out;
  }

  function minutesPlanned(s, date) {
    const p = planDay(s, date); if (!p) return 0;
    let m = p.units.filter(u => !unitDone(s, u)).reduce((a, u) => a + (unitById(u).est || 90) * (p.mini && p.mini.includes(u) ? 0.25 : 1), 0);
    if (p.kind === 'simulacro' || p.kind === 'simulacro2') m += 90;
    return m + 30; // repasos diarios reservados
  }

  function capacityReport(s) {
    const t = today();
    const days = s.plan.filter(p => p.date >= t && p.date <= s.dates.exam);
    const need = days.reduce((a, p) => a + minutesPlanned(s, p.date), 0) + missedUnits(s).reduce((a, u) => a + unitById(u).est, 0);
    const have = days.reduce((a, p) => a + hoursFor(s, p.date) * 60, 0);
    const over = days.filter(p => minutesPlanned(s, p.date) > hoursFor(s, p.date) * 60).map(p => p.date);
    return { need, have, ok: need <= have, over };
  }

  // Reconstruye el plan desde hoy para los temas no iniciados, reservando los dos días previos al examen
  function recalcPlan(s, fromDate) {
    const start = fromDate || (today() > s.dates.start ? today() : s.dates.start);
    const exam = s.dates.exam;
    const pending = C().units.map(u => u.id).filter(u => !unitDone(s, u));
    const old = s.plan;
    const plan = [];
    const nDays = diffDays(start, exam);
    if (nDays < 0) { s.plan = []; return { ok: false, msg: 'La fecha de examen ya pasó.' }; }
    const studyEnd = nDays >= 4 ? addDays(exam, -3) : addDays(exam, -1);
    const studyDays = [];
    for (let d = start; d <= studyEnd; d = addDays(d, 1)) studyDays.push(d);
    if (!studyDays.length) studyDays.push(start);
    // reparto greedy por capacidad diaria
    const load = {}; studyDays.forEach(d => load[d] = 30);
    const assign = {}; studyDays.forEach(d => assign[d] = []);
    const order = pending.filter(u => u !== 'falt').concat(pending.includes('falt') ? ['falt'] : []);
    let i = 0;
    order.forEach(u => {
      const est = unitById(u).est;
      // primer día desde i con lugar; si no hay, el de menor carga relativa
      let placed = false;
      for (let k = i; k < studyDays.length; k++) {
        const d = studyDays[k];
        if (load[d] + est <= hoursFor(s, d) * 60 || assign[d].length === 0) { assign[d].push(u); load[d] += est; i = k; placed = true; break; }
      }
      if (!placed) { const d = studyDays.slice().sort((a, b) => load[a] / (hoursFor(s, a) || 1) - load[b] / (hoursFor(s, b) || 1))[0]; assign[d].push(u); load[d] += est; }
    });
    studyDays.forEach(d => plan.push({ date: d, units: assign[d], kind: 'estudio' }));
    if (nDays >= 4) { plan.push({ date: addDays(exam, -2), units: [], kind: 'simulacro' }); plan.push({ date: addDays(exam, -1), units: [], kind: 'simulacro2' }); }
    plan.push({ date: exam, units: [], kind: 'repaso' });
    // conservar días pasados del plan anterior como historial
    s.plan = old.filter(p => p.date < start).concat(plan);
    const cap = capacityReport(s);
    return { ok: cap.ok, cap };
  }

  function movePending(s, unit, how) {
    const t = today();
    s.plan.forEach(p => { if (p.date < t) p.units = p.units.filter(u => u !== unit); });
    let target;
    if (how === 'hoy' || how === 'minima') target = t;
    else if (how === 'recuperacion') target = (s.plan.find(p => p.kind === 'recuperacion' && p.date >= t) || {}).date || t;
    else { // repartir: el día de estudio con menos carga antes de los simulacros
      const cands = s.plan.filter(p => p.date >= t && p.kind === 'estudio' || p.kind === 'recuperacion' && p.date >= t);
      target = (cands.sort((a, b) => minutesPlanned(s, a.date) / hoursFor(s, a.date) - minutesPlanned(s, b.date) / hoursFor(s, b.date))[0] || { date: t }).date;
    }
    let day = planDay(s, target);
    if (!day) { day = { date: target, units: [], kind: 'estudio' }; s.plan.push(day); s.plan.sort((a, b) => a.date.localeCompare(b.date)); }
    if (!day.units.includes(unit)) day.units.push(unit);
    if (how === 'minima') { day.mini = day.mini || []; day.mini.push(unit); }
    s.planNotes.push({ date: t, unit, how, to: target });
    return target;
  }

  // ---------- Próxima tarea ----------
  function nextTask(s) {
    const t = today();
    if (s.active) return { type: 'resume', unit: s.active.unit, label: 'Retomar la sesión de ' + unitById(s.active.unit).short };
    const day = planDay(s, t);
    const due = dueReviews(s);
    if (day && (day.kind === 'simulacro' || day.kind === 'simulacro2') ) return { type: 'simulacro', label: day.kind === 'simulacro' ? 'Simulacro y corrección' : 'Segundo simulacro y repaso dirigido' };
    if (due.length) return { type: 'review', unit: due[0], label: 'Repaso: ' + unitById(due[0]).short, small: true };
    const todo = day ? day.units.filter(u => !unitDone(s, u)) : [];
    if (todo.length) return { type: 'study', unit: todo[0], label: unitById(todo[0]).title, mini: day.mini && day.mini.includes(todo[0]) };
    const missed = missedUnits(s);
    if (missed.length) return { type: 'missed', unit: missed[0], label: 'Retomar: ' + unitById(missed[0]).short };
    if (day && day.kind === 'repaso') return { type: 'light', label: 'Repaso breve opcional' };
    const upcoming = C().units.find(u => !unitDone(s, u.id));
    if (upcoming) return { type: 'study', unit: upcoming.id, label: upcoming.title, ahead: true };
    return { type: 'free', label: 'Práctica libre de lo que más te cuesta' };
  }

  // ---------- Confianza vs desempeño ----------
  function calibration(s, unit) {
    const conf = confidence(s, unit), perf = performance(s, unit);
    if (!conf || !perf) return null;
    if (conf.capable >= 4 && perf.pct < 60) return { kind: 'check', text: 'Te sentís con seguridad en este tema y algunas respuestas no salieron. Probemos una comprobación corta para ver qué conviene ajustar.' };
    if (conf.capable <= 2 && perf.pct >= 80) {
      return { kind: 'evidence', text: `Te sentís poco capaz, pero en las últimas comprobaciones respondiste bien el ${perf.pct} % (${perf.n} preguntas). Eso es evidencia concreta de avance.` };
    }
    return null;
  }

  // Mensajes de progreso basados en datos concretos
  function evidenceMessages(s) {
    const out = [];
    const byConcept = {};
    s.attempts.filter(a => a.counted !== false).forEach(a => { const q = qById(s, a.qid); if (!q) return; (byConcept[q.concept] = byConcept[q.concept] || []).push(a); });
    for (const c in byConcept) {
      const l = byConcept[c]; if (l.length < 2) continue;
      const prev = l[l.length - 2], last = l[l.length - 1];
      if (prev.date < last.date && last.score >= 0.8 && !last.hint && (prev.hint || prev.score < 0.7)) {
        const q = qById(s, last.qid);
        out.push(`${prev.hint ? 'Antes necesitabas una pista' : 'Antes no salía'}; ${fmtDay(last.date)} respondiste “${(unitById(q.unit) || {}).short}: ${c.replace(/-/g, ' ')}” sin ayuda.`);
      }
    }
    return out.slice(-3);
  }

  // ---------- Agenda de recordatorios (pura) ----------
  function inQuiet(hm, from, to) {
    if (!from || !to || from === to) return false;
    return from < to ? (hm >= from && hm < to) : (hm >= from || hm < to);
  }

  function notificationPlan(s, horizonDays) {
    const n = s.settings.notif;
    const out = [];
    if (!n.enabled) return out;
    const nowD = now();
    const start = today();
    const end = s.dates.exam;
    const times = (n.times || []).slice().sort().slice(0, Math.max(0, n.max));
    for (let d = start, k = 0; d <= end && k < (horizonDays || 30); d = addDays(d, 1), k++) {
      const dow = parse(d).getDay();
      if (!n.days.includes(dow)) continue;
      const day = planDay(s, d);
      const dueThatDay = Object.keys(s.reviews).filter(u => s.reviews[u].next && s.reviews[u].next <= d).map(u => unitById(u).short);
      times.forEach((hm, idx) => {
        if (inQuiet(hm, n.quietFrom, n.quietTo)) return;
        const [h, m] = hm.split(':').map(Number);
        const at = parse(d); at.setHours(h, m, 0, 0);
        if (at <= nowD) return;
        let title, body, extra;
        const studyU = day ? day.units.filter(u => !unitDone(s, u) || d > start) : [];
        if (idx === 0 && day && (day.kind === 'simulacro' || day.kind === 'simulacro2')) {
          title = 'Hoy toca simulacro'; body = 'Una prueba tranquila para ver qué afianzar. Empezá cuando puedas.'; extra = { route: 'simulacro' };
        } else if (idx === 0 && studyU.length) {
          const u = unitById(studyU[0]);
          title = 'Hoy: ' + u.short; body = 'Alcanza con empezar por una tarea pequeña.'; extra = { route: 'session', unit: u.id };
        } else if (dueThatDay.length) {
          title = 'Repaso pendiente'; body = dueThatDay.slice(0, 3).join(', ') + (dueThatDay.length > 3 ? '…' : '') + ' · unos minutos alcanzan.'; extra = { route: 'review', unit: Object.keys(s.reviews).find(u => s.reviews[u].next && s.reviews[u].next <= d) };
        } else if (idx === 0) {
          title = 'Paso a Paso'; body = 'Retomemos con una tarea pequeña y posible.'; extra = { route: 'today' };
        } else return;
        out.push({ at: at.toISOString(), date: d, time: hm, title, body, extra });
      });
    }
    return out;
  }

  P.L = { ymd, parse, addDays, diffDays, today, setToday, now, fmtDate, fmtDay, uid, defaultState, migrate,
    allQuestions, qById, unitById, isOpen, unitStatus, unitChecks, performance, confidence, calibration,
    scheduleNext, dueReviews, recordCheck, registerAttemptForRetry, pickQuestions, recallQuestion,
    planDay, hoursFor, unitDone, missedUnits, minutesPlanned, capacityReport, recalcPlan, movePending, nextTask,
    evidenceMessages, notificationPlan, inQuiet, unresolvedCritical };
})(window.PAP = window.PAP || {});
