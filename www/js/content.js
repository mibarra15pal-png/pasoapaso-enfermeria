/* Paso a Paso · Enfermería — contenido inicial.
   Niveles de validación:
   - 'transcripcion': transcripción provisional del programa (fotos).
   - 'complementario': contenido fuera del apunte, pendiente de validar con la cátedra.
   - 'pendiente': falta material; no se inventa.
   Nada de este archivo está validado por la cátedra. */
(function (P) {
  'use strict';

  const blocks = [
    { n: 1, title: 'Aspectos generales', items: ['Clínica médica', 'Enfermería hospitalaria y ambulatoria', 'Semiología', 'Signos y síntomas', 'Etiología', 'Historia natural de la enfermedad', 'Teorías de enfermería y Virginia Henderson'] },
    { n: 2, title: 'Proceso de Atención de Enfermería', items: ['Valoración', 'Diagnóstico', 'Planificación', 'Ejecución', 'Evaluación', 'Aplicación al individuo, familia y comunidad'] },
    { n: 3, title: 'Medio interno · Adulto mayor', items: ['Componentes y compartimientos', 'Homeostasis', 'Fenómenos fisicoquímicos', 'Sobrehidratación y deshidratación', 'Adulto mayor: valoración y cuidados', 'Cambios físicos, psicológicos y sociales'] },
    { n: 4, title: 'Afecciones gastrointestinales', items: ['Semiología digestiva', 'Gastritis', 'Esofagitis', 'Estudios diagnósticos y participación de enfermería', 'Resto del bloque: pendiente de verificar'], partial: true },
    { n: 5, title: 'Endocrinas y metabólicas', items: ['Diabetes mellitus: tipos, manifestaciones, diagnóstico, tratamiento, autocuidado y educación', 'Hipertiroidismo', 'Hipotiroidismo'] },
    { n: 6, title: 'Hepáticas', items: ['Hígado y vías biliares', 'Función hepática', 'Hepatitis', 'Estudios, preparación y cuidados'] },
    { n: 7, title: 'Respiratorias', items: ['Valoración y métodos diagnósticos', 'Espirometría', 'Radiografía', 'Broncoscopia', 'Pleuresía', 'Bronquitis', 'Asma', 'Enfisema', 'Bronquiectasias', 'Neumonía', 'Tuberculosis'] },
    { n: 8, title: 'Cardiovasculares', items: ['Factores de riesgo', 'Prevención', 'Insuficiencia cardíaca', 'Hipertensión arterial'] },
    { n: 9, title: 'Sistema inmunitario y colagenopatías', items: ['Bases del sistema inmunitario', 'Artritis reumatoidea', 'Lupus eritematoso', 'Fiebre reumática'] },
    { n: 10, title: 'Hoja faltante', items: [], missing: true }
  ];

  // Unidades de estudio (lo que se planifica y se evalúa)
  const units = [
    { id: 'gen', block: 1, title: 'Aspectos generales y Virginia Henderson', short: 'Generales y Henderson', est: 120, diagram: null, diseases: [] },
    { id: 'pae', block: 2, title: 'Proceso de Atención de Enfermería (PAE)', short: 'PAE', est: 90, diagram: 'pae', diseases: [] },
    { id: 'mi', block: 3, title: 'Medio interno', short: 'Medio interno', est: 90, diagram: 'liquidos', diseases: ['Deshidratación', 'Sobrehidratación'] },
    { id: 'am', block: 3, title: 'Adulto mayor', short: 'Adulto mayor', est: 60, diagram: null, diseases: [] },
    { id: 'dm', block: 5, title: 'Diabetes mellitus', short: 'Diabetes', est: 150, diagram: 'glucemia', diseases: ['Diabetes mellitus'] },
    { id: 'tir', block: 5, title: 'Hipertiroidismo e hipotiroidismo', short: 'Tiroides', est: 90, diagram: 'tiroides', diseases: ['Hipertiroidismo', 'Hipotiroidismo'] },
    { id: 'dig', block: 4, title: 'Afecciones gastrointestinales', short: 'Digestivo', est: 90, diagram: null, diseases: ['Gastritis', 'Esofagitis / reflujo'], partial: true },
    { id: 'hep', block: 6, title: 'Afecciones hepáticas', short: 'Hepáticas', est: 120, diagram: 'higado', diseases: ['Hepatitis'] },
    { id: 'resp1', block: 7, title: 'Respiratorio: valoración, estudios y obstructivas', short: 'Resp. obstructivo', est: 150, diagram: 'alveolos', diseases: ['Asma', 'Enfisema', 'Bronquitis', 'Bronquiectasias'] },
    { id: 'resp2', block: 7, title: 'Respiratorio: neumonía, tuberculosis y pleuresía', short: 'Neumonía y TB', est: 120, diagram: 'alveolos', diseases: ['Neumonía', 'Tuberculosis', 'Pleuresía'] },
    { id: 'cv', block: 8, title: 'Cardiovasculares', short: 'Cardiovascular', est: 150, diagram: 'corazon', diseases: ['Insuficiencia cardíaca', 'Hipertensión arterial'] },
    { id: 'inm', block: 9, title: 'Sistema inmunitario y colagenopatías', short: 'Inmunidad', est: 120, diagram: 'inmune', diseases: ['Artritis reumatoidea', 'Lupus eritematoso', 'Fiebre reumática'] },
    { id: 'falt', block: 10, title: 'Hoja faltante del programa', short: 'Hoja faltante', est: 120, diagram: null, diseases: [], missing: true }
  ];

  const diseaseSections = [
    'Definición', 'Causas y factores de riesgo', 'Fisiopatología', 'Signos y síntomas',
    'Diagnóstico y preparación para estudios', 'Principios de tratamiento',
    'Enfermería: valoración, prioridades, intervenciones, educación y evaluación'
  ];

  // Plan propuesto (editable)
  const plan = [
    { date: '2026-11-28', units: ['gen'], kind: 'estudio' },
    { date: '2026-11-29', units: ['pae', 'mi', 'am'], kind: 'estudio' },
    { date: '2026-11-30', units: ['dm'], kind: 'estudio' },
    { date: '2026-12-01', units: ['tir', 'dig'], kind: 'estudio' },
    { date: '2026-12-02', units: ['hep'], kind: 'estudio' },
    { date: '2026-12-03', units: ['resp1'], kind: 'estudio' },
    { date: '2026-12-04', units: ['resp2'], kind: 'estudio' },
    { date: '2026-12-05', units: ['cv'], kind: 'estudio' },
    { date: '2026-12-06', units: ['inm'], kind: 'estudio' },
    { date: '2026-12-07', units: ['falt'], kind: 'recuperacion' },
    { date: '2026-12-08', units: [], kind: 'simulacro' },
    { date: '2026-12-09', units: [], kind: 'simulacro2' },
    { date: '2026-12-10', units: [], kind: 'repaso' }
  ];

  // Videos preseleccionados: NO verificados. 'meta' = título/canal recuperados de metadatos.
  const videos = [
    { id: 'gDXoDaYyQUU', unit: 'gen', topic: 'Virginia Henderson: modelo de las 14 necesidades', author: 'Psic. Ana Peralta', check: 'seleccionado',
      observe: 'Cómo define la independencia y las 14 necesidades. Ojo: incluye una adaptación para su curso; contrastá con tu apunte.',
      covers: 'Teorías de enfermería · Virginia Henderson', missing: 'Semiología, etiología e historia natural de la enfermedad.' },
    { id: 'R63MWdyg3Qc', unit: 'mi', topic: 'Homeostasis', author: 'Fisiología, Facultad de Medicina UNAM', check: 'seleccionado',
      observe: 'Concepto de medio interno y retroalimentación negativa con un ejemplo.',
      covers: 'Homeostasis', missing: 'Compartimientos, fenómenos fisicoquímicos, deshidratación y sobrehidratación.' },
    { id: '8yK_WChvSCU', unit: 'dm', topic: 'Fisiopatología de la diabetes mellitus', author: 'Eric Crocci, UNLP', check: 'seleccionado',
      observe: 'Diferencia entre déficit de insulina y resistencia a la insulina.',
      covers: 'Fisiopatología y tipos', missing: 'Tratamiento, cuidados, autocuidado y educación: completar con material de cátedra.' },
    { id: 'sPyDJRGB1eI', unit: 'tir', topic: 'Hipertiroidismo', author: 'Dr. Alberto Sanagustín', check: 'meta',
      metaTitle: 'HIPERTIROIDISMO (causas, síntomas, diagnóstico, fisiopatología y tratamiento)',
      observe: 'Signos por exceso de hormona tiroidea y cómo se interpreta TSH/T4.',
      covers: 'Hipertiroidismo', missing: 'Hipotiroidismo y cuidados de enfermería.' },
    { id: 'Z48htX6DAhU', unit: 'dig', topic: 'Reflujo gastroesofágico', author: 'Dr. Alberto Sanagustín', check: 'seleccionado',
      observe: 'Mecanismo del reflujo y relación con la esofagitis.',
      covers: 'Recurso parcial del bloque digestivo (esofagitis/reflujo)', missing: 'Gastritis, semiología digestiva y estudios.' },
    { id: '_t8BI95PCH0', unit: 'hep', topic: 'Hepatitis', author: 'Hospital Clínic de Barcelona', check: 'seleccionado',
      observe: 'Introducción y experiencia del paciente.',
      covers: 'Hepatitis (introducción)', missing: 'Función hepática, estudios, preparación y cuidados.' },
    { id: 'V4GZM5fZhMg', unit: 'resp1', topic: 'EPOC', author: 'Hospital Clínic de Barcelona', check: 'seleccionado',
      observe: 'Causas, síntomas persistentes y por qué la obstrucción no es totalmente reversible.',
      covers: 'Enfisema y bronquitis (EPOC)', missing: 'Asma, bronquiectasias y estudios diagnósticos.' },
    { id: 'unPD7GH1ANs', unit: 'resp2', topic: 'Neumonía', author: 'Hospital Clínic de Barcelona', check: 'seleccionado',
      observe: 'Síntomas, signos de alarma y prevención.',
      covers: 'Neumonía', missing: 'Tuberculosis y pleuresía.' },
    { id: 'LR_Hwy5ngfo', unit: 'cv', topic: 'Insuficiencia cardíaca', author: 'Eric Crocci, UNLP', check: 'seleccionado',
      observe: 'Diferencia entre congestión pulmonar y sistémica.',
      covers: 'Insuficiencia cardíaca', missing: 'Cuidados y educación de enfermería.' },
    { id: 'zlGXYq0Obsk', unit: 'cv', topic: 'Hipertensión arterial', author: 'Alejandra Yeves, UNLP', check: 'seleccionado',
      observe: 'Definición, factores de riesgo y daño de órgano blanco.',
      covers: 'Hipertensión arterial', missing: 'Técnica de toma de presión y educación.' },
    { id: 't2QV1qVKMUc', unit: 'inm', topic: 'Enfermedades autoinmunes', author: 'Fundación Valle del Lili', check: 'seleccionado',
      observe: 'Priorizá artritis reumatoidea y lupus; Sjögren es complementario.',
      covers: 'Artritis reumatoidea y lupus', missing: 'Bases del sistema inmunitario y fiebre reumática.' }
  ];

  const pendingResources = ['PAE', 'Adulto mayor', 'Hipotiroidismo', 'Asma', 'Tuberculosis', 'Fiebre reumática', 'Estudios diagnósticos'];

  /* Banco de preguntas COMPLEMENTARIO: escrito para la app, no validado por la cátedra.
     'ref' indica dónde validarlo, no una cita textual. */
  const R = {
    brunner: 'Brunner y Suddarth, Enfermería medicoquirúrgica (capítulo correspondiente)',
    henderson: 'Henderson V., Principios básicos de los cuidados de enfermería (CIE)',
    nanda: 'NANDA-I, Diagnósticos enfermeros (edición vigente)',
    leavell: 'Leavell y Clark, historia natural de la enfermedad',
    ada: 'American Diabetes Association, Standards of Care in Diabetes (edición vigente)',
    gina: 'GINA, Global Strategy for Asthma (edición vigente)',
    gold: 'GOLD, Global Strategy for COPD (edición vigente)',
    tb: 'Ministerio de Salud de la Nación, guía de tuberculosis / OMS',
    fisio: 'Guyton y Hall o Silverthorn, Fisiología (líquidos corporales y homeostasis)'
  };

  const q = [];
  function add(o) { o.level = 'complementario'; q.push(o); }

  // ---------- Aspectos generales ----------
  add({ id: 'g1', unit: 'gen', concept: 'signo-sintoma', type: 'short',
    prompt: '¿Qué diferencia hay entre un signo y un síntoma? Dá un ejemplo de cada uno.',
    hint: 'Pensá quién lo percibe: la persona o quien la examina.',
    expected: 'Signo: manifestación objetiva que observa o mide quien examina (fiebre medida, taquicardia, ictericia). Síntoma: manifestación subjetiva que refiere la persona (dolor, náuseas, mareo).',
    criteria: ['Define el signo como objetivo / observable o medible', 'Define el síntoma como subjetivo / referido por la persona', 'Da un ejemplo correcto de cada uno'],
    explanation: 'La semiología distingue lo que la persona siente (síntoma) de lo que puede comprobarse al examinar (signo).', ref: R.brunner });
  add({ id: 'g1b', unit: 'gen', concept: 'signo-sintoma', type: 'mc',
    prompt: 'Una paciente refiere que “le falta el aire”. Esa manifestación es…',
    options: ['Un síntoma', 'Un signo', 'Un síndrome', 'La etiología'], answer: 0,
    explanation: 'La disnea referida es subjetiva: es un síntoma. Una frecuencia respiratoria medida de 28/min sería un signo.', ref: R.brunner });
  add({ id: 'g2', unit: 'gen', concept: 'etiologia', type: 'mc',
    prompt: 'La etiología estudia…',
    options: ['Las causas de la enfermedad', 'Los signos de la enfermedad', 'El pronóstico', 'El tratamiento'], answer: 0,
    explanation: 'Etiología = estudio de las causas. Los signos y síntomas pertenecen a la semiología.', ref: R.brunner });
  add({ id: 'g3', unit: 'gen', concept: 'historia-natural', type: 'short',
    prompt: 'Nombrá los dos períodos de la historia natural de la enfermedad y un nivel de prevención que corresponda a cada uno.',
    expected: 'Período prepatogénico → prevención primaria (promoción de la salud y protección específica, ej. vacunas). Período patogénico → prevención secundaria (diagnóstico precoz y tratamiento oportuno) y terciaria (limitar el daño y rehabilitar).',
    criteria: ['Nombra el período prepatogénico', 'Nombra el período patogénico', 'Asocia la prevención primaria al prepatogénico', 'Asocia la secundaria o terciaria al patogénico'],
    explanation: 'El modelo de Leavell y Clark ubica los niveles de prevención según el momento de la historia natural.', ref: R.leavell });
  add({ id: 'g4', unit: 'gen', concept: 'henderson-necesidades', type: 'short',
    prompt: 'Según Virginia Henderson, ¿cuántas necesidades básicas hay? Nombrá al menos cinco.',
    hint: 'Empezá por las fisiológicas: respirar, comer…',
    expected: 'Son 14: respirar normalmente; comer y beber; eliminar; moverse y mantener la postura; dormir y descansar; vestirse y desvestirse; mantener la temperatura; higiene y protección de la piel; evitar peligros; comunicarse; vivir según creencias y valores; trabajar y realizarse; actividades recreativas; aprender.',
    criteria: ['Indica que son 14', 'Nombra al menos cinco correctamente'],
    explanation: 'El modelo organiza la valoración en 14 necesidades; la dependencia en cualquiera orienta los cuidados.', ref: R.henderson });
  add({ id: 'g5', unit: 'gen', concept: 'henderson-rol', type: 'mc',
    prompt: 'En el modelo de Henderson, la función propia de enfermería es…',
    options: ['Asistir a la persona en las actividades que haría sola si tuviera la fuerza, la voluntad o el conocimiento, ayudándola a ganar independencia', 'Diagnosticar enfermedades y prescribir tratamientos', 'Cumplir exclusivamente las indicaciones médicas', 'Atender solo a personas hospitalizadas'], answer: 0,
    explanation: 'Henderson define el rol de enfermería como suplencia o ayuda orientada a la independencia de la persona, sana o enferma.', ref: R.henderson });
  add({ id: 'g6', unit: 'gen', concept: 'henderson-fuentes', type: 'short',
    prompt: '¿Cuáles son las tres fuentes de dificultad (causas de dependencia) que describe Henderson?',
    expected: 'Falta de fuerza, falta de conocimiento y falta de voluntad.',
    criteria: ['Fuerza', 'Conocimiento', 'Voluntad'],
    explanation: 'Identificar la fuente de dificultad orienta la intervención: suplir, enseñar o motivar.', ref: R.henderson });

  // ---------- PAE ----------
  add({ id: 'p1', unit: 'pae', concept: 'pae-etapas', type: 'short',
    prompt: 'Enumerá en orden las cinco etapas del PAE.',
    expected: 'Valoración, diagnóstico, planificación, ejecución y evaluación.',
    criteria: ['Nombra las cinco etapas', 'Las ordena correctamente'],
    explanation: 'Es un proceso cíclico: la evaluación puede llevar a revisar la valoración.', ref: R.nanda });
  add({ id: 'p1b', unit: 'pae', concept: 'pae-etapas', type: 'mc',
    prompt: '¿En qué etapa del PAE se recogen datos subjetivos y objetivos?',
    options: ['Valoración', 'Diagnóstico', 'Ejecución', 'Evaluación'], answer: 0,
    explanation: 'La valoración recoge, valida y organiza datos; el diagnóstico los interpreta.', ref: R.nanda });
  add({ id: 'p2', unit: 'pae', concept: 'pae-dx', type: 'short',
    prompt: '¿Qué diferencia hay entre un diagnóstico de enfermería y un diagnóstico médico? Dá un ejemplo.',
    expected: 'El diagnóstico de enfermería describe la respuesta de la persona, familia o comunidad a un problema de salud o proceso vital, que enfermería aborda de forma independiente (ej. “Patrón respiratorio ineficaz”). El médico identifica la enfermedad (ej. “Neumonía”).',
    criteria: ['Respuesta humana vs. enfermedad', 'Menciona el abordaje independiente de enfermería', 'Ejemplo correcto'],
    explanation: 'Dos personas con la misma enfermedad pueden tener diagnósticos de enfermería distintos.', ref: R.nanda });
  add({ id: 'p3', unit: 'pae', concept: 'pae-objetivos', type: 'short',
    prompt: '¿Qué características debe tener un objetivo (resultado esperado) en la planificación?',
    expected: 'Centrado en la persona, observable o medible, realista, con un plazo definido.',
    criteria: ['Centrado en la persona', 'Medible / observable', 'Realista', 'Con plazo'],
    explanation: 'Sin un objetivo medible no se puede evaluar si el plan funcionó.', ref: R.nanda });
  add({ id: 'p4', unit: 'pae', concept: 'pae-evaluacion', type: 'mc',
    prompt: 'Al evaluar, el objetivo no se cumplió. ¿Qué corresponde?',
    options: ['Revisar las etapas anteriores y reformular el plan', 'Dar el plan por finalizado', 'Repetir las mismas intervenciones sin cambios', 'Cambiar el diagnóstico médico'], answer: 0,
    explanation: 'La evaluación retroalimenta el proceso: se revisa la valoración, el diagnóstico o las intervenciones.', ref: R.nanda });
  add({ id: 'p5', unit: 'pae', concept: 'pae-caso', type: 'case',
    prompt: 'Caso: mujer de 70 años internada. Refiere que le falta el aire al caminar hasta el baño. FR 26/min, SatO2 91 %, se la ve ansiosa. Proponé un dato de valoración, un diagnóstico de enfermería, un objetivo y dos intervenciones.',
    expected: 'Valoración: FR, SatO2, disnea de esfuerzo, uso de músculos accesorios. Diagnóstico: Intolerancia a la actividad r/c desequilibrio entre aporte y demanda de oxígeno m/p disnea al esfuerzo. Objetivo: en 48 h deambulará hasta el baño con FR y SatO2 dentro de los valores indicados. Intervenciones: posición semisentada, oxígeno según indicación médica, planificar actividades con descansos, controlar signos vitales y saturación, enseñar respiración controlada.',
    criteria: ['Dato de valoración pertinente', 'Diagnóstico en formato problema + relacionado con + manifestado por', 'Objetivo medible y con plazo', 'Dos intervenciones pertinentes', 'Incluye control de saturación / signos vitales'],
    critical: true, pitfalls: ['No controlar la saturación ni los signos vitales ante disnea', 'Indicar oxígeno sin indicación médica o sin control'],
    explanation: 'El caso integra las etapas: lo valorado sostiene el diagnóstico y el objetivo permite evaluar.', ref: R.nanda });

  // ---------- Medio interno ----------
  add({ id: 'm1', unit: 'mi', concept: 'act', type: 'short',
    prompt: 'En un adulto, ¿qué porcentaje aproximado del peso es agua y cómo se reparte entre los compartimientos?',
    expected: 'Alrededor del 60 % del peso. Dos tercios intracelular (≈40 % del peso) y un tercio extracelular (≈20 %): intersticial ≈15 % y plasma ≈5 %. Varía con la edad, el sexo y la grasa corporal.',
    criteria: ['≈60 % del peso', '2/3 intracelular', '1/3 extracelular', 'Divide extracelular en intersticial y plasma'],
    explanation: 'Los valores son aproximados; en adultos mayores el agua corporal es menor.', ref: R.fisio, diagram: 'liquidos' });
  add({ id: 'm1b', unit: 'mi', concept: 'act', type: 'mc',
    prompt: 'El líquido intracelular representa aproximadamente…',
    options: ['Dos tercios del agua corporal total', 'Un tercio del agua corporal total', 'La mitad del plasma', 'El 5 % del peso'], answer: 0,
    explanation: 'El intracelular es el mayor compartimiento (≈2/3). El plasma es ≈5 % del peso.', ref: R.fisio });
  add({ id: 'm2', unit: 'mi', concept: 'homeostasis', type: 'short',
    prompt: 'Definí homeostasis y explicá la retroalimentación negativa con un ejemplo.',
    expected: 'Homeostasis: mantenimiento relativamente constante del medio interno. Retroalimentación negativa: la respuesta se opone al cambio (ej. sube la glucemia → se libera insulina → baja la glucemia).',
    criteria: ['Define homeostasis como estabilidad relativa del medio interno', 'Explica que la respuesta se opone al cambio', 'Ejemplo correcto'],
    explanation: 'La mayoría de los sistemas de control fisiológico funcionan por retroalimentación negativa.', ref: R.fisio });
  add({ id: 'm3', unit: 'mi', concept: 'osmosis', type: 'mc',
    prompt: 'La ósmosis es el movimiento de…',
    options: ['Agua a través de una membrana semipermeable hacia donde hay mayor concentración de solutos', 'Solutos desde donde hay más concentración hacia donde hay menos', 'Sustancias con gasto de energía (ATP)', 'Líquido por diferencia de presión hidrostática'], answer: 0,
    explanation: 'En la ósmosis se mueve el agua; en la difusión se mueven los solutos a favor de su gradiente.', ref: R.fisio });
  add({ id: 'm3b', unit: 'mi', concept: 'osmosis', type: 'short',
    prompt: 'Explicá con tus palabras la diferencia entre ósmosis y difusión.',
    expected: 'Ósmosis: pasa agua a través de una membrana semipermeable hacia el lado con más solutos. Difusión: pasan solutos (o gases) desde donde hay mayor concentración hacia donde hay menor, sin gasto de energía.',
    criteria: ['Ósmosis = movimiento de agua', 'Difusión = movimiento de solutos a favor del gradiente'],
    explanation: 'Ambos son pasivos; cambia qué se mueve.', ref: R.fisio });
  add({ id: 'm4', unit: 'mi', concept: 'deshidratacion', type: 'short',
    prompt: 'Nombrá cuatro signos o síntomas de deshidratación y dos controles de enfermería.',
    expected: 'Sed, mucosas secas, oliguria u orina concentrada, taquicardia, hipotensión, pliegue cutáneo persistente, pérdida de peso, alteración de la conciencia. Controles: balance de ingresos y egresos, peso diario, signos vitales, diuresis, estado de mucosas y de conciencia.',
    criteria: ['Al menos cuatro manifestaciones correctas', 'Al menos dos controles pertinentes (balance, peso, signos vitales, diuresis)'],
    explanation: 'El balance hídrico y el peso diario permiten seguir la evolución objetivamente.', ref: R.brunner });
  add({ id: 'm5', unit: 'mi', concept: 'sobrehidratacion', type: 'mc',
    prompt: '¿Cuál de estos hallazgos sugiere sobrehidratación?',
    options: ['Edemas y aumento rápido de peso', 'Mucosas secas', 'Pliegue cutáneo persistente', 'Orina muy concentrada'], answer: 0,
    explanation: 'La sobrecarga de volumen puede dar edemas, aumento de peso, ingurgitación yugular y crepitantes.', ref: R.brunner });

  // ---------- Adulto mayor ----------
  add({ id: 'a1', unit: 'am', concept: 'am-cambios', type: 'short',
    prompt: 'Mencioná un cambio físico, uno psicológico y uno social frecuentes en el adulto mayor.',
    expected: 'Físico: menor masa muscular, menor agudeza visual o auditiva, menos agua corporal, piel más fina. Psicológico: enlentecimiento del procesamiento, adaptación a pérdidas. Social: jubilación, cambio de roles, riesgo de aislamiento.',
    criteria: ['Cambio físico correcto', 'Cambio psicológico correcto', 'Cambio social correcto'],
    explanation: 'La valoración del adulto mayor es integral: física, psicológica y social.', ref: R.brunner });
  add({ id: 'a2', unit: 'am', concept: 'am-caidas', type: 'short',
    prompt: 'Nombrá tres medidas de enfermería para prevenir caídas en un adulto mayor internado.',
    expected: 'Valorar el riesgo con una escala, cama baja y frenada, timbre al alcance, buena iluminación, calzado antideslizante, acompañar la deambulación, revisar fármacos que causen mareo o hipotensión.',
    criteria: ['Valora el riesgo', 'Dos medidas ambientales o de acompañamiento pertinentes', 'Considera fármacos u ortostatismo'],
    explanation: 'Las caídas combinan factores de la persona, del entorno y de la medicación.', ref: R.brunner });
  add({ id: 'a3', unit: 'am', concept: 'am-deshidratacion', type: 'mc',
    prompt: '¿Por qué el adulto mayor tiene más riesgo de deshidratación?',
    options: ['Tiene menos agua corporal y menor sensación de sed', 'Tiene más agua corporal', 'Orina menos siempre', 'Tiene mayor sensación de sed'], answer: 0,
    explanation: 'Menor agua total y menor percepción de sed favorecen la deshidratación.', ref: R.fisio });

  // ---------- Diabetes ----------
  add({ id: 'd1', unit: 'dm', concept: 'dm-tipos', type: 'short',
    prompt: 'Diferenciá la diabetes tipo 1 y la tipo 2 según su mecanismo principal.',
    expected: 'Tipo 1: destrucción autoinmune de las células beta → déficit absoluto de insulina; requiere insulina. Tipo 2: resistencia a la insulina con déficit relativo y progresivo de secreción; asociada a sobrepeso, sedentarismo y antecedentes familiares.',
    criteria: ['Tipo 1: déficit absoluto por destrucción de células beta', 'Tipo 2: resistencia a la insulina / déficit relativo', 'Menciona factores asociados o necesidad de insulina'],
    explanation: 'El mecanismo explica el tratamiento: la tipo 1 siempre necesita insulina.', ref: R.ada, diagram: 'glucemia' });
  add({ id: 'd1b', unit: 'dm', concept: 'dm-tipos', type: 'mc',
    prompt: 'La resistencia a la insulina es el mecanismo central de…',
    options: ['La diabetes tipo 2', 'La diabetes tipo 1', 'El hipotiroidismo', 'La hipoglucemia'], answer: 0,
    explanation: 'En la tipo 2 predomina la resistencia; en la tipo 1, la falta de producción.', ref: R.ada });
  add({ id: 'd2', unit: 'dm', concept: 'dm-dx', type: 'short',
    prompt: 'Nombrá los criterios de laboratorio para diagnosticar diabetes.',
    expected: 'Glucemia en ayunas ≥126 mg/dL; glucemia ≥200 mg/dL a las 2 h de una sobrecarga oral de 75 g; HbA1c ≥6,5 %; glucemia al azar ≥200 mg/dL con síntomas clásicos. Sin síntomas, se confirma con una segunda determinación.',
    criteria: ['Ayunas ≥126 mg/dL', 'PTOG 2 h ≥200 mg/dL', 'HbA1c ≥6,5 %', 'Azar ≥200 con síntomas', 'Confirmación si no hay síntomas'],
    explanation: 'Verificá con tu apunte: los criterios pueden presentarse con matices según la guía usada.', ref: R.ada });
  add({ id: 'd3', unit: 'dm', concept: 'dm-sintomas', type: 'mc',
    prompt: '¿Cuál de estos grupos corresponde a síntomas clásicos de hiperglucemia?',
    options: ['Poliuria, polidipsia, polifagia y pérdida de peso', 'Bradicardia, frío y constipación', 'Sudoración, temblor y confusión', 'Fiebre, tos y expectoración'], answer: 0,
    explanation: 'Sudoración, temblor y confusión sugieren hipoglucemia; no confundirlas.', ref: R.ada });
  add({ id: 'd4', unit: 'dm', concept: 'hipoglucemia', type: 'case',
    prompt: 'Caso: paciente con diabetes tratado con insulina, sudoroso, tembloroso y algo confuso, pero puede tragar. Glucemia capilar 58 mg/dL. ¿Qué hacés y en qué orden?',
    expected: 'Reconocer hipoglucemia (<70 mg/dL). Consciente y con deglución conservada: dar 15–20 g de hidratos de carbono de absorción rápida (jugo, azúcar disuelta, tabletas de glucosa). Recontrolar a los 15 min y repetir si sigue <70. Al normalizarse, colación si falta para la comida. Avisar al médico y registrar. Si no puede tragar o pierde la conciencia: nada por boca; glucosa endovenosa o glucagón según indicación o protocolo.',
    criteria: ['Reconoce hipoglucemia', 'Da 15–20 g de hidratos de absorción rápida por boca porque puede tragar', 'Recontrola a los 15 minutos', 'Avisa y registra', 'Diferencia la conducta si no puede tragar'],
    critical: true, pitfalls: ['Administrar insulina', 'Dar algo por boca a una persona que no puede tragar o está inconsciente', 'No recontrolar la glucemia'],
    explanation: 'Es la “regla 15-15”. La hipoglucemia es una urgencia: tratarla primero y después buscar la causa.', ref: R.ada });
  add({ id: 'd4b', unit: 'dm', concept: 'hipoglucemia', type: 'mc',
    prompt: 'Un paciente con diabetes está inconsciente y su glucemia capilar es 40 mg/dL. ¿Qué NO se debe hacer?',
    options: ['Darle líquidos azucarados por boca', 'Pedir ayuda y avisar al médico', 'Preparar glucosa endovenosa o glucagón según indicación', 'Controlar vía aérea y signos vitales'], answer: 0,
    critical: true, pitfalls: ['Elegir dar líquidos por boca a un paciente inconsciente'],
    explanation: 'Por boca hay riesgo de aspiración. Se trata por vía endovenosa o con glucagón según indicación.', ref: R.ada });
  add({ id: 'd5', unit: 'dm', concept: 'dm-educacion', type: 'short',
    prompt: 'Nombrá cuatro temas de educación para el autocuidado de una persona con diabetes.',
    expected: 'Automonitoreo de glucemia; técnica y rotación de sitios de insulina; reconocer y tratar hipo e hiperglucemia; plan alimentario; actividad física; cuidado diario de los pies; adherencia y controles periódicos (ojos, riñón); qué hacer en días de enfermedad.',
    criteria: ['Automonitoreo', 'Insulina o medicación (técnica, horarios)', 'Hipo/hiperglucemia', 'Pies, alimentación o actividad física'],
    explanation: 'La educación busca que la persona gane independencia en su cuidado (enlace con Henderson).', ref: R.ada });
  add({ id: 'd6', unit: 'dm', concept: 'dm-pies', type: 'mc',
    prompt: 'En el cuidado de los pies de una persona con diabetes, ¿qué se recomienda?',
    options: ['Inspeccionarlos a diario y secar bien entre los dedos', 'Calentarlos con bolsa de agua caliente', 'Caminar descalzo para fortalecerlos', 'Cortar callos con elementos filosos'], answer: 0,
    explanation: 'Por la neuropatía, puede no sentir quemaduras ni heridas: inspección diaria y protección.', ref: R.ada });

  // ---------- Tiroides ----------
  add({ id: 'h1', unit: 'tir', concept: 'eje-tiroideo', type: 'short',
    prompt: 'Explicá el eje hipotálamo–hipófisis–tiroides y su retroalimentación.',
    expected: 'El hipotálamo libera TRH → la hipófisis libera TSH → la tiroides produce T3 y T4. Cuando T3/T4 aumentan, inhiben la liberación de TRH y TSH (retroalimentación negativa).',
    criteria: ['TRH → TSH → T3/T4 en orden', 'Retroalimentación negativa de T3/T4'],
    explanation: 'Entender el eje permite interpretar el laboratorio: TSH alta suele indicar tiroides que produce poco.', ref: R.fisio, diagram: 'tiroides' });
  add({ id: 'h2', unit: 'tir', concept: 'hiper-vs-hipo', type: 'short',
    prompt: 'Compará hipertiroidismo e hipotiroidismo: dos signos o síntomas de cada uno.',
    expected: 'Hipertiroidismo: taquicardia/palpitaciones, pérdida de peso con apetito aumentado, intolerancia al calor, sudoración, temblor, nerviosismo, exoftalmos (Graves). Hipotiroidismo: bradicardia, aumento de peso, intolerancia al frío, piel seca, constipación, cansancio, enlentecimiento.',
    criteria: ['Dos manifestaciones correctas de hipertiroidismo', 'Dos manifestaciones correctas de hipotiroidismo', 'No las mezcla'],
    explanation: 'Truco: el hiper “acelera” el metabolismo; el hipo lo “enlentece”.', ref: R.brunner });
  add({ id: 'h3', unit: 'tir', concept: 'tir-lab', type: 'mc',
    prompt: 'En el hipertiroidismo primario, el laboratorio típico muestra…',
    options: ['TSH baja y T4 libre alta', 'TSH alta y T4 libre baja', 'TSH alta y T4 libre alta', 'TSH y T4 normales'], answer: 0,
    explanation: 'El exceso de T4 frena la hipófisis: la TSH baja.', ref: R.fisio });
  add({ id: 'h3b', unit: 'tir', concept: 'tir-lab', type: 'mc',
    prompt: 'En el hipotiroidismo primario, el laboratorio típico muestra…',
    options: ['TSH alta y T4 libre baja', 'TSH baja y T4 libre alta', 'TSH baja y T4 libre baja', 'TSH y T4 altas'], answer: 0,
    explanation: 'Con poca T4 no hay freno: la hipófisis aumenta la TSH.', ref: R.fisio });
  add({ id: 'h4', unit: 'tir', concept: 'levotiroxina', type: 'short',
    prompt: 'Nombrá dos indicaciones de educación para una persona con hipotiroidismo tratada con levotiroxina.',
    expected: 'Tomarla en ayunas, todos los días a la misma hora, separada de alimentos y de otros medicamentos (según indicación); no suspenderla; controles de TSH; consultar ante palpitaciones o nerviosismo (posible exceso).',
    criteria: ['En ayunas / separada de alimentos', 'Regularidad y no suspender', 'Controles o signos de exceso'],
    explanation: 'La absorción mejora en ayunas; el tratamiento suele ser crónico.', ref: R.brunner });

  // ---------- Digestivo ----------
  add({ id: 'dg1', unit: 'dig', concept: 'gastritis', type: 'short',
    prompt: '¿Qué es la gastritis? Nombrá dos causas frecuentes.',
    expected: 'Inflamación de la mucosa gástrica. Causas: Helicobacter pylori, antiinflamatorios no esteroides (AINE), alcohol, estrés fisiológico grave.',
    criteria: ['Inflamación de la mucosa gástrica', 'Dos causas correctas'],
    explanation: 'Identificar la causa orienta la educación (ej. uso de AINE).', ref: R.brunner });
  add({ id: 'dg2', unit: 'dig', concept: 'erge', type: 'short',
    prompt: '¿Qué es el reflujo gastroesofágico y qué relación tiene con la esofagitis?',
    expected: 'Es el paso del contenido gástrico al esófago; se habla de enfermedad cuando causa síntomas o complicaciones. La esofagitis es la inflamación de la mucosa esofágica, que el reflujo puede provocar.',
    criteria: ['Define reflujo', 'Define esofagitis como inflamación del esófago', 'Relaciona reflujo como causa posible'],
    explanation: 'No todo reflujo es enfermedad; importa la frecuencia y si produce daño.', ref: R.brunner });
  add({ id: 'dg3', unit: 'dig', concept: 'erge-educ', type: 'short',
    prompt: 'Nombrá tres recomendaciones para una persona con reflujo gastroesofágico.',
    expected: 'Elevar la cabecera; no acostarse 2–3 h después de comer; comidas fraccionadas; evitar alimentos que empeoren sus síntomas; descenso de peso si corresponde; dejar de fumar; evitar ropa ajustada.',
    criteria: ['Tres recomendaciones correctas'],
    explanation: 'Son medidas posturales y de hábitos que reducen el reflujo.', ref: R.brunner });
  add({ id: 'dg4', unit: 'dig', concept: 'vef', type: 'short',
    prompt: '¿Qué preparación y cuidados posteriores requiere una videoendoscopía digestiva alta?',
    expected: 'Antes: ayuno según protocolo, consentimiento informado, retirar prótesis dentales, informar medicación (ej. anticoagulantes), acompañante si hay sedación. Después: nada por boca hasta que vuelva el reflejo de deglución; controlar signos vitales y signos de complicación (dolor intenso, sangrado).',
    criteria: ['Ayuno', 'Consentimiento', 'Prótesis o medicación', 'Nada por boca hasta recuperar deglución', 'Vigilar complicaciones'],
    critical: true, pitfalls: ['Dar líquidos antes de que vuelva el reflejo de deglución'],
    explanation: 'La anestesia faríngea aumenta el riesgo de aspiración. Respetá el protocolo de tu institución.', ref: R.brunner });

  // ---------- Hepáticas ----------
  add({ id: 'hp1', unit: 'hep', concept: 'higado-funciones', type: 'short',
    prompt: 'Nombrá cuatro funciones del hígado.',
    expected: 'Metabolismo de la glucosa (glucógeno), síntesis de proteínas (albúmina, factores de coagulación), producción de bilis, metabolismo de fármacos y del amoníaco (urea), metabolismo de la bilirrubina, almacenamiento de vitaminas y hierro.',
    criteria: ['Cuatro funciones correctas'],
    explanation: 'Si falla la síntesis aparecen hipoalbuminemia y alteraciones de la coagulación.', ref: R.brunner, diagram: 'higado' });
  add({ id: 'hp2', unit: 'hep', concept: 'hepatitis-transmision', type: 'short',
    prompt: '¿Cómo se transmiten principalmente las hepatitis A, B y C?',
    expected: 'A: fecal-oral (agua o alimentos contaminados). B: sangre, relaciones sexuales y vertical (perinatal). C: principalmente por sangre (material compartido, pinchazos, transfusiones sin control).',
    criteria: ['A: fecal-oral', 'B: sangre, sexual y vertical', 'C: sanguínea'],
    critical: true, pitfalls: ['Omitir la vía sanguínea en B o C (riesgo laboral)'],
    explanation: 'Define las medidas: higiene en A; bioseguridad y vacunación en B.', ref: R.brunner });
  add({ id: 'hp3', unit: 'hep', concept: 'hepatitis-vacuna', type: 'mc',
    prompt: '¿Para qué hepatitis virales hay vacuna disponible?',
    options: ['A y B', 'B y C', 'Solo C', 'A, B y C'], answer: 0,
    explanation: 'No hay vacuna para la hepatitis C.', ref: R.brunner });
  add({ id: 'hp4', unit: 'hep', concept: 'ictericia', type: 'mc',
    prompt: 'La ictericia se debe al aumento de… y suele observarse primero en…',
    options: ['Bilirrubina · escleróticas', 'Albúmina · uñas', 'Urea · piel de las manos', 'Glucosa · mucosa oral'], answer: 0,
    explanation: 'La bilirrubina tiñe piel y mucosas; las escleróticas lo muestran temprano.', ref: R.brunner });

  // ---------- Respiratorio 1 ----------
  add({ id: 'r1', unit: 'resp1', concept: 'espirometria', type: 'short',
    prompt: '¿Qué mide la espirometría y qué indicaciones se dan a la persona?',
    expected: 'Mide volúmenes y flujos (CVF, VEF1 y su relación) y ayuda a identificar patrones obstructivos o restrictivos. Indicaciones: explicar y practicar la maniobra, no fumar antes, evitar comidas copiosas, ropa cómoda, informar el uso de broncodilatadores (puede indicarse suspenderlos).',
    criteria: ['Mide volúmenes y flujos', 'Sirve para patrón obstructivo/restrictivo', 'Al menos dos indicaciones de preparación'],
    explanation: 'El resultado depende de la colaboración: la explicación previa es parte del cuidado.', ref: R.brunner });
  add({ id: 'r2', unit: 'resp1', concept: 'asma-vs-epoc', type: 'short',
    prompt: 'Diferenciá asma y EPOC: tipo de obstrucción, causa principal y forma de presentación.',
    expected: 'Asma: inflamación crónica con obstrucción variable y en general reversible; síntomas episódicos con desencadenantes; a menudo comienza en la infancia. EPOC: obstrucción persistente, no totalmente reversible y progresiva; asociada sobre todo al tabaco o humo de biomasa; adultos mayores de 40 con síntomas persistentes.',
    criteria: ['Reversibilidad: variable en asma vs persistente en EPOC', 'Causa: desencadenantes vs tabaco/humo', 'Presentación: episódica vs persistente'],
    explanation: 'Práctica intercalada: comparar ayuda a no confundirlas.', ref: R.gina + ' · ' + R.gold, diagram: 'alveolos' });
  add({ id: 'r3', unit: 'resp1', concept: 'enfisema-bronquitis', type: 'short',
    prompt: '¿Qué diferencia hay entre enfisema y bronquitis crónica?',
    expected: 'Enfisema: destrucción de las paredes alveolares, agrandamiento de los espacios aéreos y pérdida de elasticidad. Bronquitis crónica: tos productiva la mayoría de los días al menos 3 meses al año durante 2 años seguidos, por inflamación e hipersecreción bronquial.',
    criteria: ['Enfisema: daño alveolar', 'Bronquitis: tos productiva crónica con criterio temporal'],
    explanation: 'Ambas se agrupan dentro de la EPOC.', ref: R.gold });
  add({ id: 'r4', unit: 'resp1', concept: 'inhalador', type: 'short',
    prompt: 'Describí los pasos clave para usar un aerosol (inhalador de dosis medida) con aerocámara.',
    expected: 'Agitar, colocar en la aerocámara, exhalar, sellar la boquilla con los labios, disparar una dosis, inspirar lento y profundo (o 4–6 respiraciones), retener unos 10 s, esperar entre dosis; si es corticoide, enjuagar la boca.',
    criteria: ['Agitar y una dosis por vez', 'Inspiración lenta y profunda o respiraciones tranquilas', 'Retener la respiración', 'Enjuague si es corticoide'],
    explanation: 'Una mala técnica es causa frecuente de falta de control.', ref: R.gina });
  add({ id: 'r5', unit: 'resp1', concept: 'broncoscopia', type: 'mc',
    prompt: 'Después de una broncoscopia, antes de ofrecer líquidos por boca hay que…',
    options: ['Comprobar que volvieron los reflejos de deglución y nauseoso', 'Esperar solo 5 minutos', 'Dar agua fría para calmar la garganta', 'Hacer toser a la persona con fuerza'], answer: 0,
    critical: true, pitfalls: ['Dar líquidos sin comprobar la deglución'],
    explanation: 'La anestesia local de la faringe aumenta el riesgo de aspiración.', ref: R.brunner });
  add({ id: 'r6', unit: 'resp1', concept: 'bronquiectasias', type: 'mc',
    prompt: 'Las bronquiectasias se caracterizan por…',
    options: ['Dilatación permanente de bronquios con tos y expectoración abundante crónica', 'Obstrucción reversible desencadenada por alérgenos', 'Inflamación de la pleura', 'Destrucción de células beta'], answer: 0,
    explanation: 'El drenaje de secreciones (kinesioterapia, hidratación) es parte central del cuidado.', ref: R.brunner });

  // ---------- Respiratorio 2 ----------
  add({ id: 'n1', unit: 'resp2', concept: 'neumonia-clinica', type: 'short',
    prompt: 'Nombrá signos y síntomas de neumonía. ¿Qué particularidad puede tener en el adulto mayor?',
    expected: 'Fiebre, escalofríos, tos con expectoración, dolor torácico pleurítico, disnea, taquipnea, crepitantes, taquicardia. En el adulto mayor puede presentarse con confusión y sin fiebre.',
    criteria: ['Al menos cuatro manifestaciones', 'Presentación atípica en el adulto mayor'],
    explanation: 'La confusión puede ser la primera señal en personas mayores.', ref: R.brunner });
  add({ id: 'n2', unit: 'resp2', concept: 'neumonia-enf', type: 'short',
    prompt: 'Nombrá cuatro intervenciones de enfermería en una persona con neumonía.',
    expected: 'Controlar signos vitales y saturación; oxígeno según indicación; posición semisentada; hidratación; estimular la tos y las respiraciones profundas; tomar muestras (esputo, hemocultivos) antes del antibiótico si están indicadas; administrar el antibiótico en horario; vigilar signos de deterioro.',
    criteria: ['Control de signos vitales y saturación', 'Oxigenoterapia según indicación o posición', 'Manejo de secreciones o hidratación', 'Antibiótico o muestras'],
    explanation: 'Priorizá oxigenación y detección temprana del deterioro.', ref: R.brunner });
  add({ id: 'tb1', unit: 'resp2', concept: 'tb-transmision', type: 'short',
    prompt: '¿Cómo se transmite la tuberculosis pulmonar y qué medidas de aislamiento corresponden?',
    expected: 'Por vía aérea, con núcleos de gotitas (aerosoles) de una persona con TB pulmonar bacilífera. Aislamiento respiratorio: habitación individual bien ventilada (idealmente presión negativa), el personal usa respirador N95; la persona usa barbijo quirúrgico cuando sale o se traslada.',
    criteria: ['Transmisión aérea por aerosoles', 'Aislamiento respiratorio / habitación individual', 'Respirador N95 para el personal', 'Barbijo quirúrgico para el paciente en traslados'],
    critical: true, pitfalls: ['Usar solo barbijo quirúrgico el personal', 'No indicar aislamiento'],
    explanation: 'Es una medida de bioseguridad: el barbijo quirúrgico no protege al personal de aerosoles.', ref: R.tb });
  add({ id: 'tb2', unit: 'resp2', concept: 'tb-esputo', type: 'short',
    prompt: '¿Cómo se indica la recolección de esputo para baciloscopía?',
    expected: 'Primera expectoración de la mañana, en ayunas, enjuagando la boca solo con agua; toser profundo para obtener esputo (no saliva); frasco estéril bien cerrado y rotulado; suelen pedirse muestras seriadas; recolectar en lugar ventilado o al aire libre.',
    criteria: ['Por la mañana', 'Esputo profundo, no saliva', 'Frasco estéril rotulado', 'Muestras seriadas o lugar ventilado'],
    explanation: 'Una muestra de saliva puede dar un falso negativo.', ref: R.tb });
  add({ id: 'tb3', unit: 'resp2', concept: 'tb-tratamiento', type: 'mc',
    prompt: 'Un aspecto clave del tratamiento de la tuberculosis es…',
    options: ['Cumplir el esquema completo con varios fármacos, idealmente supervisado', 'Suspenderlo cuando mejoran los síntomas', 'Usar un solo antibiótico para evitar efectos adversos', 'Tomarlo solo si hay fiebre'], answer: 0,
    explanation: 'El abandono favorece la resistencia. La adherencia es un objetivo central de enfermería.', ref: R.tb });
  add({ id: 'pl1', unit: 'resp2', concept: 'pleuresia', type: 'mc',
    prompt: 'El dolor de la pleuresía típicamente…',
    options: ['Es punzante y aumenta con la inspiración profunda y la tos', 'Es opresivo y se irradia al brazo izquierdo', 'Mejora al respirar profundo', 'Es quemante y retroesternal después de comer'], answer: 0,
    explanation: 'Es el dolor pleurítico; puede escucharse frote pleural.', ref: R.brunner });

  // ---------- Cardiovascular ----------
  add({ id: 'c1', unit: 'cv', concept: 'fr-cv', type: 'short',
    prompt: 'Nombrá factores de riesgo cardiovascular modificables y no modificables.',
    expected: 'Modificables: hipertensión, tabaquismo, dislipidemia, diabetes, obesidad, sedentarismo, alimentación inadecuada, alcohol. No modificables: edad, sexo, antecedentes familiares.',
    criteria: ['Al menos tres modificables', 'Al menos dos no modificables'],
    explanation: 'La prevención actúa sobre los modificables.', ref: R.brunner });
  add({ id: 'c2', unit: 'cv', concept: 'hta-tecnica', type: 'short',
    prompt: '¿Cómo se toma correctamente la presión arterial?',
    expected: 'Reposo 5 min, sentado con la espalda apoyada y las piernas sin cruzar, brazo apoyado a la altura del corazón, manguito del tamaño adecuado, sin café, tabaco ni ejercicio en los 30 min previos, sin hablar, al menos dos mediciones.',
    criteria: ['Reposo previo', 'Posición y brazo a la altura del corazón', 'Manguito adecuado', 'Evitar café/tabaco y repetir la medición'],
    explanation: 'Una mala técnica puede sobreestimar o subestimar la presión. Verificá los umbrales diagnósticos que usa tu cátedra.', ref: R.brunner });
  add({ id: 'c3', unit: 'cv', concept: 'ic-izq-der', type: 'short',
    prompt: 'Diferenciá manifestaciones de insuficiencia cardíaca izquierda y derecha.',
    expected: 'Izquierda (congestión pulmonar): disnea, ortopnea, disnea paroxística nocturna, crepitantes, tos. Derecha (congestión sistémica): edemas en miembros inferiores, ingurgitación yugular, hepatomegalia, ascitis, aumento de peso.',
    criteria: ['Izquierda con síntomas pulmonares', 'Derecha con congestión sistémica', 'No las invierte'],
    explanation: 'Recordá hacia dónde “se acumula” la sangre que el ventrículo no logra bombear.', ref: R.brunner, diagram: 'corazon' });
  add({ id: 'c4', unit: 'cv', concept: 'ic-cuidados', type: 'short',
    prompt: 'Nombrá cuatro cuidados o temas de educación en insuficiencia cardíaca.',
    expected: 'Peso diario (misma hora y balanza) y consultar ante aumentos rápidos según indicación; restricción de sodio; balance y restricción de líquidos si está indicada; posición semisentada; control de signos vitales y edemas; adherencia a la medicación (con diuréticos, vigilar potasio y diuresis); signos de alarma.',
    criteria: ['Peso diario', 'Sodio o líquidos', 'Posición o control de signos', 'Medicación o signos de alarma'],
    explanation: 'El aumento de peso suele anticipar la descompensación.', ref: R.brunner });
  add({ id: 'c5', unit: 'cv', concept: 'hta-educ', type: 'mc',
    prompt: '¿Qué recomendación de estilo de vida ayuda a controlar la hipertensión?',
    options: ['Reducir la sal', 'Aumentar el consumo de embutidos', 'Suspender la medicación cuando la presión se normaliza', 'Evitar toda actividad física'], answer: 0,
    explanation: 'Reducir sal, actividad física regular y adherencia al tratamiento.', ref: R.brunner });

  // ---------- Inmunidad ----------
  add({ id: 'i1', unit: 'inm', concept: 'innata-adaptativa', type: 'short',
    prompt: 'Diferenciá inmunidad innata y adaptativa.',
    expected: 'Innata: inespecífica, rápida, sin memoria (barreras, fagocitos, inflamación, complemento). Adaptativa: específica, más lenta la primera vez y con memoria (linfocitos B que producen anticuerpos y linfocitos T).',
    criteria: ['Innata: inespecífica y sin memoria', 'Adaptativa: específica y con memoria', 'Nombra componentes de cada una'],
    explanation: 'La memoria inmunológica es la base de las vacunas.', ref: R.fisio, diagram: 'inmune' });
  add({ id: 'i2', unit: 'inm', concept: 'ar', type: 'short',
    prompt: '¿Qué es la artritis reumatoidea y cómo es su compromiso articular típico?',
    expected: 'Enfermedad autoinmune crónica que inflama la membrana sinovial. Poliartritis simétrica de pequeñas articulaciones (manos, muñecas, pies), rigidez matinal prolongada; puede causar deformidades.',
    criteria: ['Autoinmune / inflamación sinovial', 'Simétrica de pequeñas articulaciones', 'Rigidez matinal prolongada'],
    explanation: 'La rigidez matinal prolongada la diferencia de la artrosis.', ref: R.brunner });
  add({ id: 'i2b', unit: 'inm', concept: 'ar', type: 'mc',
    prompt: 'Rigidez matinal de más de una hora en manos, de forma simétrica, orienta a…',
    options: ['Artritis reumatoidea', 'Artrosis', 'Fiebre reumática', 'Gota'], answer: 0,
    explanation: 'En la artrosis la rigidez suele ser breve.', ref: R.brunner });
  add({ id: 'i3', unit: 'inm', concept: 'lupus', type: 'short',
    prompt: '¿Qué es el lupus eritematoso sistémico? Nombrá dos manifestaciones y un cuidado.',
    expected: 'Enfermedad autoinmune multisistémica con autoanticuerpos. Manifestaciones: eritema malar “en alas de mariposa”, fotosensibilidad, dolores articulares, compromiso renal, fatiga, fiebre. Cuidados: protección solar, vigilar infecciones (si recibe inmunosupresores), adherencia, controles de función renal, manejo de la fatiga.',
    criteria: ['Autoinmune multisistémica', 'Dos manifestaciones correctas', 'Un cuidado pertinente'],
    explanation: 'Afecta muchos órganos; el riñón es clave en el seguimiento.', ref: R.brunner });
  add({ id: 'i4', unit: 'inm', concept: 'fiebre-reumatica', type: 'short',
    prompt: '¿Qué es la fiebre reumática y con qué infección se relaciona? ¿Cómo se previene?',
    expected: 'Complicación inflamatoria posterior a una faringitis por estreptococo beta hemolítico del grupo A. Puede afectar el corazón (carditis, secuela valvular), las articulaciones (poliartritis migratoria), el sistema nervioso (corea) y la piel. Prevención: tratar adecuadamente la faringitis estreptocócica y profilaxis secundaria con penicilina según indicación.',
    criteria: ['Posterior a faringitis estreptocócica', 'Compromiso cardíaco', 'Prevención con tratamiento de la faringitis o profilaxis'],
    explanation: 'La secuela cardíaca es lo más importante por su gravedad.', ref: R.brunner });

  const diagrams = {
    liquidos: { title: 'Compartimientos líquidos', unit: 'mi', alt: 'Barra que representa el agua corporal total (alrededor del 60 % del peso): dos tercios intracelular y un tercio extracelular, dividido en intersticial y plasma.',
      labels: ['Líquido intracelular (≈40 % del peso)', 'Líquido intersticial (≈15 %)', 'Plasma (≈5 %)', 'Líquido extracelular (≈20 %)'],
      svg: `<svg viewBox="0 0 360 210" role="img"><text x="180" y="20" text-anchor="middle" class="t">Agua corporal total ≈ 60 % del peso</text>
<rect x="20" y="40" width="213" height="90" class="f1"/><rect x="233" y="40" width="80" height="90" class="f2"/><rect x="313" y="40" width="27" height="90" class="f3"/>
<path d="M233 145 h107" class="ln"/><path d="M233 140 v10 M340 140 v10" class="ln"/>
<g class="lbl" data-n="1"><text x="126" y="90" text-anchor="middle">Intracelular ≈2/3</text></g>
<g class="lbl" data-n="2"><text x="273" y="90" text-anchor="middle">Intersticial</text></g>
<g class="lbl" data-n="3"><text x="326" y="180" text-anchor="middle">Plasma</text></g><path d="M326 132 v32" class="ln"/>
<g class="lbl" data-n="4"><text x="286" y="200" text-anchor="middle">Extracelular ≈1/3</text></g>
<g class="num"><circle cx="126" cy="85" r="13"/><text x="126" y="90" text-anchor="middle">1</text><circle cx="273" cy="85" r="13"/><text x="273" y="90" text-anchor="middle">2</text><circle cx="326" cy="175" r="13"/><text x="326" y="180" text-anchor="middle">3</text><circle cx="286" cy="195" r="13"/><text x="286" y="200" text-anchor="middle">4</text></g></svg>` },
    glucemia: { title: 'Regulación de la glucemia', unit: 'dm', alt: 'Ciclo: cuando la glucemia sube, las células beta liberan insulina y la glucosa entra a los tejidos; cuando baja, las células alfa liberan glucagón y el hígado libera glucosa.',
      labels: ['Células beta del páncreas → insulina', 'Glucosa entra a músculo y tejido adiposo; el hígado la guarda como glucógeno', 'Células alfa del páncreas → glucagón', 'El hígado libera glucosa (glucogenólisis y gluconeogénesis)'],
      svg: `<svg viewBox="0 0 360 230" role="img"><rect x="130" y="95" width="100" height="40" rx="8" class="f2"/><text x="180" y="120" text-anchor="middle" class="t">Glucemia</text>
<text x="70" y="30" text-anchor="middle" class="t">Sube ↑</text><text x="290" y="30" text-anchor="middle" class="t">Baja ↓</text>
<rect x="15" y="45" width="110" height="40" rx="8" class="f1"/><rect x="15" y="150" width="110" height="60" rx="8" class="f1"/>
<rect x="235" y="45" width="110" height="40" rx="8" class="f3"/><rect x="235" y="150" width="110" height="60" rx="8" class="f3"/>
<path d="M130 105 L95 85 M70 85 v65 M95 150 L130 128 M230 105 L265 85 M290 85 v65 M265 150 L230 128" class="ln ar"/>
<g class="lbl" data-n="1"><text x="70" y="70" text-anchor="middle">Insulina (β)</text></g>
<g class="lbl" data-n="2"><text x="70" y="175" text-anchor="middle">Entra a tejidos</text><text x="70" y="195" text-anchor="middle">glucógeno</text></g>
<g class="lbl" data-n="3"><text x="290" y="70" text-anchor="middle">Glucagón (α)</text></g>
<g class="lbl" data-n="4"><text x="290" y="175" text-anchor="middle">Hígado libera</text><text x="290" y="195" text-anchor="middle">glucosa</text></g>
<g class="num"><circle cx="70" cy="65" r="13"/><text x="70" y="70" text-anchor="middle">1</text><circle cx="70" cy="180" r="13"/><text x="70" y="185" text-anchor="middle">2</text><circle cx="290" cy="65" r="13"/><text x="290" y="70" text-anchor="middle">3</text><circle cx="290" cy="180" r="13"/><text x="290" y="185" text-anchor="middle">4</text></g></svg>` },
    tiroides: { title: 'Eje tiroideo', unit: 'tir', alt: 'Hipotálamo libera TRH, la hipófisis libera TSH y la tiroides produce T3 y T4, que inhiben al hipotálamo y a la hipófisis.',
      labels: ['Hipotálamo (TRH)', 'Hipófisis (TSH)', 'Tiroides (T3 y T4)', 'Retroalimentación negativa'],
      svg: `<svg viewBox="0 0 360 230" role="img"><rect x="100" y="10" width="140" height="40" rx="8" class="f1"/><rect x="100" y="90" width="140" height="40" rx="8" class="f2"/><rect x="100" y="170" width="140" height="40" rx="8" class="f3"/>
<path d="M170 50 v40 M170 130 v40" class="ln ar"/><path d="M240 190 C330 190 330 30 240 30 M240 190 C300 190 300 110 240 110" class="ln dash"/>
<g class="lbl" data-n="1"><text x="170" y="35" text-anchor="middle">Hipotálamo · TRH</text></g>
<g class="lbl" data-n="2"><text x="170" y="115" text-anchor="middle">Hipófisis · TSH</text></g>
<g class="lbl" data-n="3"><text x="170" y="195" text-anchor="middle">Tiroides · T3/T4</text></g>
<g class="lbl" data-n="4"><text x="318" y="114" text-anchor="middle">(−)</text></g>
<g class="num"><circle cx="170" cy="30" r="13"/><text x="170" y="35" text-anchor="middle">1</text><circle cx="170" cy="110" r="13"/><text x="170" y="115" text-anchor="middle">2</text><circle cx="170" cy="190" r="13"/><text x="170" y="195" text-anchor="middle">3</text><circle cx="318" cy="110" r="13"/><text x="318" y="115" text-anchor="middle">4</text></g></svg>` },
    corazon: { title: 'Corazón y circulación (esquema funcional)', unit: 'cv', alt: 'Esquema de los dos circuitos: el corazón derecho envía sangre a los pulmones y el izquierdo al resto del cuerpo.',
      labels: ['Corazón derecho (aurícula y ventrículo derechos)', 'Circulación pulmonar (pulmones)', 'Corazón izquierdo (aurícula y ventrículo izquierdos)', 'Circulación sistémica (resto del cuerpo)'],
      svg: `<svg viewBox="0 0 360 230" role="img"><rect x="120" y="10" width="120" height="40" rx="8" class="f3"/><rect x="40" y="95" width="110" height="45" rx="8" class="f1"/><rect x="210" y="95" width="110" height="45" rx="8" class="f2"/><rect x="120" y="180" width="120" height="40" rx="8" class="f3"/>
<path d="M95 95 L140 50 M220 50 L265 95 M265 140 L220 180 M140 180 L95 140" class="ln ar"/>
<g class="lbl" data-n="1"><text x="95" y="122" text-anchor="middle">Corazón der.</text></g>
<g class="lbl" data-n="2"><text x="180" y="35" text-anchor="middle">Pulmones</text></g>
<g class="lbl" data-n="3"><text x="265" y="122" text-anchor="middle">Corazón izq.</text></g>
<g class="lbl" data-n="4"><text x="180" y="205" text-anchor="middle">Cuerpo</text></g>
<g class="num"><circle cx="95" cy="117" r="13"/><text x="95" y="122" text-anchor="middle">1</text><circle cx="180" cy="30" r="13"/><text x="180" y="35" text-anchor="middle">2</text><circle cx="265" cy="117" r="13"/><text x="265" y="122" text-anchor="middle">3</text><circle cx="180" cy="200" r="13"/><text x="180" y="205" text-anchor="middle">4</text></g></svg>` },
    alveolos: { title: 'Bronquios y alvéolos (esquema)', unit: 'resp1', alt: 'Tráquea que se divide en bronquios, bronquiolos y termina en alvéolos rodeados por capilares donde entra oxígeno y sale dióxido de carbono.',
      labels: ['Tráquea', 'Bronquio', 'Bronquiolo', 'Alvéolo con capilar: entra O2, sale CO2'],
      svg: `<svg viewBox="0 0 360 230" role="img"><path d="M180 10 v60 M180 70 L110 120 M180 70 L250 120 M110 120 L80 170 M110 120 L140 170 M250 120 L280 170" class="ln thick"/>
<circle cx="80" cy="185" r="16" class="f2"/><circle cx="140" cy="185" r="16" class="f2"/><circle cx="280" cy="185" r="16" class="f2"/>
<g class="lbl" data-n="1"><text x="215" y="40">Tráquea</text></g>
<g class="lbl" data-n="2"><text x="268" y="98">Bronquio</text></g>
<g class="lbl" data-n="3"><text x="10" y="140">Bronquiolo</text></g>
<g class="lbl" data-n="4"><text x="180" y="222" text-anchor="middle">Alvéolo · O2 entra, CO2 sale</text></g>
<g class="num"><circle cx="230" cy="35" r="13"/><text x="230" y="40" text-anchor="middle">1</text><circle cx="290" cy="93" r="13"/><text x="290" y="98" text-anchor="middle">2</text><circle cx="45" cy="135" r="13"/><text x="45" y="140" text-anchor="middle">3</text><circle cx="180" cy="217" r="13"/><text x="180" y="222" text-anchor="middle">4</text></g></svg>` },
    higado: { title: 'Funciones del hígado (esquema conceptual)', unit: 'hep', alt: 'El hígado en el centro, conectado con sus funciones: bilis, síntesis de proteínas, glucosa y metabolismo de fármacos y amoníaco.',
      labels: ['Produce bilis', 'Sintetiza albúmina y factores de coagulación', 'Guarda glucosa como glucógeno y la libera', 'Metaboliza fármacos, amoníaco (urea) y bilirrubina'],
      svg: `<svg viewBox="0 0 360 230" role="img"><ellipse cx="180" cy="115" rx="70" ry="38" class="f3"/><text x="180" y="120" text-anchor="middle" class="t">Hígado</text>
<path d="M130 90 L80 45 M230 90 L280 45 M130 140 L80 185 M230 140 L280 185" class="ln"/>
<g class="lbl" data-n="1"><text x="70" y="35" text-anchor="middle">Bilis</text></g>
<g class="lbl" data-n="2"><text x="290" y="35" text-anchor="middle">Proteínas</text></g>
<g class="lbl" data-n="3"><text x="70" y="205" text-anchor="middle">Glucógeno</text></g>
<g class="lbl" data-n="4"><text x="290" y="205" text-anchor="middle">Detoxificación</text></g>
<g class="num"><circle cx="70" cy="30" r="13"/><text x="70" y="35" text-anchor="middle">1</text><circle cx="290" cy="30" r="13"/><text x="290" y="35" text-anchor="middle">2</text><circle cx="70" cy="200" r="13"/><text x="70" y="205" text-anchor="middle">3</text><circle cx="290" cy="200" r="13"/><text x="290" y="205" text-anchor="middle">4</text></g></svg>` },
    inmune: { title: 'Sistema inmunitario (esquema)', unit: 'inm', alt: 'Dos columnas: inmunidad innata con barreras y fagocitos, e inmunidad adaptativa con linfocitos B y T y memoria.',
      labels: ['Inmunidad innata: barreras, fagocitos, inflamación', 'Inmunidad adaptativa', 'Linfocitos B → anticuerpos', 'Linfocitos T · memoria'],
      svg: `<svg viewBox="0 0 360 230" role="img"><rect x="15" y="20" width="150" height="190" rx="10" class="f1"/><rect x="195" y="20" width="150" height="190" rx="10" class="f2"/>
<text x="90" y="200" text-anchor="middle" class="s">rápida · inespecífica</text><text x="270" y="200" text-anchor="middle" class="s">específica · memoria</text>
<g class="lbl" data-n="1"><text x="90" y="60" text-anchor="middle">Innata</text><text x="90" y="110" text-anchor="middle" class="s">barreras</text><text x="90" y="130" text-anchor="middle" class="s">fagocitos</text><text x="90" y="150" text-anchor="middle" class="s">inflamación</text></g>
<g class="lbl" data-n="2"><text x="270" y="60" text-anchor="middle">Adaptativa</text></g>
<g class="lbl" data-n="3"><text x="270" y="115" text-anchor="middle">Linf. B → anticuerpos</text></g>
<g class="lbl" data-n="4"><text x="270" y="150" text-anchor="middle">Linf. T</text></g>
<g class="num"><circle cx="90" cy="55" r="13"/><text x="90" y="60" text-anchor="middle">1</text><circle cx="270" cy="55" r="13"/><text x="270" y="60" text-anchor="middle">2</text><circle cx="270" cy="110" r="13"/><text x="270" y="115" text-anchor="middle">3</text><circle cx="270" cy="145" r="13"/><text x="270" y="150" text-anchor="middle">4</text></g></svg>` },
    pae: { title: 'Etapas del PAE', unit: 'pae', alt: 'Ciclo de cinco etapas: valoración, diagnóstico, planificación, ejecución y evaluación, que vuelve a la valoración.',
      labels: ['Valoración', 'Diagnóstico', 'Planificación', 'Ejecución', 'Evaluación'],
      svg: `<svg viewBox="0 0 360 240" role="img"><circle cx="180" cy="120" r="85" class="ln dash" fill="none"/>
<circle cx="180" cy="35" r="30" class="f1"/><circle cx="261" cy="94" r="30" class="f2"/><circle cx="230" cy="189" r="30" class="f3"/><circle cx="130" cy="189" r="30" class="f1"/><circle cx="99" cy="94" r="30" class="f2"/>
<g class="lbl" data-n="1"><text x="180" y="40" text-anchor="middle" class="s">Valoración</text></g>
<g class="lbl" data-n="2"><text x="261" y="99" text-anchor="middle" class="s">Diagnóstico</text></g>
<g class="lbl" data-n="3"><text x="230" y="194" text-anchor="middle" class="s">Planificación</text></g>
<g class="lbl" data-n="4"><text x="130" y="194" text-anchor="middle" class="s">Ejecución</text></g>
<g class="lbl" data-n="5"><text x="99" y="99" text-anchor="middle" class="s">Evaluación</text></g>
<g class="num"><circle cx="180" cy="35" r="13"/><text x="180" y="40" text-anchor="middle">1</text><circle cx="261" cy="94" r="13"/><text x="261" y="99" text-anchor="middle">2</text><circle cx="230" cy="189" r="13"/><text x="230" y="194" text-anchor="middle">3</text><circle cx="130" cy="189" r="13"/><text x="130" y="194" text-anchor="middle">4</text><circle cx="99" cy="94" r="13"/><text x="99" y="99" text-anchor="middle">5</text></g></svg>` }
  };

  const science = [
    { claim: 'Recuperación activa y práctica distribuida', status: 'Verificada (título y resumen)',
      cite: 'Trumble E, Lodge J, Mandrusiak A, Forbes R. Systematic review of distributed practice and retrieval practice in health professions education. Adv Health Sci Educ Theory Pract. 2023.',
      url: 'https://pubmed.ncbi.nlm.nih.gov/37615780/',
      says: 'Revisión sistemática: la mayoría de los estudios incluidos encontró beneficios de espaciar el estudio y de recuperar de memoria sobre las calificaciones, con diseños heterogéneos.',
      limits: 'Estudios en otras carreras e instituciones; no evalúa esta app ni estos intervalos.' },
    { claim: 'Recuperación, distribución y alternancia en aulas reales', status: 'Identificación probable, pendiente de confirmar',
      cite: 'Metaanálisis en Educational Psychology Review (DOI provisto: 10.1007/s10648-026-10225-5). No se pudo abrir el DOI desde este entorno.',
      url: 'https://doi.org/10.1007/s10648-026-10225-5',
      says: 'Según la difusión de sus autores, los efectos en aulas reales existen pero son menores que en laboratorio y dependen de que la práctica active los procesos cognitivos correspondientes.',
      limits: 'Población escolar; efectos promedio, no individuales.' },
    { claim: 'Pausas: autorreguladas, Pomodoro y Flowtime', status: 'Identificación probable (PMID no confirmado)',
      cite: 'Smits EJC, Wenzel N, de Bruin A. Investigating the Effectiveness of Self-Regulated, Pomodoro, and Flowtime Break-Taking Techniques Among Students. Behav Sci. 2025.',
      url: 'https://pubmed.ncbi.nlm.nih.gov/40723645/',
      says: 'Las técnicas difirieron en fatiga y motivación a lo largo de la sesión, pero no en la cantidad de tareas completadas.',
      limits: 'Muestra pequeña, una sesión, medidas autoinformadas. No mide aprendizaje a largo plazo.' },
    { claim: 'Pausas y aprendizaje', status: 'No verificada',
      cite: 'PMID 42510279 (provisto por vos). No se pudo identificar el artículo desde este entorno.',
      url: 'https://pubmed.ncbi.nlm.nih.gov/42510279/',
      says: 'Pendiente de leer.', limits: 'Pendiente.' }
  ];

  const designDecisions = [
    'Intervalos de repaso 1 · 3 · 7 días: regla inicial de diseño, ajustada al desempeño y al tiempo hasta el examen. No es una fórmula óptima para todas las personas.',
    'Umbral de “consolidado provisionalmente” (80 % en dos comprobaciones de días distintos, con una respuesta abierta o caso): regla operativa editable, no garantía de competencia ni de aprobación.',
    'Temporizador 25/5: herramienta para organizar el esfuerzo. Aprender depende de comprender, recuperar, corregir y repasar.',
    'Las preguntas incluidas son complementarias y deben validarse con el material de la cátedra.'
  ];

  P.CONTENT = { blocks, units, diseaseSections, plan, videos, pendingResources, questions: q, diagrams, science, designDecisions, refs: R };
})(window.PAP = window.PAP || {});
