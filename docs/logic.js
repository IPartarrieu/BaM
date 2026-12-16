// Lógica pura (sin DOM) para poder probarla en Node: node tests/logic.test.mjs

// Ejercicios de la rutina de Notion (🥋 Deporte). s=series, r=reps, d=descanso (s),
// w=trabajo estimado por serie (s), kg=carga inicial (null = peso corporal), p=prioridad en la sesión
// (1 explosivo · 2 básico de piernas · 3 básico de tren superior · 4 prevención · 5 accesorio · 6 agarre; core al final), pat=patrón de movimiento.
// Core: rutina fija de abdominales del usuario, 3 rondas con el mismo disco (solo cambia el peso).
export const ABS = [
  { id: 'abs_disco', n: 'Abdominal alzando el disco sobre la cabeza', r: '20', m: ['abdominales', 'deltoides'] },
  { id: 'abs_45', n: 'Piernas 45° y torso 45°: disco de lado a lado', r: '20 por lado', m: ['oblicuos', 'abdominales'] },
  { id: 'abs_plancha', n: 'Plancha: brazos extendidos ↔ codos', r: '20', m: ['abdominales', 'triceps', 'deltoides'] },
  { id: 'abs_halo', n: 'Disco alrededor de la cabeza', r: '20 por lado', m: ['deltoides', 'oblicuos', 'abdominales'] },
];
export const GRUPOS = {
  piernas: { nombre: 'Piernas y cadera', icono: '🦵', ej: [
    { id: 'pm_hex', n: 'Peso muerto barra hexagonal', s: 4, r: '4-6', d: 180, p: 2, pat: 'bisagra', kg: 60, m: ['gluteos', 'isquios', 'cuadriceps', 'lumbares', 'trapecio', 'antebrazos'] },
    { id: 'hack', n: 'Sentadilla en máquina Hack', s: 3, r: '6-8', d: 120, p: 2, pat: 'sentadilla', kg: 60, m: ['cuadriceps', 'gluteos', 'aductores'] },
    { id: 'hip_thrust', n: 'Hip thrust', s: 3, r: '8-10', d: 120, p: 2, pat: 'bisagra', kg: 60, m: ['gluteos', 'isquios'] },
    { id: 'nordico', n: 'Curl nórdico (o femoral)', s: 3, r: '4-6', d: 120, p: 4, pat: 'flexion_rodilla', kg: null, m: ['isquios', 'gemelos'] },
    { id: 'sent_copa', alt: true, n: 'Sentadilla goblet (mancuerna o kettlebell)', s: 3, r: '10', d: 120, p: 2, pat: 'sentadilla', kg: 20, m: ['cuadriceps', 'gluteos', 'aductores'] },
    { id: 'rdl', alt: true, n: 'Peso muerto rumano con mancuernas', s: 3, r: '8', d: 120, p: 2, pat: 'bisagra', kg: 24, m: ['gluteos', 'isquios', 'lumbares'] },
    { id: 'curl_fem', alt: true, n: 'Curl femoral tumbado en máquina o con banda', s: 3, r: '8', d: 120, p: 4, pat: 'flexion_rodilla', kg: 25, m: ['isquios', 'gemelos'] },
    { id: 'aduccion', alt: true, n: 'Aducción en máquina o polea', s: 3, r: '12', x: 'por lado', d: 60, p: 4, pat: 'aductor', kg: 15, m: ['aductores'] },
    { id: 'copenhague', n: 'Plancha Copenhague', s: 3, r: '20 s', x: 'por lado', d: 60, p: 4, pat: 'aductor', kg: null, w: 50, m: ['aductores', 'oblicuos'] },
    { id: 'gemelos_pie', n: 'Elevación de gemelos de pie (escalón o máquina)', s: 3, r: '12-15', d: 60, p: 5, pat: 'gemelo', kg: 40, m: ['gemelos'] },
    { id: 'prensa', alt: true, n: 'Prensa de piernas', s: 3, r: '8-10', d: 120, p: 2, pat: 'sentadilla', kg: 100, m: ['cuadriceps', 'gluteos', 'aductores'] },
    { id: 'bulgara', alt: true, n: 'Sentadilla búlgara con mancuernas', s: 3, r: '8', x: 'por lado', d: 120, p: 2, pat: 'sentadilla', kg: 12, w: 50, m: ['cuadriceps', 'gluteos', 'aductores'] },
    { id: 'zancada', alt: true, n: 'Zancadas con mancuernas', s: 3, r: '10', x: 'por lado', d: 120, p: 2, pat: 'sentadilla', kg: 12, w: 50, m: ['cuadriceps', 'gluteos', 'aductores'] },
    { id: 'step_up', alt: true, n: 'Subida al cajón con mancuernas', s: 3, r: '8', x: 'por lado', d: 120, p: 2, pat: 'sentadilla', kg: 12, w: 45, m: ['cuadriceps', 'gluteos'] },
    { id: 'puente_uni', alt: true, n: 'Puente de glúteo a una pierna (peso corporal)', s: 3, r: '10', x: 'por lado', d: 120, p: 2, pat: 'bisagra', kg: null, w: 45, m: ['gluteos', 'isquios'] },
    { id: 'gemelos_uni', alt: true, n: 'Elevación de gemelos a una pierna (peso corporal o mancuerna)', s: 3, r: '12', x: 'por lado', d: 60, p: 5, pat: 'gemelo', kg: null, w: 40, m: ['gemelos'] },
  ]},
  espalda: { nombre: 'Espalda y tracción', icono: '🪢', ej: [
    { id: 'jalon', n: 'Jalón al pecho', s: 4, r: '6-8', d: 120, p: 3, pat: 'traccion_v', kg: 45, m: ['dorsales', 'biceps', 'deltoides_post'] },
    { id: 'remo_barra', n: 'Remo con barra', s: 4, r: '6-8', d: 120, p: 3, pat: 'traccion_h', kg: 40, m: ['dorsales', 'trapecio', 'deltoides_post', 'biceps', 'lumbares'] },
    { id: 'face_pull', n: 'Face pull', s: 3, r: '12-15', d: 75, p: 5, pat: 'traccion_h', kg: 15, m: ['deltoides_post', 'trapecio'] },
    { id: 'dominadas', alt: true, n: 'Dominadas (asistidas si hace falta)', s: 3, r: '6', d: 120, p: 3, pat: 'traccion_v', kg: null, m: ['dorsales', 'biceps', 'antebrazos'] },
    { id: 'remo_uni', n: 'Remo unilateral mancuerna', s: 3, r: '8-10', x: 'por lado', d: 60, p: 3, pat: 'traccion_h', kg: 18, w: 60, m: ['dorsales', 'biceps', 'antebrazos'] },
    { id: 'remo_polea', alt: true, n: 'Remo sentado en polea', s: 3, r: '8-10', d: 120, p: 3, pat: 'traccion_h', kg: 40, m: ['dorsales', 'trapecio', 'deltoides_post', 'biceps'] },
    { id: 'remo_inv', alt: true, n: 'Remo invertido (barra baja, anillas o TRX)', s: 3, r: '8-10', d: 120, p: 3, pat: 'traccion_h', kg: null, m: ['dorsales', 'trapecio', 'deltoides_post', 'biceps'] },
    { id: 'remo_manc2', alt: true, n: 'Remo con dos mancuernas inclinado', s: 3, r: '8-10', d: 120, p: 3, pat: 'traccion_h', kg: 16, m: ['dorsales', 'trapecio', 'deltoides_post', 'biceps', 'lumbares'] },
    { id: 'jalon_banda', alt: true, n: 'Jalón con banda elástica', s: 3, r: '10-12', d: 120, p: 3, pat: 'traccion_v', kg: null, m: ['dorsales', 'biceps', 'deltoides_post'] },
    { id: 'hiperext', alt: true, n: 'Hiperextensión en banco o superman en el suelo', s: 3, r: '10-12', d: 75, p: 5, pat: 'extension_tronco', kg: null, m: ['lumbares', 'gluteos', 'isquios'] },
  ]},
  empuje: { nombre: 'Pecho y hombros', icono: '🛡️', ej: [
    { id: 'press_incl', n: 'Press banca inclinado', s: 4, r: '6-8', d: 150, p: 3, pat: 'empuje_h', kg: 40, m: ['pectorales', 'deltoides', 'triceps'] },
    { id: 'militar', n: 'Press militar de pie', s: 3, r: '6-8', d: 120, p: 3, pat: 'empuje_v', kg: 30, m: ['deltoides', 'triceps', 'trapecio'] },
    { id: 'press_manc', alt: true, n: 'Press inclinado con mancuernas', s: 3, r: '8', d: 120, p: 3, pat: 'empuje_h', kg: 16, m: ['pectorales', 'deltoides', 'triceps'] },
    { id: 'militar_manc', alt: true, n: 'Press militar con mancuernas sentado', s: 3, r: '8', d: 120, p: 3, pat: 'empuje_v', kg: 12, m: ['deltoides', 'triceps'] },
    { id: 'fondos', n: 'Fondos', s: 3, r: '8-12', d: 120, p: 3, pat: 'empuje_h', kg: 0, m: ['pectorales', 'triceps', 'deltoides'] },
    { id: 'landmine', n: 'Landmine press con rotación', s: 4, r: '5-8', x: 'por lado', d: 90, p: 3, pat: 'empuje_v', kg: 20, w: 50, m: ['deltoides', 'pectorales', 'oblicuos', 'triceps'] },
    { id: 'flexiones', alt: true, n: 'Flexiones (con pies elevados si son fáciles)', s: 3, r: '10-15', d: 120, p: 3, pat: 'empuje_h', kg: null, m: ['pectorales', 'triceps', 'deltoides'] },
    { id: 'press_plano', alt: true, n: 'Press plano con mancuernas', s: 3, r: '8', d: 120, p: 3, pat: 'empuje_h', kg: 20, m: ['pectorales', 'triceps', 'deltoides'] },
    { id: 'press_maq', alt: true, n: 'Press de pecho en máquina', s: 3, r: '8-10', d: 120, p: 3, pat: 'empuje_h', kg: 40, m: ['pectorales', 'triceps', 'deltoides'] },
    { id: 'militar_kb', alt: true, n: 'Press militar de pie con kettlebell', s: 3, r: '8', x: 'por lado', d: 120, p: 3, pat: 'empuje_v', kg: 12, w: 45, m: ['deltoides', 'triceps', 'abdominales'] },
    { id: 'pike', alt: true, n: 'Flexiones pike (cadera arriba)', s: 3, r: '8-10', d: 120, p: 3, pat: 'empuje_v', kg: null, m: ['deltoides', 'triceps', 'pectorales'] },
  ]},
  brazos: { nombre: 'Brazos y agarre', icono: '✊', ej: [
    { id: 'curl_mart', n: 'Curl martillo', s: 3, r: '10-12', d: 75, p: 5, pat: 'flexion_codo', kg: 10, m: ['biceps', 'antebrazos'] },
    { id: 'curl_rev', n: 'Curl reverso', s: 3, r: '10-12', d: 75, p: 5, pat: 'flexion_codo', kg: 15, m: ['antebrazos', 'biceps'] },
    { id: 'tri_polea', n: 'Extensión de tríceps en polea (cuerda)', s: 3, r: '10-12', d: 75, p: 5, pat: 'extension_codo', kg: 20, m: ['triceps'] },
    { id: 'tri_manc', n: 'Extensión de tríceps sobre la cabeza con mancuerna', s: 3, r: '10-12', d: 75, p: 5, pat: 'extension_codo', kg: 12, m: ['triceps', 'deltoides'] },
    { id: 'fondo_banco', alt: true, n: 'Fondos en banco (peso corporal)', s: 3, r: '10-15', d: 75, p: 5, pat: 'extension_codo', kg: null, m: ['triceps', 'deltoides', 'pectorales'] },
    { id: 'flex_diam', alt: true, n: 'Flexiones diamante', s: 3, r: '8-12', d: 75, p: 5, pat: 'extension_codo', kg: null, m: ['triceps', 'pectorales', 'deltoides'] },
    { id: 'tri_banda', alt: true, n: 'Extensión de tríceps con banda elástica', s: 3, r: '12-15', d: 60, p: 5, pat: 'extension_codo', kg: null, m: ['triceps'] },
    { id: 'curl_manc', alt: true, n: 'Curl alterno con mancuernas', s: 3, r: '10', d: 75, p: 5, pat: 'flexion_codo', kg: 10, m: ['biceps', 'antebrazos'] },
    { id: 'curl_banda', alt: true, n: 'Curl con banda elástica', s: 3, r: '12-15', d: 60, p: 5, pat: 'flexion_codo', kg: null, m: ['biceps', 'antebrazos'] },
    { id: 'pinch', n: 'Pinch grip con discos', s: 3, r: '30 s', d: 60, p: 6, pat: 'agarre', kg: 10, m: ['antebrazos'] },
    { id: 'colgarse', n: 'Colgarse del gi o toalla', s: 3, r: 'máx', d: 90, p: 6, pat: 'agarre', kg: null, w: 45, m: ['antebrazos', 'dorsales'] },
    { id: 'farmer', n: 'Farmer carry 30 m', s: 4, r: '1', d: 90, p: 6, pat: 'agarre', kg: 24, m: ['antebrazos', 'trapecio', 'abdominales'] },
  ]},
  core: { nombre: 'Core', icono: '🔥', fija: true, ej: ABS },
  potencia: { nombre: 'Potencia y gas', icono: '⚡', ej: [
    { id: 'swing', n: 'Swing con kettlebell', s: 5, r: '10', d: 90, p: 1, pat: 'bisagra', kg: 16, m: ['gluteos', 'isquios', 'lumbares', 'abdominales'] },
    { id: 'salto_vert', alt: true, n: 'Salto vertical en el lugar', s: 4, r: '4', d: 150, p: 1, pat: 'salto', kg: null, w: 20, m: ['cuadriceps', 'gluteos', 'gemelos'] },
    { id: 'cajon', n: 'Salto al cajón', s: 4, r: '4', d: 150, p: 1, pat: 'salto', kg: null, w: 20, m: ['cuadriceps', 'gluteos', 'gemelos'] },
    { id: 'balon_rot', n: 'Lanzamiento rotacional balón medicinal', s: 3, r: '6', x: 'por lado', d: 90, p: 1, pat: 'rotacion', kg: 4, m: ['oblicuos', 'abdominales', 'deltoides'] },
    { id: 'burpee', alt: true, n: 'Burpee', s: 4, r: '5', d: 120, p: 1, pat: 'salto', kg: null, w: 25, m: ['cuadriceps', 'pectorales', 'deltoides'] },
    { id: 'balon_slam', alt: true, n: 'Lanzamiento del balón medicinal contra el suelo', s: 3, r: '6', d: 90, p: 1, pat: 'rotacion', kg: 4, m: ['abdominales', 'dorsales', 'deltoides'] },
    { id: 'remo_maq', n: 'Remo en máquina 250 m', s: 4, r: '1', d: 90, p: 5, pat: 'traccion_h', kg: null, w: 60, m: ['dorsales', 'cuadriceps', 'gluteos', 'biceps'] },
  ]},
};

