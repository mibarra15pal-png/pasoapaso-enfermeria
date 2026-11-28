// node tests/logic.test.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const ctx = { window: {}, console };
vm.createContext(ctx);
for (const f of ['content.js', 'logic.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../www/js', f), 'utf8'), ctx);
const P = ctx.window.PAP, L = P.L, C = P.CONTENT;
let pass = 0; const t = (name, fn) => { fn(); pass++; console.log('✓', name); };

// Integridad del contenido
t('cada pregunta tiene respuesta, explicación y referencia', () => {
  const ids = new Set();
  C.questions.forEach(q => {
    assert(!ids.has(q.id), 'id duplicado ' + q.id); ids.add(q.id);
    assert(C.units.find(u => u.id === q.unit), 'unidad ' + q.unit);
    assert(q.explanation && q.ref && q.concept, q.id);
    if (q.type === 'mc') assert(q.options[q.answer] !== undefined, q.id); else assert(q.expected && q.criteria.length, q.id);
    if (q.critical) assert(q.pitfalls && q.pitfalls.length, q.id);
    assert.strictEqual(q.level, 'complementario');
  });
});
t('ninguna pregunta para la hoja faltante (no se inventa)', () => assert(!C.questions.some(q => q.unit === 'falt')));
t('todos los temas con material tienen al menos una pregunta abierta', () => C.units.filter(u => !u.missing).forEach(u => assert(C.questions.some(q => q.unit === u.id && q.type !== 'mc'), u.id)));
t('plan inicial cubre 28/11 a 10/12', () => { assert.strictEqual(C.plan[0].date, '2026-11-28'); assert.strictEqual(C.plan[C.plan.length - 1].date, '2026-12-10'); });

// Repasos
t('primer repaso al día siguiente; luego 3 y 7 con buen desempeño', () => {
  L.setToday('2026-11-28'); const s = L.defaultState(); s.dates.exam = '2027-01-30';
  assert.strictEqual(L.scheduleNext(s, 'gen', 0.9, '2026-11-28').next, '2026-11-29');
  assert.strictEqual(L.scheduleNext(s, 'gen', 0.9, '2026-11-29').next, '2026-12-02');
  assert.strictEqual(L.scheduleNext(s, 'gen', 0.85, '2026-12-02').next, '2026-12-09');
  assert.strictEqual(L.scheduleNext(s, 'gen', 0.4, '2026-12-09').next, '2026-12-10'); // reinicio
});
t('repasos se acortan por cercanía del examen y nunca caen el día del examen o después', () => {
  const s = L.defaultState();
  L.scheduleNext(s, 'cv', 0.9, '2026-12-05'); const r = L.scheduleNext(s, 'cv', 0.9, '2026-12-06');
  assert(r.next < '2026-12-10', r.next); assert(r.adjusted);
  const r2 = L.scheduleNext(s, 'cv', 0.9, '2026-12-09'); assert.strictEqual(r2.next, null);
});