export const CALENTAMIENTO = ['Círculos de cuello, brazos, cintura y piernas', '90/90 de cadera × 8', 'Gato-camello y rotación torácica × 8', 'Calentamiento de piernas con banda elástica'];
export const ELONGACION = ['Rana (aductores)', '90/90 sostenido por lado', 'Puente de lucha suave', 'Apertura torácica en el suelo', 'Isquios y psoas por lado'];

export const ABS_RONDAS = 3, ABS_DESC_EJ = 5, ABS_DESC_RONDA = 90;
export const ABS_SEG = ABS_RONDAS * (ABS.length * 55 + (ABS.length - 1) * ABS_DESC_EJ) + (ABS_RONDAS - 1) * ABS_DESC_RONDA;
export const FIJO_SEG = 600; // calentamiento 5 min + elongar 5 min
export const CAMBIO_SEG = 150; // montar máquina / cambiar discos; calibrado para que 1 h con abdominales dé 3 ejercicios

// Silueta: músculo → nombre y grupo al que pertenece.
export const MUSCULOS = {
  pectorales: ['Pectorales', 'empuje'], deltoides: ['Deltoides (hombros)', 'empuje'], triceps: ['Tríceps', 'empuje'],
  biceps: ['Bíceps', 'brazos'], antebrazos: ['Antebrazos y agarre', 'brazos'],
  trapecio: ['Trapecio', 'espalda'], dorsales: ['Dorsales', 'espalda'], deltoides_post: ['Deltoide posterior', 'espalda'], lumbares: ['Lumbares', 'espalda'],
  gluteos: ['Glúteos', 'piernas'], cuadriceps: ['Cuádriceps', 'piernas'], isquios: ['Isquiotibiales', 'piernas'], aductores: ['Aductores', 'piernas'], gemelos: ['Gemelos', 'piernas'],
  abdominales: ['Abdominales', 'core'], oblicuos: ['Oblicuos', 'core'],
};

// Ejercicios que trabajan un músculo, con su grupo.
export const ejerciciosDe = musculo => Object.entries(GRUPOS)
  .flatMap(([g, G]) => G.ej.filter(e => !e.alt).map(e => ({ ...e, g })))
  .filter(e => e.m.includes(musculo));

// Pierna (A) y Torso (B), con la estructura de @oriol.jiujitsu: Explosividad → Fuerza → Músculo (puntos débiles) → Core.
// Pierna: saltos a máxima potencia, sentadilla y peso muerto, femoral/aductor/gemelo. Torso: lanzamientos de balón, empuje y tracción
// verticales y horizontales, brazos, deltoide posterior y agarre. Core (flexión y rotación de columna) al final de las dos.
// [id, series, pareja]; sin series, las del ejercicio. La dosis sale de la evidencia: 3-4 series en los básicos (ACSM 2026), nunca 2.
// pareja: series alternadas con un ejercicio que no fatiga lo mismo (empuje ↔ tracción, femoral ↔ aductor, bíceps ↔ tríceps):
// se descansa PAR_DESC entre uno y otro, así cada músculo sigue descansando ~3 min y la sesión cabe en menos tiempo (Belo 2020, en grapplers).
export const PLANTILLAS = {
  A: [['cajon', 3], ['hack', 4], ['pm_hex', 4], ['nordico', 3, 'copenhague'], ['copenhague', 2, 'nordico'], ['gemelos_pie', 3]],
  B: [['balon_rot', 3], ['press_incl', 3, 'remo_barra'], ['remo_barra', 3, 'press_incl'], ['militar', 3, 'jalon'], ['jalon', 3, 'militar'],
    ['curl_mart', 2, 'tri_polea'], ['tri_polea', 2, 'curl_mart'], ['face_pull', 2], ['colgarse', 2]],
};
export const PAR_DESC = 75;
export const NOMBRE_SESION = { A: 'Pierna', B: 'Torso' };
// Bloque de cada ejercicio según su prioridad (p).
export const BLOQUE = p => p === 1 ? 'Explosividad' : p <= 3 ? 'Fuerza' : 'Músculo';
// Series mínimas: un básico (p ≤ 3, explosivos incluidos) no baja de 3; prevención y accesorios, de 2.
const minSeries = e => e.p <= 3 ? 3 : 2;