// Estado y consolidación
function att(s, qid, score, date, extra) { const q = L.qById(s, qid); return Object.assign({ id: L.uid(), qid, unit: q.unit, date, ts: Date.parse(date), score, open: L.isOpen(q), counted: true }, extra || {}); }
t('consolidación requiere dos comprobaciones en días distintos con respuesta abierta', () => {
  const s = L.defaultState(); L.setToday('2026-11-28');
  let a = [att(s, 'g1', 1, '2026-11-28'), att(s, 'g2', 1, '2026-11-28')]; s.attempts.push(...a); s.started.gen = '2026-11-28';
  L.recordCheck(s, 'gen', 'sesion', a, '2026-11-28');
  assert.strictEqual(L.unitStatus(s, 'gen').code, 'aprendizaje');
  a = [att(s, 'g1b', 1, '2026-11-28'), att(s, 'g5', 1, '2026-11-28')]; s.attempts.push(...a);
  L.recordCheck(s, 'gen', 'repaso', a, '2026-11-28'); // mismo día: no alcanza
  assert.strictEqual(L.unitStatus(s, 'gen').code, 'aprendizaje');
  a = [att(s, 'g4', 0.9, '2026-11-29'), att(s, 'g2', 1, '2026-11-29')]; s.attempts.push(...a);
  L.recordCheck(s, 'gen', 'repaso', a, '2026-11-29');
  assert.strictEqual(L.unitStatus(s, 'gen').code, 'consolidado');
});
t('solo opción múltiple no consolida', () => {
  const s = L.defaultState();
  let a = [att(s, 'h3', 1, '2026-12-01'), att(s, 'h3b', 1, '2026-12-01')]; s.attempts.push(...a); L.recordCheck(s, 'tir', 's', a, '2026-12-01');
  a = [att(s, 'h3', 1, '2026-12-02'), att(s, 'h3b', 1, '2026-12-02')]; s.attempts.push(...a); L.recordCheck(s, 'tir', 's', a, '2026-12-02');
  assert.notStrictEqual(L.unitStatus(s, 'tir').code, 'consolidado');
});
t('error crítico sin resolver mantiene "Necesita refuerzo" aunque el porcentaje sea alto', () => {
  const s = L.defaultState();
  let a = [att(s, 'd4', 0.8, '2026-11-30', { critical: true }), att(s, 'd1', 1, '2026-11-30'), att(s, 'd2', 1, '2026-11-30'), att(s, 'd3', 1, '2026-11-30')];
  s.attempts.push(...a); L.recordCheck(s, 'dm', 's', a, '2026-11-30');
  assert.strictEqual(L.unitStatus(s, 'dm').code, 'refuerzo');
  a = [att(s, 'd4b', 1, '2026-12-01'), att(s, 'd5', 1, '2026-12-01')]; s.attempts.push(...a); L.recordCheck(s, 'dm', 's', a, '2026-12-01');
  assert.strictEqual(L.unitStatus(s, 'dm').code, 'consolidado');
});

// Reformulación
t('un error vuelve otro día con otra pregunta del mismo concepto', () => {
  const s = L.defaultState(); L.setToday('2026-11-30');
  const q = L.qById(s, 'd1'); const a = att(s, 'd1', 0.3, '2026-11-30'); s.attempts.push(a); L.registerAttemptForRetry(s, q, a);
  assert.strictEqual(s.retry.length, 1); assert.strictEqual(s.retry[0].notBefore, '2026-12-01');
  L.setToday('2026-12-01'); let pick = L.pickQuestions(s, 'dm', 3);
  assert.strictEqual(pick[0].id, 'd1b');
  // acierto inmediato el mismo día no resuelve
  const same = att(s, 'd1', 1, '2026-11-30'); L.registerAttemptForRetry(s, q, same); assert(!s.retry[0].resolved);
  const later = att(s, 'd1b', 1, '2026-12-01'); L.registerAttemptForRetry(s, L.qById(s, 'd1b'), later); assert(s.retry[0].resolved);
});
t('pickQuestions incluye una abierta cuando se pide y no repite concepto', () => {
  const s = L.defaultState(); const p = L.pickQuestions(s, 'resp1', 4, { needOpen: true });
  assert(p.some(L.isOpen)); assert.strictEqual(new Set(p.map(q => q.concept)).size, p.length);
});

// Confianza vs desempeño
t('calibración: mucha confianza y bajo desempeño → comprobación amable; poca confianza y buen desempeño → evidencia', () => {
  const s = L.defaultState();
  s.checks.push({ unit: 'cv', date: '2026-12-05', ts: 1, pct: 0.4, n: 4 }); s.selfAssess.push({ unit: 'cv', capable: 5 });
  assert.strictEqual(L.calibration(s, 'cv').kind, 'check');
  s.checks.push({ unit: 'inm', date: '2026-12-06', ts: 2, pct: 0.9, n: 4 }); s.selfAssess.push({ unit: 'inm', capable: 1 });
  assert.strictEqual(L.calibration(s, 'inm').kind, 'evidence');
});