const costo = (e, s) => s * ((e.w ?? 40) + e.d) + CAMBIO_SEG;

// Core es fijo (rondas de ABS); el resto alterna sus ejercicios y llena el tiempo disponible.
// Si un ejercicio no cabe completo, prueba con menos series (mínimo 2).
// factor: fracción de las series según la fase del plan (base 0,75, descarga 0,6).
// plantilla: { k: 'A' | 'B', potencia } arma la sesión de cuerpo completo del plan; sin ella, intercala los grupos elegidos.
// cambios: { idOriginal: idSustituto } para ejercicios que no se pueden hacer (máquina ocupada, dolor, falta de equipo).
// El sustituto ocupa el lugar del original con sus mismas series.
export function armarRutina(minutos, grupos, factor = 1, cambios = {}, plantilla = null) {
  const conAbs = grupos.includes('core');
  let libre = minutos * 60 - FIJO_SEG - (conAbs ? ABS_SEG : 0);
  const escala = e => ({ ...e, s: Math.max(2, Math.round(e.s * factor)) });
  const orden = [];
  if (plantilla) {
    PLANTILLAS[plantilla.k].forEach(([id, s, par]) => { const e = ejDe(id); if (plantilla.potencia !== false || e.p !== 1) orden.push(escala({ ...e, s: s ?? e.s, ...(par && { par, d: Math.min(e.d, PAR_DESC), dSolo: e.d }) })); });
    // Descarga (factor < 0,7): tope de series totales = factor × las de una sesión normal del mismo tiempo, quitando desde el final
    // (accesorios y agarre pueden salir; el resto queda en 2 series como mínimo). Si no, el tiempo sobrante se llenaría y el volumen no bajaría.
    if (factor < .7) {
      const tope = Math.round(armarRutina(minutos, grupos, 1, {}, plantilla).ej.reduce((n, e) => n + e.s, 0) * factor);
      let total = orden.reduce((n, e) => n + e.s, 0);
      for (const e of [...orden].reverse()) { while (total > tope && e.s > (e.p >= 5 ? 0 : 2)) { e.s--; total--; } }
      orden.splice(0, orden.length, ...orden.filter(e => e.s > 0));
    }
  }
  else {
    const listas = grupos.filter(g => !GRUPOS[g].fija).map(g => GRUPOS[g].ej.filter(e => !e.alt).map(e => escala({ ...e, g })));
    for (let i = 0; listas.some(l => i < l.length); i++) listas.forEach(l => l[i] && orden.push(l[i]));
  }
  orden.sort((a, b) => a.p - b.p); // por prioridad (el sort es estable: dentro de cada una queda el intercalado de grupos)
  const mete = (e, disp) => { for (let s = e.s; s >= 2; s--) if (costo(e, s) <= disp) return s; return 0; };
  const hechas = new Map();
  if (plantilla) {
    // Pierna/Torso: primero el mínimo de cada ejercicio (3 series en básicos y explosivos, 2 en el resto), en orden de importancia
    // (fuerza, explosivo, prevención, accesorios, agarre); lo que no cabe completo queda fuera, así un básico nunca baja a 2 series
    // por falta de tiempo. Lo que sobra sube las series, básicos primero, hasta las de la plantilla.
    const imp = e => [2, 3, 1, 4, 5, 6].indexOf(e.p);
    const porImp = [...orden].sort((a, b) => imp(a) - imp(b));
    for (const e of porImp) { const m = Math.min(e.s, minSeries(e)); if (m >= 2 && costo(e, m) <= libre) { hechas.set(e.id, m); libre -= costo(e, m); } }
    for (const e of porImp) while (hechas.has(e.id) && hechas.get(e.id) < e.s && costo(e, hechas.get(e.id) + 1) - costo(e, hechas.get(e.id)) <= libre) {
      libre -= costo(e, hechas.get(e.id) + 1) - costo(e, hechas.get(e.id)); hechas.set(e.id, hechas.get(e.id) + 1);
    }
  } else {
    // Si falta tiempo se recorta desde el final; la prevención (nórdico, Copenhague) reserva 2 series (hasta el 40 % del tiempo) antes de repartir el resto.
    const prev = orden.filter(e => e.p === 4), minPrev = es => es.reduce((n, e) => n + costo(e, 2), 0);
    const reserva = Math.min(minPrev(prev), libre * .4);
    for (const e of orden.filter(e => e.p !== 4)) { const s = mete(e, libre - reserva); if (s) { hechas.set(e.id, s); libre -= costo(e, s); } }
    prev.forEach((e, i) => { const s = mete(e, libre - minPrev(prev.slice(i + 1))); if (s) { hechas.set(e.id, s); libre -= costo(e, s); } });
  }
  // Si la pareja quedó fuera, el ejercicio vuelve a su descanso normal (y descuenta ese tiempo).
  for (const e of orden) if (e.par && hechas.has(e.id) && !hechas.has(e.par)) { libre -= hechas.get(e.id) * (e.dSolo - e.d); e.d = e.dSolo; delete e.par; }
  const ej = orden.filter(e => hechas.has(e.id)).map(e => ({ ...sustituir(e, cambios[e.id], hechas.get(e.id)), ...(e.par && { par: e.par, d: e.d }) }));
  return { ej, conAbs, sobraMin: Math.max(0, Math.floor(libre / 60)) };
}

const ejDe = id => Object.entries(GRUPOS).flatMap(([g, G]) => G.fija ? [] : G.ej.map(e => ({ ...e, g }))).find(e => e.id === id);

// El sustituto toma el lugar de `e` (mismas series); `orig` guarda el ejercicio original para poder volver.
export function sustituir(e, idNuevo, s = e.s) {
  const n = idNuevo && idNuevo !== (e.orig ?? e.id) ? ejDe(idNuevo) : ejDe(e.orig ?? e.id);
  if (!n) return { ...e, s };
  return { ...n, s, orig: n.id === (e.orig ?? e.id) ? undefined : (e.orig ?? e.id) };
}

// Opciones para reemplazar `e` sin cambiar lo que entrena: que no estén ya en la rutina y sean del mismo grupo, del mismo patrón de
// movimiento o con el mismo músculo principal (≥ 1 de los 2 primeros). Primero el mismo patrón, luego la misma prioridad, luego más
// músculos en común. Un explosivo solo se cambia por otro explosivo (y un básico nunca por uno). Si ya está cambiado, incluye el original.
export function alternativas(e, enRutina) {
  const usados = new Set(enRutina.map(x => x.id)), base = ejDe(e.orig ?? e.id) ?? e;
  const comp = x => x.m.filter(m => base.m.includes(m)).length;
  const principal = x => x.m.slice(0, 2).some(m => base.m.slice(0, 2).includes(m));
  return Object.entries(GRUPOS).flatMap(([g, G]) => G.fija ? [] : G.ej.map(x => ({ ...x, g })))
    .filter(x => x.id === base.id ? e.orig : !usados.has(x.id) && (x.p === 1) === (base.p === 1) && (x.g === base.g || x.pat === base.pat || principal(x)))
    .sort((a, b) => (b.id === base.id) - (a.id === base.id) || (b.pat === base.pat) - (a.pat === base.pat) || (b.p === base.p) - (a.p === base.p) || comp(b) - comp(a));
}

export const tope = r => Math.max(...(String(r).match(/\d+/g) || [0]).map(Number));

export const piso = r => Math.min(...(String(r).match(/\d+/g) || [0]).map(Number));
// Subida de carga proporcional (≈ 5 %, entre 1 y 2,5 kg): 2-10 % según ACSM.
export const paso = kg => Math.min(2.5, Math.max(1, Math.round(kg * .05 * 2) / 2));

// Doble progresión: se sube la carga solo si en la última sesión se llegó al tope del rango de repeticiones en todas las
// series Y el esfuerzo (RPE de la sesión) no pasó del objetivo de la fase. Los explosivos (p 1) mantienen la carga.
export function sugerirKg(sesiones, e, rpeMax = 8) {
  for (let i = sesiones.length - 1; i >= 0; i--) {
    const series = sesiones[i].series.filter(x => x.ex === e.id);
    if (!series.length) continue;
    const kg = Math.max(...series.map(x => +x.kg || 0));
    const t = tope(e.r);
    const completo = t > 1 && !/s$/.test(e.r) && series.length >= e.s && series.every(x => +x.reps >= t);
    const facil = !sesiones[i].rpe || sesiones[i].rpe <= rpeMax;
    return completo && facil && e.kg !== null && e.p !== 1 ? Math.round((kg + paso(kg)) * 2) / 2 : kg;
  }
  return e.kg;
}

// Series de aproximación (no cuentan como series de trabajo): 50 % × 5, 70 % × 3 y 85 % × 1 de la carga del día.
export function aproximacion(kg, n = 3) {
  if (!(kg >= 20)) return [];
  return [[.5, 5], [.7, 3], [.85, 1]].slice(0, n).map(([f, reps]) => ({ kg: Math.round(kg * f / 2.5) * 2.5, reps }));
}

// 'YYYY-MM-DD' a mediodía local (new Date('YYYY-MM-DD') es UTC y en Chile cae el día anterior).
export const dia = f => typeof f === 'string' && f.length === 10 ? new Date(f + 'T12:00') : new Date(f);
export const iso = d => { d = dia(d); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const sumarDias = (f, n) => { const d = dia(f); d.setDate(d.getDate() + n); return iso(d); };

// Semana de lunes a domingo, identificada por el lunes 'YYYY-MM-DD' (hora local).
export function lunes(fecha) {
  const d = dia(fecha); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return iso(d);
}

export const META = 3;

export function resumenSemana(sesiones, fecha = new Date()) {
  const l = lunes(fecha);
  const ss = sesiones.filter(s => lunes(s.fecha) === l);
  const grupos = new Set(ss.flatMap(s => s.grupos));
  return {
    sesiones: ss.length,
    minutos: ss.reduce((a, s) => a + (s.duracionMin || 0), 0),
    series: ss.reduce((a, s) => a + s.series.length, 0),
    grupos,
    pendientes: Object.keys(GRUPOS).filter(g => !grupos.has(g)),
    lista: ss,
  };
}

// Kilos levantados: Σ kg × reps. Las series de peso corporal (kg null/0) no suman.
export const tonelaje = series => series.reduce((a, x) => a + (+x.kg > 0 ? +x.kg * (+x.reps || 0) : 0), 0);

// Detalle de una sesión por ejercicio (en el orden en que se hicieron): series kg × reps, kilos levantados y carga máxima.
// previas: sesiones anteriores; `antes` = kilos de ese ejercicio la última vez que se hizo (null si es la primera).
export function detalleKg(series, previas = []) {
  const por = new Map();
  for (const x of series) (por.get(x.ex) ?? por.set(x.ex, { ex: x.ex, g: x.g, series: [] }).get(x.ex)).series.push({ kg: x.kg, reps: +x.reps || 0 });
  return [...por.values()].map(e => {
    const ult = [...previas].reverse().find(s => s.series.some(y => y.ex === e.ex));
    return { ...e, kg: tonelaje(e.series), max: Math.max(0, ...e.series.map(y => +y.kg || 0)), reps: e.series.reduce((a, y) => a + y.reps, 0),
      antes: ult ? tonelaje(ult.series.filter(y => y.ex === e.ex)) : null };
  });
}

// Media de kg por sesión, total y por grupo (en las sesiones donde se trabajó ese grupo). desde = ms; 0 = todo el historial.
export function tonelajeMedio(sesiones, desde = 0) {
  const ss = sesiones.filter(s => +new Date(s.fecha) >= desde && tonelaje(s.series) > 0);
  const grupos = {};
  for (const s of ss) for (const g of new Set(s.series.map(x => x.g))) {
    const t = tonelaje(s.series.filter(x => x.g === g));
    if (t > 0) (grupos[g] ??= []).push(t);
  }
  const media = v => v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0;
  return { sesiones: ss.length, media: media(ss.map(s => tonelaje(s.series))), grupos: Object.fromEntries(Object.entries(grupos).map(([g, v]) => [g, { media: media(v), sesiones: v.length }])) };
}

// ---------- Nivel de fuerza por grupo: Básico, Intermedio, Avanzado ----------
// Fuerza relativa = 1RM estimado (Epley: kg × (1 + reps/30), series de ≤ 12 reps) / peso corporal, en el mejor ejercicio de referencia
// del grupo. Umbrales [intermedio, avanzado] en × peso corporal, para hombres; en mujeres se multiplican por SEXO_F (tablas de
// estándares de fuerza de uso común: referencia práctica, no un estudio). Se usa el mejor registro de las últimas VENTANA_NIVEL
// semanas, así el nivel baja si dejas de entrenar.
// Puntaje continuo 0–3: 0–1 Básico (camino a intermedio), 1–2 Intermedio, 2–3 Avanzado (3 = 25 % sobre el umbral avanzado).
export const NIVEL_REF = {
  piernas: { pm_hex: [1.25, 1.75], hack: [1.5, 2.25] },   // la hack carga más que una barra (el carro ayuda)
  espalda: { remo_barra: [0.75, 1.0], jalon: [0.8, 1.1] },
  empuje: { press_incl: [0.75, 1.0], militar: [0.5, 0.7] },
  brazos: { curl_mart: [0.15, 0.25] },          // por mancuerna
  core: { abs_disco: [0.1, 0.2] },               // peso del disco (no 1RM: se hace a 20 repeticiones)
  potencia: { swing: [0.2, 0.3] },               // kettlebell
};
export const NIVELES = ['Básico', 'Intermedio', 'Avanzado'];
export const SEXO_F = 0.65, VENTANA_NIVEL = 8;
export const e1rm = (kg, reps) => +kg > 0 && +reps > 0 && +reps <= 12 ? +kg * (1 + +reps / 30) : 0;
const CARGA_DIRECTA = new Set(['abs_disco']); // se compara la carga usada, no el 1RM
const fuerzaDe = (ex, x) => CARGA_DIRECTA.has(ex) ? +x.kg || 0 : e1rm(x.kg, x.reps);
export const nivelTxt = x => NIVELES[Math.min(2, Math.floor(x))];
const puntaje = (r, [a, b]) => r < a ? r / a : r < b ? 1 + (r - a) / (b - a) : Math.min(3, 2 + (r - b) / (b * .25));

// Peso corporal a una fecha: el último registro de peso hasta ese día; si no hay, el del perfil.
export const pesoEn = (perfil, pesos = [], fecha = new Date()) =>
  +([...pesos].filter(x => x.fecha <= iso(fecha)).sort((a, b) => a.fecha < b.fecha ? -1 : 1).at(-1)?.kg ?? perfil?.peso) || 0;

// Nivel de cada grupo a una fecha: { g: { puntaje, nivel, ex, ratio, falta } } (null si no hay registros o peso).
// falta = kg de 1RM estimado que faltan para el siguiente nivel en ese ejercicio.
export function niveles(sesiones, perfil = {}, pesos = [], fecha = new Date()) {
  const bw = pesoEn(perfil, pesos, fecha), f = perfil?.sexo === 'm' ? SEXO_F : 1;
  const hasta = +new Date(fecha) + 864e5, desde = hasta - VENTANA_NIVEL * 7 * 864e5;
  const mejor = {};
  for (const s of sesiones) { const t = +new Date(s.fecha); if (t < desde || t >= hasta) continue;
    for (const x of s.series) mejor[x.ex] = Math.max(mejor[x.ex] ?? 0, fuerzaDe(x.ex, x)); }
  return Object.fromEntries(Object.entries(NIVEL_REF).map(([g, refs]) => {
    if (!bw) return [g, null];
    const op = Object.entries(refs).filter(([ex]) => mejor[ex] > 0).map(([ex, [a, b]]) => {
      const u = [a * f, b * f], ratio = mejor[ex] / bw, p = puntaje(ratio, u);
      return { ex, ratio, puntaje: p, nivel: nivelTxt(p), falta: p < 2 ? Math.ceil((u[p < 1 ? 0 : 1] - ratio) * bw) : 0 };
    }).sort((x, y) => y.puntaje - x.puntaje);
    return [g, op[0] ?? null];
  }));
}

// Progresión: nivel de cada grupo en cada fecha con sesión de fuerza. [{ fecha, g: puntaje | null }]
export function progresionNiveles(sesiones, perfil = {}, pesos = []) {
  const fechas = [...new Set(sesiones.filter(s => s.series?.some(x => +x.kg > 0)).map(s => iso(s.fecha)))].sort();
  return fechas.map(fecha => ({ fecha, ...Object.fromEntries(Object.entries(niveles(sesiones, perfil, pesos, fecha)).map(([g, n]) => [g, n?.puntaje ?? null])) }));
}

// Máximo kg por sesión para un ejercicio: [{fecha, kg}]
export function serieKg(sesiones, exId) {
  return sesiones
    .map(s => ({ fecha: s.fecha, kg: Math.max(-1, ...s.series.filter(x => x.ex === exId).map(x => +x.kg || 0)) }))
    .filter(p => p.kg >= 0);
}

export function logros(sesiones, fecha = new Date()) {
  const r = resumenSemana(sesiones, fecha);
  const previas = sesiones.filter(s => lunes(s.fecha) < lunes(fecha)).flatMap(s => s.series);
  const record = r.lista.some(s => s.series.some(x => {
    const antes = previas.filter(y => y.ex === x.ex).map(y => +y.kg || 0);
    return antes.length > 0 && +x.kg > Math.max(...antes);
  }));
  let racha = 0;
  for (let d = new Date(fecha); resumenSemana(sesiones, d).sesiones >= META; d.setDate(d.getDate() - 7)) racha++;
  return [
    { t: `Meta semanal: ${META} sesiones`, ok: r.sesiones >= META, i: '🎯' },
    { t: `Los ${Object.keys(GRUPOS).length} grupos en la semana`, ok: r.pendientes.length === 0, i: '🔷' },
    { t: 'Récord personal de carga', ok: record, i: '🏆' },
    { t: 'Abdominales 2 veces', ok: r.lista.filter(s => s.abs).length >= 2, i: '🔥' },
    { t: 'Entrenaste un día de lluvia', ok: r.lista.some(s => s.clima?.lluvia), i: '🌧️' },
    { t: '60 series en la semana', ok: r.series >= 60, i: '💪' },
    { t: racha > 1 ? `Racha de ${racha} semanas cumpliendo` : 'Racha: 2 semanas seguidas cumpliendo', ok: racha >= 2, i: '📈' },
  ];
}

// Resumen de la semana anterior (se muestra los lunes) con un mensaje para seguir.
export function resumenAnterior(sesiones, fecha = new Date()) {
  const d = new Date(fecha); d.setDate(d.getDate() - 7);
  const r = resumenSemana(sesiones, d), p = new Date(d); p.setDate(p.getDate() - 7);
  const msg = r.sesiones >= META ? `¡Meta cumplida con ${r.sesiones} sesiones! Mantén el ritmo esta semana.`
    : r.sesiones === 0 ? `Semana sin entrenar. Hoy es buen día para volver: ${META} sesiones y retomas la racha.`
    : `${r.sesiones} de ${META} sesiones: te faltó ${META - r.sesiones}. Esta semana vas por la meta.`;
  return { ...r, antes: resumenSemana(sesiones, p).sesiones, ganados: logros(sesiones, d).filter(l => l.ok), msg };
}

// Códigos WMO de Open-Meteo → etiqueta y minutos sugeridos.
export function interpretarClima(codigo, probLluvia = 0) {
  if (codigo >= 95) return { txt: 'Tormenta', i: '⛈️', lluvia: true, min: 30 };
  if ((codigo >= 71 && codigo <= 77) || codigo === 85 || codigo === 86) return { txt: 'Nieve', i: '❄️', lluvia: true, min: 45 };
  if ((codigo >= 51 && codigo <= 67) || (codigo >= 80 && codigo <= 82) || probLluvia >= 60) return { txt: 'Lluvia', i: '🌧️', lluvia: true, min: 45 };
  if (codigo <= 1) return { txt: 'Despejado', i: '☀️', lluvia: false, min: 75 };
  return { txt: codigo >= 45 ? 'Niebla' : 'Nublado', i: '⛅', lluvia: false, min: 60 };
}

// ================= Plan hacia una meta (ver METODOLOGIA.md) =================

// Zonas por reserva de FC (Karvonen); FCmáx estimada por la edad (Tanaka).
export const ZONAS = [
  [1, .5, .6, 'Recuperación', 'conversación fácil'], [2, .6, .7, 'Base aeróbica', 'frases completas'],
  [3, .7, .8, 'Tempo', 'frases cortas'], [4, .8, .9, 'Umbral · round de lucha', 'pocas palabras'], [5, .9, 1, 'Máximo', 'no puedes hablar'],
];
export const fcMax = p => Math.round(208 - 0.7 * p.edad);
export function zonas(p) {
  if (!p?.edad || !p?.fcRep) return null;
  const rep = +p.fcRep, res = fcMax(p) - rep;
  return ZONAS.map(([z, a, b, n, t]) => ({ z, n, t, de: Math.round(rep + a * res), a: Math.round(rep + b * res) }));
}

export const MOVILIDAD = ['Cuello: isometría 4 direcciones · 3 × 10 s', 'Puente de lucha suave adelante y atrás · 2 × 8', 'Escape de cadera (camarón) · 2 largos', 'Levantada técnica · 2 × 5 por lado', 'Rotaciones de cadera (CARs) · 5 por lado', '90/90 con cambio · 2 × 8', 'Apertura torácica · 8 por lado', 'Dislocaciones de hombro con banda · 2 × 10'];
export const ROUND = ['Sprawl × 5', 'Escape de cadera ida y vuelta', 'Swing kettlebell × 10', 'Oso (bear crawl) 10 m', 'Levantada técnica × 4', 'Burpee × 5'];

export const FASES = {
  base: { n: 'Base', factor: 1, rpe: '6-7', z2: 35,
    obj: 'Adaptar tendones y articulaciones y construir la base aeróbica. Mismas series que después (3–4 en los básicos), pero con 3–4 repeticiones en reserva (RPE 6–7); cardio en Z2.',
    fijas: ['fuerzaA', 'fuerzaB', 'z2'], variables: ['z2', 'movilidad'] },
  construccion: { n: 'Construcción', factor: 1, rpe: '7-8', z2: 40,
    obj: 'Subir la carga (RPE 7–8) y sumar intervalos en Z4 para la potencia aeróbica.',
    fijas: ['fuerzaA', 'fuerzaB', 'intervalos'], variables: ['z2', 'movilidad'] },
  especifica: { n: 'Específica BJJ', factor: .85, rpe: '7-8', z2: 40, rounds: 6,
    obj: 'Simular la lucha: rounds de 5 min de trabajo continuo en Z4–Z5 con 1 min de pausa. La fuerza se mantiene.',
    fijas: ['fuerzaA', 'fuerzaB', 'rounds'], variables: ['z2', 'rounds'] },
  descarga: { n: 'Descarga', factor: .6, rpe: '6-7', z2: 30, rounds: 3,
    obj: 'Bajar el volumen ~40 % (menos series) y mantener la intensidad (mismas cargas, RPE 6–7) y la frecuencia (A y B) para llegar descansado a la meta.',
    fijas: ['fuerzaA', 'fuerzaB', 'rounds'], variables: ['z2', 'movilidad'] },
};

// Fase de la semana s (0 = la del inicio) en un plan de `total` semanas; la última es descarga si hay ≥ 3.
export function faseDe(s, total) {
  if (total >= 3 && s === total - 1) return 'descarga';
  const f = s / Math.max(1, total - (total >= 3 ? 1 : 0));
  return f < 1 / 3 ? 'base' : f < 2 / 3 ? 'construccion' : 'especifica';
}

const semanasEntre = (a, b) => Math.round((dia(lunes(b)) - dia(lunes(a))) / 6048e5);
// meta = { nombre, inicio: 'YYYY-MM-DD', fecha: 'YYYY-MM-DD' }
export function estadoMeta(meta, hoy = new Date()) {
  const total = semanasEntre(meta.inicio, meta.fecha) + 1, s = semanasEntre(meta.inicio, hoy);
  const dias = Math.round((dia(meta.fecha) - dia(iso(hoy))) / 864e5);
  if (dias < 0) return { fin: true, total, dias };
  return { semana: s, total, dias, fase: faseDe(Math.min(s, total - 1), total) };
}

// Bloques de cardio: [{seg, z, txt}] con entrada en calor y vuelta a la calma de 5 min.
const conCalor = b => [{ seg: 300, z: 1, txt: 'Entrada en calor' }, ...b, { seg: 300, z: 1, txt: 'Vuelta a la calma' }];
const series = (n, trab, desc, z, txt) => Array.from({ length: n }, (_, i) => [{ seg: trab, z, txt: `${txt} ${i + 1}/${n}` }, i < n - 1 && { seg: desc, z: 1, txt: 'Pausa' }]).flat().filter(Boolean);
const caben = (min, trab, desc) => Math.floor((min * 60 - 600 + desc) / (trab + desc));
export const segBloques = b => b.reduce((a, x) => a + x.seg, 0);

// Una sesión del plan ajustada a los minutos disponibles.
export function sesion(tipo, fase, min = 60) {
  const F = FASES[fase];
  if (tipo === 'fuerzaA' || tipo === 'fuerzaB') { // Pierna (A) o Torso (B): explosividad → fuerza → músculo → core, en todas las fases
    const k = tipo.slice(-1);
    return { tipo: 'fuerza', i: k === 'A' ? '🦵' : '💪', n: `Fuerza · ${NOMBRE_SESION[k]}`, min, plantilla: { k, potencia: true }, factor: F.factor, rpe: F.rpe, dura: true,
      grupos: [...(k === 'A' ? ['piernas'] : ['espalda', 'empuje', 'brazos']), 'potencia', 'core'] };
  }
  if (tipo === 'z2') {
    const m = Math.min(F.z2, min);
    return { tipo, i: '🫁', n: 'Cardio base Z2', modo: 'Trote, bici, remo o elíptica', min: m, bloques: [{ seg: m * 60, z: 2, txt: 'Z2 continuo' }] };
  }
  if (tipo === 'intervalos') {
    const n = Math.min(6, caben(min, 180, 120));
    return { tipo, i: '⏱️', n: `Intervalos ${n} × 3 min Z4`, modo: 'Bici, remo o assault bike', dura: true, bloques: conCalor(series(n, 180, 120, 4, 'Intervalo')) };
  }
  if (tipo === 'rounds') {
    const n = Math.min(F.rounds ?? 6, caben(min, 300, 60));
    return { tipo, i: '🥋', n: `Rounds de lucha ${n} × 5 min`, modo: 'Circuito continuo, sin parar dentro del round', items: ROUND, dura: true, bloques: conCalor(series(n, 300, 60, 4, 'Round')) };
  }
  return { tipo: 'movilidad', i: '🧘', n: 'Movilidad + cuello', min: 25, items: MOVILIDAD };
}
// Duración real de cualquier sesión del plan.
export const minSesion = x => x.bloques ? Math.round(segBloques(x.bloques) / 60) : x.min;

// ---------- Metas de la semana: fijas (no se negocian) y variables (si el día da) ----------
// Con deporte en la semana (fútbol, partido…), la sesión intensa fija pasa a Z2 variable: el partido ya es trabajo intermitente.
// Fuera de la descarga se suma una 3.ª sesión de fuerza variable que alterna Pierna y Torso por semana (`semana` = n.º de semana del plan):
// así cada zona se entrena 3 veces cada 2 semanas, o 2 por semana si se hacen 4 (ACSM 2026: ≥ 2 sesiones por semana por músculo).
export function metasSemana(fase, hayDeporte = false, semana = 0) {
  const F = FASES[fase], extra = fase === 'descarga' ? [] : [semana % 2 ? 'fuerzaB' : 'fuerzaA'];
  const lista = [...F.fijas.map(t => [t, true]), ...[...extra, ...F.variables].map(t => [t, false])], n = {};
  const k = lista.findIndex(([t, f]) => f && (t === 'intervalos' || t === 'rounds'));
  if (hayDeporte && k >= 0) lista[k] = ['z2', false];
  return lista.map(([tipo, fija]) => { n[tipo] = (n[tipo] || 0) + 1; return { id: n[tipo] > 1 ? tipo + n[tipo] : tipo, tipo, fija }; });
}
const cat = t => t.startsWith('fuerza') ? 'fuerza' : t;
// Lo que falta: cada sesión hecha descuenta su meta (por id si salió del plan; si no, por tipo).
export function pendientes(items, hechas) {
  const quedan = [...items];
  for (const s of hechas) {
    let i = quedan.findIndex(x => x.id === s.item);
    if (i < 0) i = quedan.findIndex(x => cat(x.tipo) === (s.tipo || 'fuerza'));
    if (i >= 0) quedan.splice(i, 1);
  }
  return quedan;
}

// ---------- Calendario: el bloque "Ejercicio" se mueve; todo lo demás es fijo ----------
export const RE_ENTRENO = /ejercicio|entren|gym|gimnasio/i, RE_SUAVE = /suave|elong/i, RE_DEPORTE = /f[uú]tbol|partido|pichanga|bjj|jiu|p[aá]del|tenis/i;
export const esBloque = t => RE_ENTRENO.test(t) && !RE_SUAVE.test(t);
export const hhmm = ms => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
export const aMs = (f, hora) => +dia(`${f}T${hora}`);
// Disponibilidad de un día: bloque de entreno (si hay), huecos libres ≥ 30 min entre `de` y `a` horas
// sin contar el bloque, deporte del día y el evento fijo que choca con el bloque. Hoy parte desde `ahora`.
export function dispDia(eventos, f, { de = 7, a = 22, ahora = null } = {}) {
  const ev = eventos.map(e => ({ t: e.t || '', ini: +dia(e.ini), fin: +dia(e.fin) })).filter(e => iso(e.ini) === f);
  const bloque = ev.find(e => esBloque(e.t)) || null, fijos = ev.filter(e => !esBloque(e.t));
  let t = aMs(f, '00:00') + de * 36e5;
  const fin = aMs(f, '00:00') + a * 36e5, huecos = [];
  if (ahora && iso(ahora) === f) t = Math.max(t, Math.ceil((+ahora + 15 * 6e4) / 9e5) * 9e5);
  for (const [x, y] of [...fijos.map(e => [e.ini, e.fin]).sort((p, q) => p[0] - q[0]), [fin, fin]]) {
    if (Math.min(x, fin) - t >= 30 * 6e4) huecos.push([t, Math.min(x, fin)]);
    t = Math.max(t, y);
  }
  return { bloque, huecos, deporte: ev.find(e => RE_DEPORTE.test(e.t))?.t,
    choque: bloque ? fijos.find(e => e.ini < bloque.fin && e.fin > bloque.ini)?.t : undefined };
}
// Dónde va una sesión de `need` min: en el bloque si cabe libre; si no, en el hueco más cercano a `pref` (ms).
export function ubicar(d, need, pref) {
  const b = d.bloque;
  if (b && (b.fin - b.ini) / 6e4 >= need && d.huecos.some(([x, y]) => x <= b.ini && b.fin <= y)) return { ini: b.ini, min: Math.round((b.fin - b.ini) / 6e4), mover: false };
  let mejor = null;
  for (const [x, y] of d.huecos) {
    if (y - x < need * 6e4) continue;
    const s = Math.min(Math.max(pref, x), y - need * 6e4);
    if (!mejor || Math.abs(s - pref) < Math.abs(mejor - pref)) mejor = s;
  }
  return mejor === null ? null : { ini: mejor, min: need, mover: true };
}
// Hora habitual: la del bloque de entreno más repetido en el calendario (19:30 si no hay ninguno).
export const horaHabitual = eventos => {
  const c = {}; for (const e of eventos.filter(e => esBloque(e.t || ''))) { const h = hhmm(+dia(e.ini)); c[h] = (c[h] || 0) + 1; }
  return Object.keys(c).sort((a, b) => c[b] - c[a])[0] ?? '19:30';
};
// Pierna y Torso llevan core: 75 min, para que entren los 4 bloques (explosividad, fuerza, músculo, core).
const minimo = (tipo, fase) => tipo.startsWith('fuerza') ? (sesion(tipo, fase).grupos.includes('core') ? 75 : 60) : minSesion(sesion(tipo, fase));

// Reparte lo pendiente en los días que quedan. dias: [{fecha, d: dispDia, elegido?: {item, hora, min}, hecho?}].
// Primero lo que el usuario fijó para el día; luego las fijas y después las variables, en el primer día donde quepan,
// sin dos sesiones duras seguidas si hay alternativa. Los días de deporte solo reciben movilidad.
export function distribuir(fase, pend, dias, pref = '19:30') {
  const quedan = [...pend].sort((a, b) => b.fija - a.fija);
  const out = dias.map(x => ({ fecha: x.fecha, deporte: x.d.deporte, choque: x.d.choque, bloque: !!x.d.bloque, hecho: !!x.hecho }));
  const poner = (i, it, u, elegido = false) => Object.assign(out[i], { item: it, ses: sesion(it.tipo, fase, u.min), hora: hhmm(u.ini), min: u.min,
    mover: elegido ? !(x => x && hhmm(x.ini) === hhmm(u.ini) && Math.round((x.fin - x.ini) / 6e4) === u.min)(dias[i].d.bloque) : u.mover, elegido });
  dias.forEach((x, i) => {
    if (!x.elegido || x.hecho) return;
    const k = quedan.findIndex(p => p.id === x.elegido.item);
    if (k >= 0) poner(i, quedan.splice(k, 1)[0], { ini: aMs(x.fecha, x.elegido.hora), min: +x.elegido.min }, true);
    else out[i].libre = true; // el usuario dejó el día libre
  });
  const dura = i => !!out[i]?.ses?.dura;
  for (const it of [...quedan]) {
    const need = minimo(it.tipo, fase);
    const opciones = out.map((o, i) => i).filter(i => !out[i].item && !out[i].hecho && !out[i].libre && (!out[i].deporte || it.tipo === 'movilidad'));
    const sinSeguidas = opciones.filter(i => !sesion(it.tipo, fase).dura || (!dura(i - 1) && !dura(i + 1)));
    for (const i of [...sinSeguidas, ...opciones]) {
      const u = ubicar(dias[i].d, need, aMs(dias[i].fecha, pref));
      if (u) { poner(i, it, u); quedan.splice(quedan.indexOf(it), 1); break; }
    }
  }
  return { dias: out, sinLugar: quedan };
}

// Nutrición del día por kg de peso (ISSN, ACSM): proteína 1,8 g/kg; carbohidrato según la carga; agua 35 ml/kg + 0,6 L/h.
export const CHO = { descanso: 3, movilidad: 3, z2: 4, fuerza: 5, intervalos: 6, rounds: 6, deporte: 6 };
export const TIP = {
  descanso: 'Día liviano: carbohidrato moderado y proteína repartida en 4 comidas.',
  movilidad: 'Día liviano: carbohidrato moderado y proteína repartida en 4 comidas.',
  z2: 'Sesión aeróbica: no requiere nada especial; agua durante.',
  fuerza: 'Antes (1–3 h): comida con carbohidrato y proteína. Después: 20–40 g de proteína en las 2 h siguientes.',
  intervalos: 'Sesión intensa: carbohidrato 1–3 h antes, 400–800 ml de agua por hora y carbohidrato + proteína después.',
  rounds: 'Sesión intensa: carbohidrato 1–3 h antes, 400–800 ml de agua por hora y carbohidrato + proteína después.',
  deporte: 'Día de partido: carbohidrato 1–3 h antes y repón con carbohidrato + proteína al terminar.',
};
export function nutricion(peso, tipo = 'descanso', minEntreno = 0) {
  if (!+peso) return null;
  return { prot: Math.round(peso * 1.8 / 5) * 5, cho: Math.round(peso * CHO[tipo] / 10) * 10,
    agua: Math.round((peso * .035 + minEntreno / 60 * .6) * 4) / 4, tip: TIP[tipo] };
}

// ---------- Dieta según objetivo (ver METODOLOGIA.md §4.1) ----------
// Gasto = Mifflin-St Jeor × factor del día; −20 % para perder grasa, +10 % para ganar músculo.
// Proteína primero, grasa 25 % de las calorías y el carbohidrato completa (sube los días de entreno).
export const OBJETIVOS = {
  perder: { n: 'Perder grasa', i: '🔥', kcal: .8, prot: 2.2 },
  mantener: { n: 'Mantener y rendir', i: '⚖️', kcal: 1, prot: 1.8 },
  ganar: { n: 'Ganar músculo', i: '💪', kcal: 1.1, prot: 2 },
};
export const ACTIVIDAD = { descanso: 1.35, movilidad: 1.4, z2: 1.5, fuerza: 1.55, intervalos: 1.65, rounds: 1.7, deporte: 1.7 };
export const tmb = p => Math.round(10 * p.peso + 6.25 * p.altura - 5 * p.edad + (p.sexo === 'm' ? -161 : 5));
export function dieta(p, tipo = 'descanso', minEntreno = 0) {
  const base = nutricion(p?.peso, tipo, minEntreno), O = OBJETIVOS[p?.objetivo];
  if (!base || !O || !p.altura || !p.edad) return base;
  const kcal = Math.round(tmb(p) * ACTIVIDAD[tipo] * O.kcal / 50) * 50, prot = Math.round(p.peso * O.prot / 5) * 5, gra = Math.round(kcal * .25 / 9 / 5) * 5;
  return { ...base, kcal, prot, gra, cho: Math.max(0, Math.round((kcal - prot * 4 - gra * 9) / 40) * 10) };
}
// Cambio de peso por semana con el objetivo en un día promedio (7700 kcal ≈ 1 kg).
export const kgSemana = p => Math.round(tmb(p) * 1.5 * (OBJETIVOS[p.objetivo].kcal - 1) * 7 / 77) / 100;

// Alimentos por 100 g: [nombre, proteína, carbohidrato, grasa, gramos por unidad (se muestra en unidades)].
export const ALIMENTOS = {
  huevo: ['Huevo', 13, 1, 10, 50], pavo: ['Jamón de pavo', 20, 2, 3], yogur: ['Yogur griego natural', 10, 4, .4], quesillo: ['Quesillo', 12, 3, 4],
  pollo: ['Pechuga de pollo (cocida)', 31, 0, 4], vacuno: ['Posta o lomo (cocido)', 28, 0, 8], atun: ['Atún al agua', 26, 0, 1], salmon: ['Salmón', 22, 0, 12], merluza: ['Merluza o reineta', 18, 0, 1.5],
  pan: ['Pan integral', 9, 43, 3], avena: ['Avena', 13, 66, 7], arroz: ['Arroz (cocido)', 2.7, 28, .3], papa: ['Papa (cocida)', 2, 20, .1],
  fideos: ['Fideos (cocidos)', 5.8, 31, .9], porotos: ['Porotos o lentejas (cocidos)', 9, 20, .5], platano: ['Plátano (1 mediano ≈ 120 g)', 1.1, 23, .3],
  palta: ['Palta', 2, 9, 15], aceite: ['Aceite de oliva', 0, 0, 100], mani: ['Maní sin sal', 26, 16, 49], nueces: ['Nueces', 15, 14, 65],
};
// Platos: ing = [proteínas, carbohidrato, grasa]; los gramos salen de porciones(). La foto es img/platos/<id>.jpg (Wikimedia Commons, cr = autor · licencia · fuente).
export const PLATOS = {
  revuelto: { n: 'Huevos revueltos con pavo y pan tostado', ing: [['pavo'], 'pan', 'huevo'], cr: ['HaJunkiyada', 'CC BY-SA 4.0', 'Liat_Portal_for_Foodie_Disorder_-_Israeli_Breakfast_in_SF.jpg'],
    pasos: ['Bate los huevos con sal y pimienta.', 'Cocínalos a fuego bajo revolviendo hasta que cuajen; agrega el pavo picado al final.', 'Sirve con el pan tostado y tomate.'] },
  avena: { n: 'Avena con yogur griego y nueces', ing: [['yogur'], 'avena', 'nueces'], cr: ['Shisma', 'CC BY 4.0', 'Banana_blueberry_oatmeal.jpg'],
    pasos: ['Cuece la avena 3–4 minutos en agua (o déjala remojando la noche anterior).', 'Sirve con el yogur encima.', 'Termina con las nueces picadas y canela; fruta si quieres.'] },
  tostada_huevo: { n: 'Tostadas con huevo, pavo y quesillo', ing: [['pavo', 'quesillo'], 'pan', 'huevo'], cr: ['Pequeño mar', 'CC BY-SA 4.0', 'Avocado_toast.jpg'],
    pasos: ['Tuesta el pan.', 'Cuece los huevos 7 minutos (o a la plancha).', 'Arma: pavo, quesillo en láminas, tomate y el huevo encima.'] },
  pollo_arroz: { n: 'Pollo a la plancha con arroz', ing: [['pollo'], 'arroz', 'aceite'], cr: ['T.Tseng', 'CC BY 2.0', 'Hainanese_Chicken_Rice,_with_asparagus.jpg'],
    pasos: ['Cuece el arroz (1 taza de arroz por 2 de agua, 15–18 min).', 'Aliña la pechuga con sal, ajo y comino; plancha 5–6 min por lado.', 'Sirve con verduras y el aceite crudo encima.'] },
  carne_papas: { n: 'Carne a la plancha con papas', ing: [['vacuno'], 'papa', 'aceite'], cr: ['HaJunkiyada', 'CC BY-SA 4.0', 'Liat_Portal_for_Foodie_Disorder_-_Homemade_steak_with_roasted_potatoes.jpg'],
    pasos: ['Cuece las papas con cáscara 20 min (o al horno en cubos con el aceite).', 'Sella la carne en sartén muy caliente 3–4 min por lado y déjala reposar.', 'Acompaña con ensalada.'] },
  porotos_atun: { n: 'Ensalada de porotos con atún', ing: [['atun'], 'porotos', 'aceite'], cr: ['Katrin Gilger', 'CC BY-SA 2.0', 'Insalata_di_Fagioli_e_Tonno_–_Bohnensalat_mit_Thunfisch_(7327273414).jpg'],
    pasos: ['Enjuaga los porotos o lentejas cocidos (sirven los de tarro).', 'Mezcla con el atún escurrido, cebolla morada, tomate y cilantro.', 'Aliña con el aceite, limón y sal.'] },
  yogur_platano: { n: 'Yogur con plátano y maní', ing: [['yogur'], 'platano', 'mani'], cr: ['Daderot', 'CC0', 'Yogurt_with_raisins_and_banana_-_Massachusetts.jpg'],
    pasos: ['Sirve el yogur en un pote.', 'Agrega el plátano en rodajas y el maní encima.'] },
  pan_quesillo: { n: 'Pan integral con quesillo y palta', ing: [['quesillo'], 'pan', 'palta'], cr: ['Jami430', 'CC BY-SA 4.0', 'Avocado_toast_in_Stockholm,_Sweden.jpg'],
    pasos: ['Tuesta el pan.', 'Unta la palta y agrega el quesillo en láminas con tomate.'] },
  sandwich_atun: { n: 'Sándwich de atún', ing: [['atun'], 'pan', 'palta'], cr: ['jeffreyw', 'CC BY 2.0', 'Tuna_salad_sandwich_(1).jpg'],
    pasos: ['Mezcla el atún escurrido con la palta molida, limón y sal.', 'Arma el sándwich con lechuga y tomate.'] },
  pescado_papas: { n: 'Pescado al horno con papas y palta', ing: [['merluza'], 'papa', 'palta'], cr: ['Prayitno', 'CC BY 2.0', 'Grilled_Salmon_(15950616571).jpg'],
    pasos: ['Hornea el pescado a 200 °C por 12–15 min con sal, limón y eneldo (si usas salmón, omite la palta: ya trae la grasa).', 'Cuece las papas 20 min.', 'Sirve con la palta y ensalada verde.'] },
  pollo_fideos: { n: 'Fideos con pollo salteado', ing: [['pollo'], 'fideos', 'aceite'], cr: ['Jpatokal', 'CC BY-SA 4.0', 'Good_Meat_Cultivated_Chicken_pasta_dish.jpg'],
    pasos: ['Cuece los fideos al dente.', 'Saltea el pollo en tiras con el aceite, ajo y verduras (porotos verdes, zapallo italiano).', 'Mezcla todo y ajusta con sal y pimienta.'] },
  tortilla: { n: 'Tortilla de papas con pavo', ing: [['pavo'], 'papa', 'huevo'], cr: ['Kent Wang', 'CC BY-SA 2.0', 'Tortilla_de_patata_-_San_Sebastián.jpg'],
    pasos: ['Cuece las papas en láminas finas (o usa papas cocidas del almuerzo).', 'Bate los huevos, agrega papas y pavo picado.', 'Cuaja en sartén antiadherente a fuego bajo, 5 min por lado (da vuelta con un plato).'] },
};
// [clave, nombre, fracción del día, platos]; rota cada día y se puede cambiar por otro si faltan ingredientes.
export const COMIDAS = [
  ['desayuno', 'Desayuno', .25, ['revuelto', 'avena', 'tostada_huevo']],
  ['almuerzo', 'Almuerzo', .35, ['pollo_arroz', 'carne_papas', 'porotos_atun']],
  ['colacion', 'Colación', .15, ['yogur_platano', 'pan_quesillo', 'sandwich_atun']],
  ['cena', 'Cena', .25, ['pescado_papas', 'pollo_fideos', 'tortilla']],
];
const kcalDe = (p, c, g) => Math.round(p * 4 + c * 4 + g * 9);
// Gramos de cada alimento para llegar a {prot, cho, gra}: cada grupo cubre su macro descontando lo que aportan
// los otros; se repite porque todos aportan a los tres (Gauss-Seidel, converge en pocas vueltas).
export function porciones(obj, [prots, carb, gras]) {
  const grupos = [prots, [carb], [gras]], meta = [obj.prot, obj.cho, obj.gra], g = {}, m = (id, k) => ALIMENTOS[id][k + 1] / 100;
  for (let v = 0; v < 8; v++) grupos.forEach((ids, k) => {
    const otros = Object.entries(g).filter(([id]) => !ids.includes(id)).reduce((a, [id, x]) => a + x * m(id, k), 0);
    ids.forEach(id => { g[id] = Math.max(0, (meta[k] - otros) / ids.length / m(id, k)); });
  });
  const items = Object.entries(g).map(([id, x]) => {
    const u = ALIMENTOS[id][4], gr = u ? Math.max(1, Math.round(x / u)) * u : Math.round(x / 5) * 5;
    return { id, gr, txt: `${ALIMENTOS[id][0]} ${u ? `× ${gr / u}` : `${gr} g`}` };
  }).filter(x => x.gr > 0);
  const tot = k => Math.round(items.reduce((a, x) => a + x.gr * m(x.id, k), 0));
  return { items, prot: tot(0), cho: tot(1), gra: tot(2), kcal: kcalDe(tot(0), tot(1), tot(2)) };
}
// elegidos = { comida: plato } que el usuario cambió hoy; alt = los otros platos de esa comida.
export function menu(d, fecha, elegidos = {}) {
  const n = Math.round(dia(fecha) / 864e5);
  return COMIDAS.map(([k, nom, s, ops]) => {
    const plato = ops.includes(elegidos[k]) ? elegidos[k] : ops[n % ops.length];
    return { k, nom, plato, alt: ops.filter(o => o !== plato), ...porciones({ prot: d.prot * s, cho: d.cho * s, gra: d.gra * s }, PLATOS[plato].ing) };
  });
}

// El Pal (la silueta de Inicio) reacciona a lo comido. cara: −1 triste, 0 neutro, 1 contento, 2 feliz.
export function animoPal(d, comido, hora = 12) {
  const k = comido.kcal / d.kcal, p = comido.prot / d.prot;
  if (k > 1.15) return { cara: -1, msg: 'Me pasé de calorías hoy. Mañana volvemos al plan, sin drama.' };
  if (k >= .9 && p >= .9) return { cara: 2, msg: '¡Lleno y fuerte! Cumplimos la meta del día 💪' };
  if (!comido.n) return hora < 11 ? { cara: 0, msg: '¡Buenos días! Partamos con el desayuno.' } : { cara: -1, msg: 'Tengo hambre… todavía no registras nada hoy.' };
  if (p < k - .15) return { cara: 0, msg: `Me faltan ${Math.round(d.prot - comido.prot)} g de proteína para recuperar los músculos.` };
  return { cara: 1, msg: `Vamos bien: quedan ${Math.round(d.kcal - comido.kcal)} kcal para hoy.` };
}

// Metas del día. Cuenta para la racha si te moviste y cumpliste al menos 5 de las 7 (desde que se sumó la creatina;
// antes, 4 de 6, para no cambiar la racha ya hecha).
export const DESDE_CREATINA = '2026-11-17';
export const metasMinimas = f => !f || f >= DESDE_CREATINA ? 5 : 4;
export const diaCumplido = (b, f) => !!b?.mov && Object.values(b).filter(v => v === true).length >= metasMinimas(f);
export function racha(basicos, hoy = iso(new Date())) {
  let n = 0, f = diaCumplido(basicos[hoy], hoy) ? hoy : sumarDias(hoy, -1); // hoy no corta la racha hasta que termine
  while (diaCumplido(basicos[f], f)) { n++; f = sumarDias(f, -1); }
  let mejor = 0, run = 0, prev = null;
  for (const d of Object.keys(basicos).filter(d => diaCumplido(basicos[d], d)).sort()) {
    run = prev && sumarDias(prev, 1) === d ? run + 1 : 1; mejor = Math.max(mejor, run); prev = d;
  }
  return { actual: n, mejor };
}

// Semanas lunes a domingo, la actual primero, para analizar la constancia de 7 en 7.
export function semanasRacha(basicos, hoy = iso(new Date()), n = 6) {
  return Array.from({ length: n }, (_, s) => {
    const l = sumarDias(lunes(hoy), -7 * s);
    const dias = Array.from({ length: 7 }, (_, i) => { const f = sumarDias(l, i); return { f, ok: diaCumplido(basicos[f], f), futuro: f > hoy }; });
    return { l, dias, cumplidos: dias.filter(d => d.ok).length };
  });
}
// Día pasado más antiguo (hasta 7 atrás) sin cumplir y aún sin consultar. No pregunta por fechas previas al primer registro.
export function diaPorRevisar(basicos, revisados = {}, hoy = iso(new Date())) {
  const primero = Object.keys(basicos).sort()[0];
  for (let i = 7; primero && i > 0; i--) {
    const f = sumarDias(hoy, -i);
    if (f >= primero && !revisados[f] && !diaCumplido(basicos[f], f)) return f;
  }
  return null;
}

// ---------- Estimar una comida sin pesar (porciones típicas) ----------
// [patrón, kcal/100 g, proteína/100 g, g por unidad (huevo, rebanada, presa…), g por plato/porción].
// Valores de tablas de composición (USDA / INTA Chile) para preparaciones cocidas; son orientativos (±20 %).
const COMUN = [
  [/huevo/, 143, 12.6, 50, 100], [/pechuga|pollo|presa|pavo asado/, 165, 31, 120, 150], [/cerdo|chancho|costilla|lomo liso/, 240, 26, 120, 150],
  [/carne|vacuno|posta|lomo|bife|churrasco|asado|filete|molida|albondiga/, 215, 26, 120, 150], [/salmon/, 208, 20, 120, 150],
  [/atun/, 116, 26, 120, 120], [/merluza|reineta|pescado|congrio|pejerrey|jurel/, 105, 20, 120, 150], [/jamon|pavo|fiambre/, 105, 17, 20, 60],
  [/quesillo|queso fresco|ricota/, 160, 12, 30, 60], [/queso/, 350, 25, 25, 50], [/yogur.*griego|griego/, 100, 9, 125, 150], [/yogur|yogurt/, 65, 4, 125, 150],
  [/leche/, 60, 3.2, 200, 200], [/marraqueta|batido/, 275, 9, 90, 90], [/hallulla/, 300, 9, 85, 85], [/pan|tostada|sandwich de molde/, 265, 9, 40, 80],
  [/arroz/, 130, 2.7, 160, 200], [/fideo|tallarin|pasta|espagueti|spaghetti|macarron|ravioles/, 158, 5.8, 160, 220],
  [/papas? fritas|fritas/, 312, 3.4, 120, 120], [/pure/, 100, 2, 150, 200], [/papa|camote/, 87, 2, 150, 200],
  [/poroto|lenteja|garbanzo|legumbre/, 120, 8, 150, 250], [/avena/, 75, 3, 250, 250], [/cereal/, 380, 8, 30, 40], [/platano|banana/, 89, 1.1, 120, 120],
  [/manzana|pera|durazno/, 55, .4, 170, 170], [/naranja|mandarina|kiwi|fruta|uva|sandia|melon|frutilla|arandano/, 50, .8, 120, 150], [/palta|aguacate/, 160, 2, 100, 100],
  [/aceite|mantequilla|margarina/, 800, 0, 14, 14], [/mani|nuez|nueces|almendra|castana|pistacho|frutos secos/, 600, 21, 30, 30],
  [/hamburguesa/, 295, 15, 200, 200], [/completo|hot dog|italiano/, 270, 9, 250, 250], [/sandwich|sanguche|churrasco italiano/, 250, 11, 180, 180],
  [/pizza/, 270, 11, 110, 220], [/empanada/, 220, 7.5, 140, 140], [/pastel de choclo/, 180, 8, 350, 350], [/lasana/, 160, 8, 300, 300],
  [/charquican/, 110, 6, 350, 350], [/cazuela|sopa|caldo|crema/, 70, 5, 400, 400], [/ensalada|verdura|tomate|lechuga|brocoli|zapallo/, 30, 1.5, 150, 150],
  [/proteina en polvo|whey|scoop/, 380, 75, 30, 30], [/chocolate/, 540, 6, 20, 40], [/galleta/, 450, 6, 12, 40], [/helado/, 200, 3.5, 100, 100],
  [/bebida|gaseosa|coca|jugo|cerveza/, 43, .3, 350, 350], [/vino/, 85, .1, 150, 150],
];
const CANT = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, medio: .5, media: .5 };
const UNID = { plato: 'p', platos: 'p', porcion: 'p', porciones: 'p', racion: 'p', raciones: 'p', taza: 150, tazas: 150, cucharada: 14, cucharadas: 14,
  cucharadita: 5, cucharaditas: 5, vaso: 200, vasos: 200, copa: 150, copas: 150, punado: 30, punados: 30 };