// Plan
t('pendientes no se acumulan solos; se mueven solo por elección', () => {
  const s = L.defaultState(); L.setToday('2026-11-30');
  assert.deepStrictEqual([...L.missedUnits(s)], ['gen', 'pae', 'mi', 'am']);
  assert.deepStrictEqual([...L.planDay(s, '2026-11-30').units], ['dm']);
  L.movePending(s, 'gen', 'hoy'); assert(L.planDay(s, '2026-11-30').units.includes('gen'));
  L.movePending(s, 'pae', 'recuperacion'); assert(L.planDay(s, '2026-12-07').units.includes('pae'));
  assert(!L.missedUnits(s).includes('gen'));
});
t('recalcular desde una fecha posterior reparte temas pendientes y reserva simulacros', () => {
  const s = L.defaultState(); L.setToday('2026-12-02'); s.started.gen = '2026-11-28';
  const r = L.recalcPlan(s);
  const fut = s.plan.filter(p => p.date >= '2026-12-02');
  assert.strictEqual(fut[0].date, '2026-12-02');
  const all = fut.flatMap(p => p.units); assert(!all.includes('gen')); assert(all.includes('falt'));
  assert.strictEqual(L.planDay(s, '2026-12-08').kind, 'simulacro'); assert.strictEqual(L.planDay(s, '2026-12-09').kind, 'simulacro2');
  assert(typeof r.ok === 'boolean');
});
t('capacidad insuficiente se informa', () => { const s = L.defaultState(); L.setToday('2026-11-28'); s.availability.defaultHours = 0.5; assert.strictEqual(L.capacityReport(s).ok, false); s.availability.defaultHours = 3; assert.strictEqual(L.capacityReport(s).ok, true); });

// Recordatorios
t('agenda: máximo diario, horario de descanso, días elegidos y nada en el pasado', () => {
  const s = L.defaultState(); L.setToday('2026-11-28');
  s.settings.notif = { enabled: true, times: ['09:30', '19:00', '21:00'], days: [0, 1, 2, 3, 4, 5, 6], quietFrom: '20:30', quietTo: '08:00', max: 2 };
  const plan = L.notificationPlan(s, 30);
  assert(plan.every(p => p.time !== '21:00'));
  const perDay = {}; plan.forEach(p => perDay[p.date] = (perDay[p.date] || 0) + 1);
  assert(Object.values(perDay).every(n => n <= 2));
  assert(plan.every(p => new Date(p.at) > L.now()));
  assert(plan.some(p => p.extra.route === 'session' && p.extra.unit === 'dm' && p.date === '2026-11-30'));
  s.settings.notif.days = [1]; assert(L.notificationPlan(s, 30).every(p => L.parse(p.date).getDay() === 1));
  s.settings.notif.enabled = false; assert.strictEqual(L.notificationPlan(s, 30).length, 0);
});
t('al cambiar la fecha de examen cambia la agenda (los avisos viejos quedan obsoletos)', () => {
  const s = L.defaultState(); L.setToday('2026-11-28'); s.settings.notif.enabled = true;
  const a = L.notificationPlan(s, 30).map(p => p.date); s.dates.exam = '2026-12-05';
  const b = L.notificationPlan(s, 30).map(p => p.date);
  assert(a.includes('2026-12-08') && !b.includes('2026-12-08'));
});
t('horario de descanso que cruza medianoche', () => { assert(L.inQuiet('23:00', '22:30', '08:00')); assert(L.inQuiet('07:59', '22:30', '08:00')); assert(!L.inQuiet('08:00', '22:30', '08:00')); });

console.log(`\n${pass} pruebas OK`);