const sinTilde = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// items = [{t, g}] (g opcional). Devuelve { kcal, prot, txt, nota, sinReconocer }.
export function estimarTexto(items) {
  const partes = [], sin = [];
  for (const it of items) {
    const g = +String(it.g).replace(',', '.') || 0;
    const segs = String(it.t).split(/,|;|\n|\sy\s|\scon\s|\s\+\s/).map(x => x.trim()).filter(Boolean);
    for (const seg of segs) {
      let t = sinTilde(seg), gr = g && segs.length === 1 ? g : 0, q = 1, x;
      if (!gr && (x = t.match(/(\d+(?:[.,]\d+)?)\s*(?:g|gr|grs|gramos|ml)\b/))) { gr = +x[1].replace(',', '.'); t = t.replace(x[0], ' '); }
      if ((x = t.match(/^(\d+)\/(\d+)\s/))) { q = +x[1] / +x[2]; t = t.slice(x[0].length); }
      else if ((x = t.match(/^(\d+(?:[.,]\d+)?)\s*/))) { q = +x[1].replace(',', '.'); t = t.slice(x[0].length); }
      else if ((x = t.match(/^(\S+)\s/)) && CANT[x[1]] !== undefined) { q = CANT[x[1]]; t = t.slice(x[0].length); }
      const u = t.match(/^(\S+)\s+(?:de |del )?/), unidad = u && UNID[u[1]];
      if (unidad) t = t.slice(u[0].length);
      const f = COMUN.find(c => c[0].test(t));
      if (!f) { sin.push(seg); continue; }
      const mult = /\b(grande|grandes|doble)\b/.test(t) ? 1.3 : /\b(chico|chica|chicos|pequeno|pequena|mini)\b/.test(t) ? .7 : 1;
      const base = unidad === 'p' ? f[4] : unidad ? unidad : (f[3] || f[4]);
      const gramos = Math.round(gr || q * base * mult);
      partes.push({ txt: seg, gramos, kcal: gramos * f[1] / 100, prot: gramos * f[2] / 100, medido: !!gr });
    }
  }
  const nota = partes.length ? `Estimado con porciones típicas: ${partes.map(p => `${p.txt} ≈ ${p.gramos} g${p.medido ? '' : '*'}`).join(', ')}.${partes.some(p => !p.medido) ? ' (* sin pesar)' : ''}` : '';
  return { kcal: Math.round(partes.reduce((a, p) => a + p.kcal, 0)), prot: Math.round(partes.reduce((a, p) => a + p.prot, 0)),
    txt: partes.map(p => p.txt).join(', '), nota, sinReconocer: sin };
}
