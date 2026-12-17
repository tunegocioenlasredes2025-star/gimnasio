/* ============================================================
   GYM Verano · Capa de datos
   - NUBE: /api/sync guarda un JSON por atleta en Vercel Blob.
     Cada registro lleva _u (cuándo cambió) y los borrados quedan
     en _tomb, así dos celulares nunca se pisan.
   - LOCAL: localStorage como respaldo offline (siempre).

   Modelo de documento (JSONB): cada usuario y cada sesión son
   documentos. El usuario guarda su perfil físico y SUS rutinas
   (personalizadas e independientes). No hace falta migración SQL:
   los campos nuevos viven dentro de `data`.
   ============================================================ */
(function () {
  'use strict';

  const KEY = 'atletas_v1';
  const TABLES = ['usuarios', 'sesiones', 'ejercicios', 'comidas', 'sueno', 'carreras', 'agua', 'fotos']; // ejercicios = legado
  const SYNC_TABLES = ['usuarios', 'sesiones', 'comidas', 'sueno', 'carreras', 'agua', 'fotos'];

  /* ============================================================
     TIPOS DE EJERCICIO
       carga      → peso (kg) · reps · RIR
       corporal   → reps · RIR            (sin kg externo)
       pliometria → reps · altura · dist  (sin kg, sin RIR)
       velocidad  → distancia · tiempo    (sin kg, sin RIR)
     ============================================================ */
  const TIPOS = {
    carga:      { label: 'Fuerza con carga', campos: ['peso', 'reps', 'rir'] },
    corporal:   { label: 'Peso corporal',    campos: ['reps', 'rir'] },
    pliometria: { label: 'Pliometría',       campos: ['reps', 'altura', 'distancia'] },
    velocidad:  { label: 'Velocidad',        campos: ['distancia', 'tiempo'] },
    circuito:   { label: 'Vueltas y minutos', campos: ['vueltas', 'minutos'] },
    minutos:    { label: 'Sólo minutos',      campos: ['minutos'] },
  };

  /* ============================================================
     RANGOS DE REPETICIONES (por objetivo)
     ============================================================ */
  const RANGOS = {
    fuerza:      { min: 1,  max: 6,  label: 'Fuerza máxima' },
    hipertrofia: { min: 6,  max: 10, label: 'Hipertrofia funcional' },
    accesorio:   { min: 10, max: 15, label: 'Accesorio' },
    pliometria:  { min: 12, max: 15, label: 'Pliometría' },
  };

  const GENEROS = ['masculino', 'femenino', 'otro'];
  const NIVELES = ['Principiante', 'Intermedio', 'Avanzado', 'Elite'];

  /* Estándares de fuerza relativa (1RM ÷ peso corporal), valores masculinos.
     Cada lift tiene 3 umbrales → 4 niveles. Para femenino se aplica un factor. */
  const STD_RATIO = {
    'press-banca':   [0.75, 1.25, 1.75],
    'press-inclinado': [0.6, 1.0, 1.45],
    'press-militar': [0.5, 0.8, 1.1],
    'sentadilla':    [1.0, 1.5, 2.25],
    'peso-muerto':   [1.25, 1.75, 2.5],
    'hip-thrust':    [1.5, 2.1, 2.85],
    'remo':          [0.75, 1.1, 1.5],
    'curl-z':        [0.4, 0.6, 0.85],
  };
  /* Estándares por repeticiones (peso corporal), valores masculinos. */
  const STD_REPS = {
    'dominadas':           [1, 8, 15],
    'dominadas-lastradas': [1, 6, 12],
    'fondos':              [1, 12, 25],
    'flexiones':           [10, 25, 45],
  };
  const FACTOR_FEM_RATIO = 0.72;
  const FACTOR_FEM_REPS = 0.6;

  /* ============================================================
     CATÁLOGO DE EJERCICIOS (base — sugerencias para todos)
     tipo  = carga | corporal | pliometria | velocidad
     rango = fuerza | hipertrofia | accesorio | pliometria
     ============================================================ */
  const EJERCICIOS_BASE = [
    // Tirón (Espalda / Bíceps)
    { id: 'dominadas',            nombre: 'Dominadas',              categoria: 'Espalda',   principal: true,  tipo: 'corporal', rango: 'fuerza' },
    { id: 'dominadas-lastradas',  nombre: 'Dominadas lastradas',    categoria: 'Espalda',   principal: true,  tipo: 'corporal', rango: 'fuerza' },
    { id: 'remo',                 nombre: 'Remo',                   categoria: 'Espalda',   principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'remo-t',               nombre: 'Remo T',                 categoria: 'Espalda',   principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'face-pull',            nombre: 'Face Pull',              categoria: 'Espalda',   principal: false, tipo: 'carga',    rango: 'accesorio' },
    { id: 'curl-biceps-sentado',  nombre: 'Curl bíceps sentado',    categoria: 'Bíceps',    principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'curl-z',               nombre: 'Curl barra Z',           categoria: 'Bíceps',    principal: true,  tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'curl-martillo',        nombre: 'Curl martillo',          categoria: 'Bíceps',    principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'antebrazo',            nombre: 'Antebrazo',              categoria: 'Antebrazo', principal: false, tipo: 'carga',    rango: 'accesorio' },
    { id: 'core',                 nombre: 'Core',                   categoria: 'Core',      principal: false, tipo: 'corporal', rango: 'accesorio' },
    // Empuje (Pecho / Hombro / Tríceps)
    { id: 'press-banca',          nombre: 'Press banca',            categoria: 'Pecho',     principal: true,  tipo: 'carga',    rango: 'fuerza' },
    { id: 'press-inclinado',      nombre: 'Press inclinado',        categoria: 'Pecho',     principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'press-militar',        nombre: 'Press militar',          categoria: 'Hombro',    principal: true,  tipo: 'carga',    rango: 'fuerza' },
    { id: 'elevaciones-laterales',nombre: 'Elevaciones laterales',  categoria: 'Hombro',    principal: false, tipo: 'carga',    rango: 'accesorio' },
    { id: 'press-frances',        nombre: 'Press francés',          categoria: 'Tríceps',   principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'polea-triceps',        nombre: 'Polea tríceps',          categoria: 'Tríceps',   principal: false, tipo: 'carga',    rango: 'accesorio' },
    // Pierna
    { id: 'sentadilla',           nombre: 'Sentadilla',             categoria: 'Pierna',    principal: true,  tipo: 'carga',    rango: 'fuerza' },
    { id: 'maquina-isquios',      nombre: 'Máquina isquios',        categoria: 'Pierna',    principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'gemelos',              nombre: 'Gemelos',                categoria: 'Pierna',    principal: false, tipo: 'carga',    rango: 'accesorio' },
    { id: 'step-up',              nombre: 'Step Up',                categoria: 'Pierna',    principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'levantamiento-arrodillado', nombre: 'Levantamiento arrodillado', categoria: 'Pierna', principal: false, tipo: 'carga', rango: 'accesorio' },
    { id: 'estocadas',            nombre: 'Estocadas',              categoria: 'Pierna',    principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'peso-muerto',          nombre: 'Peso muerto',            categoria: 'Pierna',    principal: true,  tipo: 'carga',    rango: 'fuerza' },
    { id: 'extension-cuadriceps', nombre: 'Extensión de cuádriceps',categoria: 'Pierna',    principal: false, tipo: 'carga',    rango: 'accesorio' },
    { id: 'hip-thrust',           nombre: 'Hip Thrust',             categoria: 'Glúteo',    principal: true,  tipo: 'carga',    rango: 'fuerza' },
    // Peso corporal (atletas)
    { id: 'fondos',               nombre: 'Fondos',                 categoria: 'Peso corporal', principal: false, tipo: 'corporal', rango: 'hipertrofia' },
    { id: 'flexiones',            nombre: 'Flexiones',              categoria: 'Peso corporal', principal: false, tipo: 'corporal', rango: 'accesorio' },
    { id: 'plancha',              nombre: 'Plancha',                categoria: 'Core',          principal: false, tipo: 'corporal', rango: 'accesorio' },
    { id: 'abdominales',          nombre: 'Abdominales',            categoria: 'Core',          principal: false, tipo: 'corporal', rango: 'accesorio' },
    // Pliometría
    { id: 'salto-cajon',          nombre: 'Saltos al cajón',        categoria: 'Pliometría', principal: true,  tipo: 'pliometria', rango: 'pliometria' },
    { id: 'saltos-laterales',     nombre: 'Saltos laterales',       categoria: 'Pliometría', principal: false, tipo: 'pliometria', rango: 'pliometria' },
    { id: 'multisaltos',          nombre: 'Multisaltos',            categoria: 'Pliometría', principal: false, tipo: 'pliometria', rango: 'pliometria' },
    { id: 'boundings',            nombre: 'Boundings',              categoria: 'Pliometría', principal: false, tipo: 'pliometria', rango: 'pliometria' },
    { id: 'salto-vertical',       nombre: 'Salto vertical',         categoria: 'Pliometría', principal: true,  tipo: 'pliometria', rango: 'pliometria' },
    // Plan Verano (nuevos)
    { id: 'sentadilla-goblet',    nombre: 'Sentadilla goblet',      categoria: 'Pierna',    principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'prensa',               nombre: 'Prensa',                 categoria: 'Pierna',    principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'curl-femoral',         nombre: 'Curl femoral',           categoria: 'Pierna',    principal: false, tipo: 'carga',    rango: 'accesorio' },
    { id: 'peso-muerto-rumano',   nombre: 'Peso muerto rumano',     categoria: 'Pierna',    principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'sentadilla-bulgara',   nombre: 'Sentadilla búlgara',     categoria: 'Pierna',    principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'gemelos-sentado',      nombre: 'Gemelos sentado',        categoria: 'Pierna',    principal: false, tipo: 'carga',    rango: 'accesorio' },
    { id: 'press-inclinado-manc', nombre: 'Press inclinado mancuernas', categoria: 'Pecho', principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'press-banca-manc',     nombre: 'Press banca mancuernas', categoria: 'Pecho',     principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'press-hombro-manc',    nombre: 'Press militar mancuernas',categoria: 'Hombro',    principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'pajaro',               nombre: 'Pájaro (hombro de atrás)', categoria: 'Hombro',  principal: false, tipo: 'carga',    rango: 'accesorio' },
    { id: 'triceps-soga',         nombre: 'Tríceps polea soga',     categoria: 'Tríceps',   principal: false, tipo: 'carga',    rango: 'accesorio' },
    { id: 'jalon',                nombre: 'Jalón al pecho',         categoria: 'Espalda',   principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'remo-barra',           nombre: 'Remo con barra',         categoria: 'Espalda',   principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'remo-polea',           nombre: 'Remo sentado en polea',  categoria: 'Espalda',   principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'remo-mancuerna',       nombre: 'Remo con mancuerna',     categoria: 'Espalda',   principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'remo-pecho-apoyado',   nombre: 'Remo pecho apoyado',     categoria: 'Espalda',   principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'press-inclinado-maq',  nombre: 'Press inclinado en máquina', categoria: 'Pecho', principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'remo-hammer-uni',      nombre: 'Remo Hammer unilateral', categoria: 'Espalda',   principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'curl-inclinado',       nombre: 'Curl inclinado',         categoria: 'Bíceps',    principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'rueda-abdominal',      nombre: 'Rueda abdominal / crunch polea', categoria: 'Core', principal: false, tipo: 'corporal', rango: 'accesorio' },
    { id: 'estocadas-caminando',  nombre: 'Estocadas caminando',    categoria: 'Pierna',    principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    // Rutina de Mateo y Stalla (13/12)
    { id: 'flexiones-cerradas',   nombre: 'Flexiones cerradas',     categoria: 'Tríceps',   principal: false, tipo: 'corporal', rango: 'accesorio' },
    { id: 'remo-cerrado',         nombre: 'Remo cerrado',           categoria: 'Espalda',   principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'remo-abierto',         nombre: 'Remo abierto',           categoria: 'Espalda',   principal: false, tipo: 'carga',    rango: 'hipertrofia' },
    { id: 'nordic',               nombre: 'Nordic curl',            categoria: 'Pierna',    principal: false, tipo: 'corporal', rango: 'accesorio' },
    { id: 'aductores',            nombre: 'Aductores (máquina)',    categoria: 'Pierna',    principal: false, tipo: 'carga',    rango: 'accesorio' },
    { id: 'abductores',           nombre: 'Abductores (máquina)',   categoria: 'Glúteo',    principal: false, tipo: 'carga',    rango: 'accesorio' },
    { id: 'soga',                 nombre: 'Gemelos · saltar la soga', categoria: 'Pierna',  principal: false, tipo: 'circuito', rango: 'accesorio' },
    { id: 'core-11',              nombre: 'Core 11 minutos',        categoria: 'Core',      principal: false, tipo: 'minutos', rango: 'accesorio' },
    // Velocidad
    { id: 'sprint-10',            nombre: 'Sprint 10 m',            categoria: 'Velocidad', principal: true,  tipo: 'velocidad', rango: null },
    { id: 'sprint-20',            nombre: 'Sprint 20 m',            categoria: 'Velocidad', principal: true,  tipo: 'velocidad', rango: null },
    { id: 'sprint-40',            nombre: 'Sprint 40 m',            categoria: 'Velocidad', principal: false, tipo: 'velocidad', rango: null },
  ];

  /* ============================================================
     PLAN VERANO 2026-27 (de G:\\Mi unidad\\Verano\\Gym\\PLAN ENTRENAMIENTO.md)
     [ejercicioId, series, reps, RIR]
     ============================================================ */
  const PLAN_VERSION = 4; // 2 = rutina de Mateo y Stalla (13/12/2026)
  const PLAN_VERANO = [
    { key: 'legs', nombre: 'Legs', sub: 'Pierna · lunes', dia: 1, ejercicios: [
      ['sentadilla', 3, '6-8', '2'], ['extension-cuadriceps', 3, '10-12', '1-2'], ['curl-femoral', 3, '10-12', '1-2'],
      ['soga', 1, '6 vueltas de 40" saltando + 20" pausa', '', { vueltas: 6, minutos: 6 }], ['aductores', 3, '12-15', '1-2'], ['core-11', 1, '11 minutos', '', { minutos: 11 }]] },
    { key: 'push', nombre: 'Push', sub: 'Pecho / Hombro / Tríceps · martes', dia: 2, ejercicios: [
      ['press-banca', 3, '6-8', '2'], ['press-inclinado-manc', 3, '10-12', '2'], ['press-hombro-manc', 3, '10-12', '2'],
      ['elevaciones-laterales', 3, '12-15', '1-2'], ['press-frances', 3, '10-12', '1-2'], ['flexiones-cerradas', 3, 'máx (dejar 2)', '2']] },
    { key: 'pull', nombre: 'Pull', sub: 'Espalda / Bíceps · miércoles', dia: 3, ejercicios: [
      ['dominadas', 3, '6-8', '2'], ['remo-cerrado', 3, '6-8', '2'], ['remo-abierto', 3, '10-12', '2'],
      ['curl-biceps-sentado', 3, '10-12', '1-2'], ['curl-z', 3, '10-12', '1-2'], ['face-pull', 2, '15', '2']] },
    { key: 'inferior', nombre: 'Inferior', sub: 'Pierna · jueves', dia: 4, ejercicios: [
      ['peso-muerto', 3, '6-8', '2'], ['sentadilla', 3, '8 (más liviana)', '3'], ['nordic', 2, '3-5 (solo bajada)', ''],
      ['gemelos', 3, '12-15', '1-2'], ['abductores', 3, '12-15', '1-2'], ['core-11', 1, '11 minutos', '', { minutos: 11 }]] },
    { key: 'superior', nombre: 'Superior', sub: 'Pecho / Espalda / Brazos · viernes', dia: 5, ejercicios: [
      ['press-banca', 3, '6-8', '2'], ['flexiones-cerradas', 3, 'máx (dejar 2)', '2'], ['remo-cerrado', 3, '6-8', '2'],
      ['press-militar', 3, '6-8', '2'], ['curl-z', 3, '10-12', '1-2']] },
  ];
  const PLAN_V1 = [ // plan viejo (09/12), lo usan chucky y Joaco
    { key: 'fg-a', nombre: 'Físico general A', sub: 'Cuerpo completo · semana de arranque', ejercicios: [
      ['sentadilla-goblet', 3, '10', '3-4'], ['press-banca', 3, '8', '3-4'], ['remo-mancuerna', 3, '10', '3-4'],
      ['press-hombro-manc', 2, '10', '3-4'], ['hip-thrust', 3, '10', '3-4'], ['plancha', 3, '30"', '']] },
    { key: 'fg-b', nombre: 'Físico general B', sub: 'Cuerpo completo · semana de arranque', ejercicios: [
      ['peso-muerto-rumano', 3, '10', '3-4'], ['jalon', 3, '10', '3-4'], ['press-inclinado-manc', 3, '10', '3-4'],
      ['estocadas-caminando', 2, '10 c/pierna', '3-4'], ['face-pull', 3, '15', '3'], ['abdominales', 3, '12', '']] },
    { key: 'pierna-a', nombre: 'Pierna A', sub: 'Cuádriceps · lunes', dia: 1, ejercicios: [
      ['sentadilla', 3, '5-8', '2'], ['prensa', 3, '8-12', '2'], ['curl-femoral', 3, '10-12', '1-2'],
      ['extension-cuadriceps', 2, '12-15', '1-2'], ['gemelos', 3, '10-15', '1-2'], ['plancha', 3, '40"', '']] },
    { key: 'push', nombre: 'Push', sub: 'Pecho / Hombro / Tríceps · martes', dia: 2, ejercicios: [
      ['press-banca', 3, '5-8', '2'], ['press-inclinado-manc', 3, '8-12', '2'], ['press-hombro-manc', 3, '8-10', '2'],
      ['elevaciones-laterales', 3, '12-15', '1-2'], ['triceps-soga', 3, '10-15', '1-2'], ['face-pull', 2, '15', '2']] },
    { key: 'pull', nombre: 'Pull', sub: 'Espalda / Bíceps · miércoles', dia: 3, ejercicios: [
      ['dominadas', 3, '5-10', '2'], ['remo-barra', 3, '6-10', '2'], ['remo-polea', 3, '8-12', '2'],
      ['pajaro', 2, '12-15', '1-2'], ['curl-z', 3, '8-12', '1-2'], ['curl-martillo', 2, '10-12', '1-2']] },
    { key: 'pierna-b', nombre: 'Pierna B', sub: 'Glúteo / Isquios · jueves', dia: 4, ejercicios: [
      ['peso-muerto', 3, '5', '2-3'], ['hip-thrust', 3, '8-12', '2'], ['sentadilla-bulgara', 2, '8-10 c/pierna', '2'],
      ['curl-femoral', 2, '10-12', '1-2'], ['gemelos-sentado', 3, '12-15', '1-2'], ['rueda-abdominal', 3, '10-12', '']] },
    { key: 'torso', nombre: 'Torso', sub: 'Pecho / Espalda / Brazos · viernes', dia: 5, ejercicios: [
      ['press-banca-manc', 3, '6-10', '2'], ['jalon', 3, '8-12', '2'], ['remo-pecho-apoyado', 3, '8-12', '2'],
      ['elevaciones-laterales', 3, '12-15', '1-2'], ['fondos', 2, '8-12', '2'], ['curl-inclinado', 2, '10-12', '1-2']] },
  ];
  // Arrancan el lun 14 dic 2026 con la rutina completa (3 series): ya venían entrenando.
  const INICIO_RUTINA = '2026-12-14';
  const DESCARGA = { desde: '2027-02-01', hasta: '2027-02-05' };
  // Pruebas dentro de la sesión del día (al principio, después de entrar en calor)
  const PRUEBAS = {
    '2026-12-17': 'PRUEBA HOY, antes de la rutina y después de entrar en calor: SENTADILLA CON 60 KG, máximo de repes con buena técnica (cadera a la altura de la rodilla o más abajo). Anotá las repes.',
    '2026-12-18': 'PRUEBA HOY, antes de la rutina y después de entrar en calor: 1) BANCA CON 50 KG, máximo de repes (parar cuando se rompe la técnica). 2) DOMINADAS, máximo de repes (si no sale ninguna, segundos colgado). Y pesate en ayunas al levantarte.',
    '2027-02-25': 'PRUEBA FINAL: SENTADILLA CON 60 KG, máximo de repes con buena técnica. Compará con la del 17/12.',
    '2027-02-26': 'PRUEBA FINAL: BANCA CON 50 KG y DOMINADAS, máximo de repes. Peso en ayunas. Compará con las del 18/12.',
  };
  // Desde enero: HIIT en bici opcional los miércoles a la tarde
  const HIIT_DESDE = '2027-01-06';
  const HIIT_TXT = 'A la tarde (opcional): HIIT en bici · 5\' suave + 8 × (30" a fondo + 90" suave)';

  // Plan de correr: un sábado por semana (12 semanas)
  const PLAN_CORRER = [
    { fecha: '2026-12-12', txt: '8 × (2\' trote + 1\' caminar)', min: 16 },
    { fecha: '2026-12-19', txt: '8 × (2\' trote + 1\'30 caminar) · repetir semana 1', min: 16 },
    { fecha: '2026-12-26', txt: '6 × (3\' trote + 1\' caminar)', min: 18 },
    { fecha: '2027-01-02', txt: '5 × (4\' trote + 1\' caminar)', min: 20 },
    { fecha: '2027-01-09', txt: '3 × (7\' trote + 1\' caminar)', min: 21 },
    { fecha: '2027-01-16', txt: '2 × (12\' trote + 2\' caminar)', min: 24 },
    { fecha: '2027-01-23', txt: '26\' seguidos', min: 26 },
    { fecha: '2027-01-30', txt: '29\' seguidos · prueba de 5 km', min: 29 },
    { fecha: '2027-02-06', txt: '25\' suaves (descarga)', min: 25 },
    { fecha: '2027-02-13', txt: '32\' seguidos', min: 32 },
    { fecha: '2027-02-20', txt: '36\' seguidos', min: 36 },
    { fecha: '2027-02-27', txt: '40\' seguidos · prueba final', min: 40 },
  ];


  // Plantillas viejas (se mantienen por compatibilidad)
  const SESIONES = {
    1: { nombre: 'Sesión 1 · Tirón',  sub: 'Espalda / Bíceps',          ejercicios: ['dominadas', 'remo', 'curl-biceps-sentado', 'curl-z', 'antebrazo', 'core'] },
    2: { nombre: 'Sesión 2 · Empuje', sub: 'Pecho / Hombro / Tríceps',  ejercicios: ['press-banca', 'press-inclinado', 'press-militar', 'elevaciones-laterales', 'press-frances', 'polea-triceps'] },
    3: { nombre: 'Sesión 3 · Pierna A', sub: 'Cuádriceps',              ejercicios: ['sentadilla', 'maquina-isquios', 'gemelos', 'step-up', 'levantamiento-arrodillado', 'estocadas'] },
    4: { nombre: 'Sesión 4 · Pierna B', sub: 'Posterior',               ejercicios: ['peso-muerto', 'extension-cuadriceps', 'gemelos', 'hip-thrust'] },
    5: { nombre: 'Sesión 5 · Atlético', sub: 'Pliometría / Velocidad',  ejercicios: ['salto-cajon', 'salto-vertical', 'multisaltos', 'sprint-20', 'sprint-40', 'core'] },
  };

  // Ejercicios destacados en analítica
  const DESTACADOS = ['press-banca', 'sentadilla', 'peso-muerto', 'dominadas', 'hip-thrust', 'press-militar', 'curl-z', 'salto-vertical', 'sprint-20'];

  /* ============================================================
     FRASES DEL DÍA (estilo atleta — una distinta cada día)
     ============================================================ */
  const FRASES = [
    'Los días que no tenés ganas son los que más te hacen crecer.',
    'Tu competencia también está entrenando hoy.',
    'El progreso no se siente día a día. Se ve meses después.',
    'No entrenes para cansarte. Entrená para mejorar.',
    'Ser consistente gana más partidos que estar motivado.',
    'La disciplina sigue trabajando cuando la motivación desaparece.',
    'Lo que hoy parece poco, en un año cambia todo.',
    'Tu mejor versión no aparece sola. Se construye.',
    'Nadie llega lejos saltándose los días difíciles.',
    'El físico se gana en silencio y se muestra en la cancha.',
    'Una serie más hoy es una ventaja más mañana.',
    'No compitas con el de al lado. Competí con el que fuiste ayer.',
    'La técnica no descansa cuando el rival aprieta.',
    'Los detalles que nadie ve son los que deciden el partido.',
    'Entrenar cansado también suma. Sobre todo cansado.',
  ];
  function fraseDelDia() {
    const d = new Date();
    const inicio = new Date(d.getFullYear(), 0, 0);
    const dia = Math.floor((d - inicio) / 86400000);
    return FRASES[dia % FRASES.length];
  }

  /* ---------- Estado local ---------- */
  function defaultData() { return { usuarios: [], sesiones: [], ejercicios: [], comidas: [], sueno: [], carreras: [], agua: [], fotos: [], _tomb: {}, _seeded: false, _counter: 0 }; }
  let cache = null;

  function load() {
    if (cache) return cache;
    try {
      const raw = localStorage.getItem(KEY);
      cache = raw ? JSON.parse(raw) : defaultData();
    } catch (e) { console.error('No se pudo leer el almacenamiento', e); cache = defaultData(); }
    TABLES.forEach(t => { if (!cache[t]) cache[t] = []; });
    return cache;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(cache)); }
    catch (e) { console.error('No se pudo guardar local', e); }
  }
  function uid(prefix) {
    const r = Math.random().toString(36).slice(2, 8);
    const t = (load()._counter = (load()._counter || 0) + 1);
    return `${prefix}-${t}-${r}`;
  }
  function nowISO() { return new Date().toISOString(); }
  function isoLocal(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function todayISO() { return isoLocal(new Date()); }
  const num = (v) => { const n = parseFloat(v); return isNaN(n) ? 0 : n; };

  /* ============================================================
     NUBE (/api/sync → Vercel Blob)
     - push(tabla, obj) marca al atleta como "pendiente" y sube a los 1,2 s.
     - Cada registro tiene _u; los borrados van a cache._tomb.
     ============================================================ */
  function ownerDe(table, obj) { return table === 'usuarios' ? obj.id : obj.usuarioId; }
  const Cloud = {
    enabled: false, online: false, pendientes: new Set(), timer: null, onChange: null, ultimoPull: 0,
    init() { this.enabled = typeof fetch === 'function' && location.protocol !== 'file:'; return this.enabled; },
    estado() { if (!this.enabled) return 'local'; if (this.pendientes.size) return 'guardando'; return this.online ? 'nube' : 'offline'; },
    avisar() { if (window.DB && typeof DB.onSyncState === 'function') DB.onSyncState(this.estado()); },
    async pullAll() {
      const r = await fetch('/api/sync', { cache: 'no-store' });
      if (!r.ok) throw new Error('sync ' + r.status);
      const remoto = await r.json();
      this.online = true; this.ultimoPull = Date.now();
      return mergeRemoto(remoto);
    },
    push(table, obj) {
      if (!this.enabled || !obj) return;
      const owner = ownerDe(table, obj); if (!owner) return;
      this.pendientes.add(owner);
      persistPendientes();
      this.avisar();
      clearTimeout(this.timer);
      this.timer = setTimeout(() => { this.timer = null; this.flush(); }, 3000);
    },
    remove(table, id, owner) {
      const c = load();
      c._tomb = c._tomb || {}; c._tomb[table] = c._tomb[table] || {};
      c._tomb[table][id] = Date.now();
      if (owner) { c._tombOwner = c._tombOwner || {}; c._tombOwner[id] = owner; }
      save();
      if (owner) this.push(table, { id, usuarioId: owner });
    },
    async flush() {
      if (!this.enabled || !this.pendientes.size || this.subiendo) return;
      this.subiendo = true;
      const owners = Array.from(this.pendientes);
      try {
        const body = paqueteDe(owners);
        const r = await fetch('/api/sync', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        if (!r.ok) throw new Error('sync ' + r.status);
        const merged = await r.json();
        owners.forEach(o => this.pendientes.delete(o)); persistPendientes();
        this.online = true; this.ultimoPull = Date.now();
        if (mergeRemoto(merged) && typeof this.onChange === 'function') this.onChange();
      } catch (e) {
        console.error('No se pudo subir', e); this.online = false;
        clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), 20000);
      } finally { this.subiendo = false; }
      if (this.pendientes.size && !this.timer) this.timer = setTimeout(() => this.flush(), 3000);
      this.avisar();
    },
    subscribe(onChange) {
      this.onChange = onChange;
      const tick = async () => {
        if (document.hidden) return;
        try { await this.flush(); if (await this.pullAll() && typeof onChange === 'function') onChange(); } catch (e) { this.online = false; }
        this.avisar();
      };
      setInterval(() => { if (Date.now() - this.ultimoPull > 110000) tick(); }, 30000);
      document.addEventListener('visibilitychange', () => { if (document.hidden) this.flush(); else if (Date.now() - this.ultimoPull > 20000) tick(); });
      window.addEventListener('online', tick);
      window.addEventListener('pagehide', () => this.flushBeacon());
    },
    flushBeacon() {
      if (!this.pendientes.size || !navigator.sendBeacon) return;
      try { navigator.sendBeacon('/api/sync', new Blob([JSON.stringify(paqueteDe(Array.from(this.pendientes)))], { type: 'application/json' })); } catch (e) {}
    },
  };
  function persistPendientes() { try { localStorage.setItem(KEY + '_pend', JSON.stringify(Array.from(Cloud.pendientes))); } catch (e) {} }
  function restaurarPendientes() { try { JSON.parse(localStorage.getItem(KEY + '_pend') || '[]').forEach(o => Cloud.pendientes.add(o)); } catch (e) {} }

  // Todo lo de un atleta (registros + borrados) para subir
  function paqueteDe(owners) {
    const set = new Set(owners);
    const c = load(); const docs = {}, tomb = {};
    SYNC_TABLES.forEach(t => {
      docs[t] = (c[t] || []).filter(o => set.has(ownerDe(t, o)));
      tomb[t] = Object.assign({}, (c._tomb && c._tomb[t]) || {});
    });
    return { docs, tomb };
  }

  // Mezcla lo que vino de la nube con lo local (gana el _u más nuevo). Devuelve true si cambió algo.
  function mergeRemoto(remoto) {
    if (!remoto || !remoto.docs) return false;
    const c = load(); let cambio = false;
    c._tomb = c._tomb || {};
    SYNC_TABLES.forEach(t => {
      const tl = c._tomb[t] = c._tomb[t] || {};
      Object.entries((remoto.tomb && remoto.tomb[t]) || {}).forEach(([id, ts]) => { if (!tl[id] || ts > tl[id]) tl[id] = ts; });
      const map = {}; (c[t] || []).forEach(o => { map[o.id] = o; });
      (remoto.docs[t] || []).forEach(o => {
        const loc = map[o.id];
        if (!loc || (o._u || 0) > (loc._u || 0)) { map[o.id] = o; cambio = true; }
      });
      const vivos = Object.values(map).filter(o => !(tl[o.id] && tl[o.id] >= (o._u || 0)));
      if (vivos.length !== (c[t] || []).length) cambio = true;
      c[t] = vivos;
    });
    if (cambio) save();
    return cambio;
  }

  /* ---------- Inicialización ---------- */
  async function init() {
    load();
    restaurarPendientes();
    // Datos viejos de este celular que nunca subieron: marcarlos para subir
    SYNC_TABLES.forEach(t => (cache[t] || []).forEach(o => { if (!o._u) { o._u = 1; const ow = ownerDe(t, o); if (ow) Cloud.pendientes.add(ow); } }));
    save();
    if (Cloud.init()) {
      const avisarCambio = () => { if (window.DB && typeof DB.onRemoteChange === 'function') DB.onRemoteChange(); };
      const pull = Cloud.pullAll().catch(e => { console.error('No se pudo sincronizar con la nube, uso datos locales', e); Cloud.online = false; return false; });
      if (cache.usuarios.length) {
        // Ya hay datos en el celular: mostrar al toque y actualizar cuando llegue la nube
        // OJO: las migraciones (seedIfEmpty) corren DESPUÉS de traer la nube. Si corren sobre una
        // copia vieja del celular, le ponen un _u nuevo y pisan lo que está en la nube (pasó el 13/12).
        pull.then(ok => { if (ok !== false && Cloud.online) seedIfEmpty(); avisarCambio(); Cloud.flush(); Cloud.avisar(); });
        Cloud.subscribe(avisarCambio);
        Cloud.avisar();
        return Cloud.enabled;
      }
      await Promise.race([pull, new Promise(r => setTimeout(r, 8000))]);
      Cloud.subscribe(avisarCambio);
    }
    seedIfEmpty();
    Cloud.flush();
    Cloud.avisar();
    return Cloud.enabled;
  }

  /* ============================================================
     EJERCICIOS (catálogo base + personalizados por usuario)
     ============================================================ */
  function getEjerciciosBase() { return EJERCICIOS_BASE.slice(); }
  function getEjerciciosDisponibles(usuarioId) {
    const u = getUsuario(usuarioId);
    const custom = (u && u.ejerciciosCustom) || [];
    const legado = (load().ejercicios || []).filter(e => e.activo !== false); // sugerencias viejas globales
    // base + custom del usuario + legado, sin duplicar ids
    const map = {};
    EJERCICIOS_BASE.concat(legado, custom).forEach(e => { map[e.id] = Object.assign({}, map[e.id], e); });
    return Object.values(map);
  }
  function getEjercicio(id, usuarioId) {
    return getEjerciciosDisponibles(usuarioId).find(e => e.id === id) || EJERCICIOS_BASE.find(e => e.id === id) || null;
  }
  function tipoDe(idOrEj, usuarioId) {
    const e = typeof idOrEj === 'string' ? getEjercicio(idOrEj, usuarioId) : idOrEj;
    const t = (e && e.tipo) || 'carga';
    return TIPOS[t] ? t : 'carga';
  }
  // Ejercicios donde el peso se anota por mano / por lado (mancuernas, unilaterales)
  const POR_MANO = new Set(['press-hombro-manc', 'elevaciones-laterales', 'press-inclinado-manc', 'press-banca-manc', 'remo-mancuerna',
    'curl-inclinado', 'curl-martillo', 'curl-biceps-sentado', 'pajaro', 'remo-hammer-uni', 'sentadilla-bulgara', 'estocadas-caminando']);
  function porMano(id, usuarioId) { const e = getEjercicio(id, usuarioId); return POR_MANO.has(id) || !!(e && e.porMano); }
  function camposTipo(idOrEj, usuarioId) { return TIPOS[tipoDe(idOrEj, usuarioId)].campos; }
  function rangoDe(idOrEj, usuarioId) {
    const e = typeof idOrEj === 'string' ? getEjercicio(idOrEj, usuarioId) : idOrEj;
    if (!e) return RANGOS.hipertrofia;
    if (e.rango && RANGOS[e.rango]) return RANGOS[e.rango];
    return e.principal ? RANGOS.fuerza : RANGOS.hipertrofia;
  }
  function esCorporal(tipo) { return tipo === 'corporal' || tipo === 'pliometria'; }

  // Crea un ejercicio personalizado que pertenece SÓLO a ese usuario
  function crearEjercicioCustom(usuarioId, d) {
    const u = getUsuario(usuarioId);
    if (!u) return null;
    const e = Object.assign({
      id: uid('EJ'), nombre: '', categoria: 'Otros', principal: false, custom: true,
      tipo: 'carga', rango: 'hipertrofia',
    }, d);
    if (!e.nombre.trim()) return null;
    u.ejerciciosCustom = u.ejerciciosCustom || [];
    u.ejerciciosCustom.unshift(e);
    persistUsuario(u);
    return e;
  }

  /* ============================================================
     USUARIOS (con perfil físico + rutinas)
     ============================================================ */
  function ensureUsuarioShape(u) {
    if (!u) return u;
    if (u.pesoCorporal === undefined) u.pesoCorporal = null;
    if (u.alturaCm === undefined) u.alturaCm = null;
    if (u.edad === undefined) u.edad = null;
    if (u.genero === undefined) u.genero = null;
    if (u.pin === undefined) u.pin = null;            // hash del PIN (null = cuenta abierta)
    if (u.avatar === undefined) u.avatar = null;      // foto de perfil (dataURL chica)
    if (!Array.isArray(u.pesoHistorial)) u.pesoHistorial = [];
    if (!Array.isArray(u.ejerciciosCustom)) u.ejerciciosCustom = [];
    if (!Array.isArray(u.objetivos)) u.objetivos = [];
    if (!Array.isArray(u.rutinas) || !u.rutinas.length) u.rutinas = rutinasPorDefecto();
    // normalizar orden
    u.rutinas.forEach((r, i) => { if (r.orden == null) r.orden = i; });
    return u;
  }
  // Si quedó el mismo nombre dos veces (dos celulares lo crearon a la vez), se esconde el que no tiene nada cargado
  function tieneDatos(id) { const c = load(); return ['sesiones', 'comidas', 'sueno', 'carreras'].some(t => (c[t] || []).some(x => x.usuarioId === id)); }
  function getUsuarios() {
    const us = load().usuarios.map(ensureUsuarioShape);
    return us.filter(u => {
      const gemelos = us.filter(x => x.nombre.trim().toLowerCase() === u.nombre.trim().toLowerCase());
      if (gemelos.length < 2) return true;
      const conDatos = gemelos.filter(x => tieneDatos(x.id));
      const elegido = (conDatos[0] || gemelos.slice().sort((a, b) => (a.fechaCreacion || '').localeCompare(b.fechaCreacion || ''))[0]);
      return elegido.id === u.id;
    });
  }
  function getUsuario(id) { return ensureUsuarioShape(load().usuarios.find(u => u.id === id) || null); }
  function persistUsuario(u) {
    if (!u) return;
    u._u = Date.now();
    const i = load().usuarios.findIndex(x => x.id === u.id);
    if (i >= 0) cache.usuarios[i] = u;
    save(); Cloud.push('usuarios', u);
  }

  function crearUsuario(datos) {
    if (typeof datos === 'string') datos = { nombre: datos };
    datos = datos || {};
    const nombre = (datos.nombre || '').trim();
    if (!nombre) return null;
    const u = {
      id: datos.id || uid('US'), nombre, fechaCreacion: nowISO(),
      pesoCorporal: datos.pesoCorporal != null && datos.pesoCorporal !== '' ? num(datos.pesoCorporal) : null,
      alturaCm: datos.alturaCm != null && datos.alturaCm !== '' ? num(datos.alturaCm) : null,
      edad: datos.edad != null && datos.edad !== '' ? num(datos.edad) : null,
      genero: datos.genero || null,
      pesoHistorial: [],
      ejerciciosCustom: [],
      rutinas: rutinasPorDefecto(),
    };
    if (u.pesoCorporal) u.pesoHistorial.push({ fecha: todayISO(), peso: u.pesoCorporal, altura: u.alturaCm, edad: u.edad });
    load().usuarios.push(u);
    persistUsuario(u);
    return u;
  }

  function actualizarUsuario(id, cambios) {
    const u = getUsuario(id);
    if (!u) return null;
    Object.assign(u, cambios);
    persistUsuario(u);
    return u;
  }

  // Perfil físico: actualiza valores actuales y guarda un punto en el historial (uno por día)
  function actualizarPerfilFisico(id, datos) {
    const u = getUsuario(id);
    if (!u) return null;
    if (datos.pesoCorporal !== undefined && datos.pesoCorporal !== '') u.pesoCorporal = num(datos.pesoCorporal);
    if (datos.alturaCm !== undefined && datos.alturaCm !== '') u.alturaCm = num(datos.alturaCm);
    if (datos.edad !== undefined && datos.edad !== '') u.edad = num(datos.edad);
    if (datos.genero !== undefined && datos.genero) u.genero = datos.genero;
    if (u.pesoCorporal) {
      const hoy = todayISO();
      u.pesoHistorial = (u.pesoHistorial || []).filter(p => p.fecha !== hoy);
      u.pesoHistorial.push({ fecha: hoy, peso: u.pesoCorporal, altura: u.alturaCm, edad: u.edad });
      u.pesoHistorial.sort((a, b) => a.fecha.localeCompare(b.fecha));
    }
    persistUsuario(u);
    return u;
  }

  // Peso corporal vigente en una fecha (último registro <= fecha; si no, el actual)
  function pesoCorporalEn(usuario, fechaISO) {
    if (!usuario) return 0;
    const h = (usuario.pesoHistorial || []).filter(p => (p.fecha || '') <= fechaISO);
    if (h.length) return num(h[h.length - 1].peso);
    return num(usuario.pesoCorporal);
  }

  /* ============================================================
     RUTINAS (sesiones plantilla, personalizadas por usuario)
     ============================================================ */
  function ejercicioRutinaDesde(ejBase) {
    return {
      ejercicioId: ejBase.id, nombre: ejBase.nombre, categoria: ejBase.categoria || 'Otros',
      tipo: ejBase.tipo || 'carga', rango: ejBase.rango || null, principal: !!ejBase.principal,
      seriesObjetivo: ejBase.seriesObjetivo || 3,
    };
  }
  function rutinasPorDefecto() { return rutinasPlanVerano(); }
  function rutinasPlanVerano(plan) {
    return (plan || PLAN_VERANO).map((s, i) => ({
      id: uid('RT'), nombre: s.nombre, sub: s.sub, orden: i, planKey: s.key,
      ejercicios: s.ejercicios.map(([id, series, reps, rir, obj]) => Object.assign(
        ejercicioRutinaDesde(EJERCICIOS_BASE.find(e => e.id === id) || { id, nombre: id }),
        { seriesObjetivo: series, repsObjetivo: reps, rirObjetivo: rir },
        obj ? { vueltasObj: obj.vueltas || null, minObj: obj.minutos || null } : {})),
    }));
  }
  // Reemplaza (o agrega) las rutinas del plan de verano en un usuario
  function cargarPlanVerano(usuarioId, reemplazar) {
    const u = getUsuario(usuarioId); if (!u) return;
    const nuevas = rutinasPlanVerano();
    if (reemplazar === 'plan') {
      const propias = (u.rutinas || []).filter(r => !r.planKey);
      u.rutinas = nuevas.concat(propias.map((r, i) => Object.assign(r, { orden: nuevas.length + i })));
    } else if (reemplazar) u.rutinas = nuevas;
    else {
      const ya = new Set((u.rutinas || []).map(r => r.planKey).filter(Boolean));
      nuevas.filter(r => !ya.has(r.planKey)).forEach(r => { r.orden = u.rutinas.length; u.rutinas.push(r); });
    }
    u.planVerano = true;
    u.planVersion = PLAN_VERSION;
    persistUsuario(u);
  }
  function rutinaPlan(usuarioId, key) { return getRutinas(usuarioId).find(r => r.planKey === key) || null; }

  // ¿Qué toca hoy? → { tipo: 'gym'|'correr'|'pruebas'|'descanso', rutina, texto }
  function hoyToca(usuarioId, fechaISO) {
    const f = fechaISO || todayISO();
    const d = new Date(f + 'T00:00:00');
    const dow = d.getDay();
    const carrera = PLAN_CORRER.find(p => p.fecha === f);
    if (carrera) return { tipo: 'correr', plan: carrera, texto: carrera.txt };
    if (f >= INICIO_RUTINA && dow >= 1 && dow <= 5) {
      const p = PLAN_VERANO.find(x => x.dia === dow);
      const v1 = PLAN_V1.find(x => x.dia === dow);
      // Cambio puntual de rutina para una fecha (usuario.rutinaPorFecha = { 'YYYY-MM-DD': rutinaId })
      const uu = getUsuario(usuarioId);
      const idFecha = uu && uu.rutinaPorFecha && uu.rutinaPorFecha[f];
      const r = (idFecha ? getRutina(usuarioId, idFecha) : null) || (p ? rutinaPlan(usuarioId, p.key) : null) || (v1 ? rutinaPlan(usuarioId, v1.key) : null);
      const descarga = f >= DESCARGA.desde && f <= DESCARGA.hasta;
      const extra = dow === 3 && f >= HIIT_DESDE ? HIIT_TXT : '';
      return { tipo: 'gym', rutina: r, descarga, prueba: PRUEBAS[f] || '', extra,
        texto: (r ? r.nombre : '') + (descarga ? ' · semana de descarga (mitad de series)' : '') };
    }
    if (dow === 6) return { tipo: 'correr', plan: null, texto: 'Trote suave libre' };
    return { tipo: 'descanso', texto: 'Descanso. Si salen en bici, que sea tranqui.' };
  }
  function getRutinas(usuarioId) {
    const u = getUsuario(usuarioId);
    return u ? (u.rutinas || []).slice().sort((a, b) => (a.orden || 0) - (b.orden || 0)) : [];
  }
  function getRutina(usuarioId, rutinaId) {
    return getRutinas(usuarioId).find(r => r.id === rutinaId) || null;
  }
  function crearRutina(usuarioId, datos) {
    const u = getUsuario(usuarioId);
    if (!u) return null;
    const r = { id: uid('RT'), nombre: (datos && datos.nombre) || 'Nueva sesión', sub: (datos && datos.sub) || '', orden: (u.rutinas || []).length, ejercicios: [] };
    u.rutinas.push(r); persistUsuario(u);
    return r;
  }
  function actualizarRutina(usuarioId, rutinaId, cambios) {
    const u = getUsuario(usuarioId);
    if (!u) return null;
    const r = (u.rutinas || []).find(x => x.id === rutinaId);
    if (!r) return null;
    Object.assign(r, cambios);
    persistUsuario(u);
    return r;
  }
  function eliminarRutina(usuarioId, rutinaId) {
    const u = getUsuario(usuarioId);
    if (!u) return;
    u.rutinas = (u.rutinas || []).filter(r => r.id !== rutinaId);
    u.rutinas.forEach((r, i) => r.orden = i);
    persistUsuario(u);
  }
  function duplicarRutina(usuarioId, rutinaId) {
    const u = getUsuario(usuarioId);
    if (!u) return null;
    const r = (u.rutinas || []).find(x => x.id === rutinaId);
    if (!r) return null;
    const copia = JSON.parse(JSON.stringify(r));
    copia.id = uid('RT'); copia.nombre = r.nombre + ' (copia)'; copia.orden = u.rutinas.length;
    u.rutinas.push(copia); persistUsuario(u);
    return copia;
  }
  function reordenarRutinas(usuarioId, idsEnOrden) {
    const u = getUsuario(usuarioId);
    if (!u) return;
    idsEnOrden.forEach((id, i) => { const r = u.rutinas.find(x => x.id === id); if (r) r.orden = i; });
    persistUsuario(u);
  }

  // Ejercicios dentro de una rutina (permanentes)
  function agregarEjercicioARutina(usuarioId, rutinaId, ejDef) {
    const u = getUsuario(usuarioId);
    if (!u) return null;
    const r = (u.rutinas || []).find(x => x.id === rutinaId);
    if (!r) return null;
    r.ejercicios = r.ejercicios || [];
    r.ejercicios.push(ejercicioRutinaDesde(ejDef));
    persistUsuario(u);
    return r;
  }
  function quitarEjercicioDeRutina(usuarioId, rutinaId, index) {
    const u = getUsuario(usuarioId);
    if (!u) return;
    const r = (u.rutinas || []).find(x => x.id === rutinaId);
    if (!r) return;
    r.ejercicios.splice(index, 1);
    persistUsuario(u);
  }
  function editarEjercicioRutina(usuarioId, rutinaId, index, cambios) {
    const u = getUsuario(usuarioId);
    if (!u) return;
    const r = (u.rutinas || []).find(x => x.id === rutinaId);
    if (!r || !r.ejercicios[index]) return;
    Object.assign(r.ejercicios[index], cambios);
    persistUsuario(u);
  }
  function moverEjercicioRutina(usuarioId, rutinaId, index, dir) {
    const u = getUsuario(usuarioId);
    if (!u) return;
    const r = (u.rutinas || []).find(x => x.id === rutinaId);
    if (!r) return;
    const j = index + dir;
    if (j < 0 || j >= r.ejercicios.length) return;
    const tmp = r.ejercicios[index]; r.ejercicios[index] = r.ejercicios[j]; r.ejercicios[j] = tmp;
    persistUsuario(u);
  }

  /* ============================================================
     SESIONES (registro de entrenamiento)
     ============================================================ */
  function getSesiones(usuarioId) {
    let s = load().sesiones.slice();
    if (usuarioId) s = s.filter(x => x.usuarioId === usuarioId);
    return s.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || (b.id).localeCompare(a.id));
  }
  function getSesion(id) { return load().sesiones.find(s => s.id === id) || null; }

  function nuevaSerie() { return { peso: '', reps: '', rir: '', altura: '', distancia: '', tiempo: '', vueltas: '', minutos: '', notas: '' }; }

  // Construye un ejercicio de sesión a partir de un ejercicio de rutina (con sus series objetivo)
  function ejercicioSesionDesdeRutina(er) {
    const n = Math.max(1, num(er.seriesObjetivo) || 3);
    const series = []; for (let i = 0; i < n; i++) series.push(nuevaSerie());
    return {
      ejercicioId: er.ejercicioId, nombre: er.nombre, categoria: er.categoria,
      tipo: er.tipo || 'carga', rango: er.rango || null, principal: !!er.principal,
      repsObjetivo: er.repsObjetivo || '', rirObjetivo: er.rirObjetivo || '',
      vueltasObj: er.vueltasObj || null, minObj: er.minObj || null,
      series, notas: '',
    };
  }
  function nuevoEjercicioSesion(ejId, usuarioId) {
    const e = getEjercicio(ejId, usuarioId) || { id: ejId, nombre: ejId, categoria: 'Otros', principal: false, tipo: 'carga', rango: 'hipertrofia' };
    return {
      ejercicioId: e.id, nombre: e.nombre, categoria: e.categoria, principal: !!e.principal,
      tipo: tipoDe(e), rango: e.rango || null,
      series: [nuevaSerie(), nuevaSerie(), nuevaSerie()], notas: '',
    };
  }

  // Borrador de sesión a partir de una rutina del usuario
  function sesionDesdeRutina(usuarioId, rutinaId) {
    const u = getUsuario(usuarioId);
    const r = getRutina(usuarioId, rutinaId);
    if (!r) return null;
    return {
      usuarioId, rutinaId: r.id, fecha: todayISO(),
      tipoSesion: r.nombre, tipoId: r.id, duracion: '', observaciones: '',
      pesoCorporal: u ? num(u.pesoCorporal) : 0,
      ejercicios: (r.ejercicios || []).map(ejercicioSesionDesdeRutina),
    };
  }

  function crearSesion(d) {
    const u = getUsuario(d && d.usuarioId);
    const s = Object.assign({
      id: uid('SE'), fechaCreacion: nowISO(),
      usuarioId: null, fecha: todayISO(), tipoSesion: 'Entrenamiento', tipoId: 'libre', rutinaId: null,
      duracion: '', observaciones: '', pesoCorporal: u ? num(u.pesoCorporal) : 0, ejercicios: [],
    }, d);
    if (!s.pesoCorporal && u) s.pesoCorporal = pesoCorporalEn(u, s.fecha);
    s._u = Date.now();
    load().sesiones.unshift(s);
    save(); Cloud.push('sesiones', s);
    return s;
  }
  function actualizarSesion(id, cambios) {
    const s = getSesion(id);
    if (!s) return null;
    Object.assign(s, cambios);
    s._u = Date.now();
    save(); Cloud.push('sesiones', s);
    return s;
  }
  function eliminarSesion(id) {
    const s = getSesion(id);
    cache.sesiones = cache.sesiones.filter(x => x.id !== id);
    save(); Cloud.remove('sesiones', id, s && s.usuarioId);
  }

  /* ============================================================
     CÁLCULOS: volumen (con peso corporal), records, métricas
     ============================================================ */
  function serieValida(se) { return num(se.reps) > 0 || num(se.distancia) > 0 || String(se.tiempo || '').trim() !== '' || num(se.vueltas) > 0 || num(se.minutos) > 0; }
  function e1rm(peso, reps) { peso = num(peso); reps = num(reps); if (!reps) return 0; return peso * (1 + reps / 30); }

  // Carga efectiva de una serie según el tipo (peso corporal para ejercicios corporales)
  function cargaEfectiva(se, tipo, pesoCorporal) {
    if (tipo === 'carga') return num(se.peso);
    if (tipo === 'corporal' || tipo === 'pliometria') return num(pesoCorporal) + num(se.peso); // peso = lastre opcional
    return 0; // velocidad no mueve carga
  }
  function volumenSerie(se, tipo, pesoCorporal) { return cargaEfectiva(se, tipo, pesoCorporal) * num(se.reps); }

  function pesoCorporalSesion(s) {
    if (s.pesoCorporal) return num(s.pesoCorporal);
    const u = getUsuario(s.usuarioId);
    return u ? pesoCorporalEn(u, s.fecha) : 0;
  }
  function volumenSesion(s) {
    const bw = pesoCorporalSesion(s);
    let total = 0;
    (s.ejercicios || []).forEach(ej => {
      const tipo = ej.tipo || tipoDe(ej.ejercicioId, s.usuarioId);
      (ej.series || []).forEach(se => { if (serieValida(se)) total += volumenSerie(se, tipo, bw); });
    });
    return Math.round(total);
  }
  function seriesSesion(s) {
    let n = 0;
    (s.ejercicios || []).forEach(ej => (ej.series || []).forEach(se => { if (serieValida(se)) n++; }));
    return n;
  }
  function ejerciciosSesion(s) {
    return (s.ejercicios || []).filter(ej => (ej.series || []).some(serieValida)).length;
  }

  // Récords por ejercicio. excluirId ignora una sesión (récord ANTES de guardarla).
  function getRecords(usuarioId, excluirId) {
    const map = {};
    getSesiones(usuarioId).forEach(s => {
      if (excluirId && s.id === excluirId) return;
      (s.ejercicios || []).forEach(ej => {
        (ej.series || []).forEach(se => {
          if (!serieValida(se)) return;
          const peso = num(se.peso), reps = num(se.reps), est = e1rm(peso, reps);
          const r = map[ej.ejercicioId] || { ejercicioId: ej.ejercicioId, nombre: ej.nombre, principal: ej.principal, tipo: ej.tipo || tipoDe(ej.ejercicioId, usuarioId), pesoMax: 0, repsEnMax: 0, repsMax: 0, e1rm: 0, fecha: s.fecha };
          if (peso > r.pesoMax || (peso === r.pesoMax && reps > r.repsEnMax)) { r.pesoMax = peso; r.repsEnMax = reps; r.fecha = s.fecha; }
          if (reps > r.repsMax) r.repsMax = reps;
          if (est > r.e1rm) r.e1rm = est;
          r.nombre = ej.nombre; r.principal = ej.principal; r.tipo = ej.tipo || r.tipo;
          map[ej.ejercicioId] = r;
        });
      });
    });
    return Object.values(map).sort((a, b) => (b.e1rm - a.e1rm) || (b.repsMax - a.repsMax));
  }

  function recordsRecientes(usuarioId, limite) {
    const recs = getRecords(usuarioId).filter(r => r.pesoMax > 0 || r.repsMax > 0);
    return recs.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '')).slice(0, limite || 5);
  }

  function detectarRecords(usuarioId, sesion) {
    if (!sesion || !sesion.ejercicios) return [];
    const prev = {};
    getRecords(usuarioId, sesion.id).forEach(r => { prev[r.ejercicioId] = r; });
    const logros = [];
    sesion.ejercicios.forEach(ej => {
      const validas = (ej.series || []).filter(serieValida);
      if (!validas.length) return;
      const tipo = ej.tipo || tipoDe(ej.ejercicioId, usuarioId);
      const pesoMax = Math.max(0, ...validas.map(se => num(se.peso)));
      const repsMax = Math.max(0, ...validas.map(se => num(se.reps)));
      const e1Max = Math.max(0, ...validas.map(se => e1rm(se.peso, se.reps)));
      const ant = prev[ej.ejercicioId];
      if (!ant) return;
      if (tipo === 'carga') {
        if (pesoMax > ant.pesoMax) logros.push({ nombre: ej.nombre, tipo: 'peso', antes: ant.pesoMax, ahora: pesoMax, delta: pesoMax - ant.pesoMax, unidad: 'kg' });
        else if (e1Max > ant.e1rm + 0.01) logros.push({ nombre: ej.nombre, tipo: '1rm', antes: Math.round(ant.e1rm), ahora: Math.round(e1Max), delta: Math.round(e1Max - ant.e1rm), unidad: 'kg' });
      } else {
        if (repsMax > ant.repsMax) logros.push({ nombre: ej.nombre, tipo: 'reps', antes: ant.repsMax, ahora: repsMax, delta: repsMax - ant.repsMax, unidad: 'reps' });
      }
    });
    return logros;
  }

  function metricas(usuarioId) {
    const sesiones = getSesiones(usuarioId);
    const now = new Date();
    const inicioSemana = new Date(now); const day = (now.getDay() + 6) % 7; inicioSemana.setDate(now.getDate() - day); inicioSemana.setHours(0, 0, 0, 0);
    const inicioMes = new Date(now.getFullYear(), now.getMonth(), 1);
    let semana = 0, mes = 0, volTotal = 0, ejerc = 0, series = 0;
    sesiones.forEach(s => {
      const f = new Date(s.fecha + 'T00:00:00');
      if (f >= inicioSemana) semana++;
      if (f >= inicioMes) mes++;
      volTotal += volumenSesion(s);
      ejerc += ejerciciosSesion(s);
      series += seriesSesion(s);
    });
    return { totalSesiones: sesiones.length, semana, mes, volTotal: Math.round(volTotal), ejercicios: ejerc, series };
  }

  function resumenSemana(usuarioId) {
    const now = new Date();
    const inicioSemana = new Date(now); const day = (now.getDay() + 6) % 7; inicioSemana.setDate(now.getDate() - day); inicioSemana.setHours(0, 0, 0, 0);
    const iso = isoLocal(inicioSemana);
    let entrenamientos = 0, volumen = 0, ejercicios = 0, series = 0;
    getSesiones(usuarioId).forEach(s => {
      const f = new Date(s.fecha + 'T00:00:00');
      if (f < inicioSemana) return;
      entrenamientos++; volumen += volumenSesion(s); ejercicios += ejerciciosSesion(s); series += seriesSesion(s);
    });
    const prs = getRecords(usuarioId).filter(r => (r.pesoMax > 0 || r.repsMax > 0) && (r.fecha || '') >= iso).length;
    return { entrenamientos, volumen: Math.round(volumen), ejercicios, series, prs };
  }

  function serieTemporal(usuarioId, ejercicioId, desdeDias) {
    const limite = desdeDias ? Date.now() - desdeDias * 86400000 : 0;
    const puntos = [];
    getSesiones(usuarioId).slice().reverse().forEach(s => {
      const f = new Date(s.fecha + 'T00:00:00').getTime();
      if (limite && f < limite) return;
      let mejorE = 0, mejorPeso = 0, mejorReps = 0;
      (s.ejercicios || []).forEach(ej => {
        if (ej.ejercicioId !== ejercicioId) return;
        (ej.series || []).forEach(se => {
          if (!serieValida(se)) return;
          mejorE = Math.max(mejorE, e1rm(se.peso, se.reps));
          mejorPeso = Math.max(mejorPeso, num(se.peso));
          mejorReps = Math.max(mejorReps, num(se.reps));
        });
      });
      if (mejorE > 0 || mejorReps > 0) puntos.push({ fecha: s.fecha, e1rm: Math.round(mejorE), peso: mejorPeso, reps: mejorReps });
    });
    return puntos;
  }

  /* ============================================================
     FUERZA RELATIVA
     ============================================================ */
  function nivelIdx(v, u) { if (v < u[0]) return 0; if (v < u[1]) return 1; if (v < u[2]) return 2; return 3; }

  function fuerzaRelativa(usuario, ejercicioId, record) {
    if (!usuario) return null;
    const tipo = tipoDe(ejercicioId, usuario.id);
    const r = record || getRecords(usuario.id).find(x => x.ejercicioId === ejercicioId);
    if (!r) return null;
    const fem = usuario.genero === 'femenino';
    if (tipo === 'carga') {
      const bw = num(usuario.pesoCorporal);
      if (!bw || !r.e1rm) return null;
      const ratio = r.e1rm / bw;
      const base = STD_RATIO[ejercicioId];
      const umb = base ? (fem ? base.map(x => x * FACTOR_FEM_RATIO) : base) : null;
      return { tipo: 'carga', ratio, nivel: umb ? NIVELES[nivelIdx(ratio, umb)] : null, e1rm: r.e1rm, pesoMax: r.pesoMax, nombre: r.nombre };
    }
    if (tipo === 'corporal') {
      const base = STD_REPS[ejercicioId];
      if (!r.repsMax) return null;
      const umb = base ? (fem ? base.map(x => Math.max(1, Math.round(x * FACTOR_FEM_REPS))) : base) : null;
      return { tipo: 'corporal', reps: r.repsMax, nivel: umb ? NIVELES[nivelIdx(r.repsMax, umb)] : null, nombre: r.nombre };
    }
    return null;
  }

  // Análisis de fuerza relativa para los ejercicios con estándar y datos
  function analisisRelativo(usuarioId) {
    const u = getUsuario(usuarioId);
    if (!u) return [];
    const recs = getRecords(usuarioId);
    const ids = Object.keys(STD_RATIO).concat(Object.keys(STD_REPS));
    const out = [];
    ids.forEach(id => {
      const r = recs.find(x => x.ejercicioId === id);
      if (!r) return;
      const fr = fuerzaRelativa(u, id, r);
      if (fr) out.push(Object.assign({ ejercicioId: id }, fr));
    });
    return out;
  }

  function progresion(usuarioId, ejercicioId) {
    const e = getEjercicio(ejercicioId, usuarioId);
    const tipo = tipoDe(ejercicioId, usuarioId);
    if (tipo === 'velocidad') return null;
    let rango = rangoDe(ejercicioId, usuarioId);
    const principal = e ? e.principal : false;
    const sesiones = getSesiones(usuarioId);
    for (const s of sesiones) {
      const ej = (s.ejercicios || []).find(x => x.ejercicioId === ejercicioId);
      if (!ej) continue;
      const validas = (ej.series || []).filter(serieValida);
      if (validas.length < 2) return null;
      const m = String(ej.repsObjetivo || '').match(/(\d+)\s*[-–]\s*(\d+)/);
      if (m) rango = { min: +m[1], max: +m[2], label: 'Plan' };
      const todasEnTope = validas.every(se => num(se.reps) >= rango.max);
      if (todasEnTope) {
        if (tipo === 'carga') return { tipo: 'subir', texto: principal ? 'Llegaste al tope de reps: subí carga la próxima' : 'Listo para progresar peso', rango };
        return { tipo: 'subir', texto: 'Dominás el rango: sumá dificultad o reps', rango };
      }
      return { tipo: 'mantener', texto: `Seguí en el rango ${rango.min}–${rango.max} reps`, rango };
    }
    return null;
  }

  function ultimaCarga(usuarioId, ejercicioId) {
    const sesiones = getSesiones(usuarioId);
    for (const s of sesiones) {
      const ej = (s.ejercicios || []).find(x => x.ejercicioId === ejercicioId);
      if (ej && (ej.series || []).some(serieValida)) {
        return { fecha: s.fecha, series: ej.series.map(se => ({ peso: se.peso, reps: se.reps, altura: se.altura, distancia: se.distancia, tiempo: se.tiempo, vueltas: se.vueltas, minutos: se.minutos })) };
      }
    }
    return null;
  }

  /* ============================================================
     OBJETIVOS (metas por usuario, con progreso automático)
     ============================================================ */
  const OBJ_TIPOS = {
    fuerza:         { label: 'Fuerza',         linkEjercicio: true, unidad: 'kg' },
    repeticiones:   { label: 'Repeticiones',   linkEjercicio: true, unidad: 'reps' },
    peso_corporal:  { label: 'Peso corporal',  unidad: 'kg' },
    entrenamientos: { label: 'Entrenamientos', unidad: '' },
    personalizado:  { label: 'Personalizado',  unidad: '' },
  };

  // Valor actual de un objetivo, traído automáticamente de los datos del usuario
  function valorActualObjetivo(u, obj) {
    if (!u || !obj) return 0;
    switch (obj.tipo) {
      case 'peso_corporal': return num(u.pesoCorporal);
      case 'fuerza': { const r = getRecords(u.id).find(x => x.ejercicioId === obj.ejercicioId); return r ? r.pesoMax : 0; }
      case 'repeticiones': { const r = getRecords(u.id).find(x => x.ejercicioId === obj.ejercicioId); return r ? r.repsMax : 0; }
      case 'entrenamientos': return obj.periodo === 'semanal' ? resumenSemana(u.id).entrenamientos : getSesiones(u.id).length;
      default: return num(obj.valorActualManual);
    }
  }

  // Progreso { actual, meta, porcentaje }
  function progresoObjetivo(u, obj) {
    const actual = valorActualObjetivo(u, obj);
    const meta = num(obj.valorObjetivo);
    let pct;
    if (obj.direccion === 'bajar') {
      const ini = num(obj.valorInicial);
      pct = (ini === meta) ? 100 : ((ini - actual) / (ini - meta)) * 100;
    } else {
      pct = meta ? (actual / meta) * 100 : 0;
    }
    pct = Math.max(0, Math.min(100, pct));
    return { actual, meta, porcentaje: pct };
  }

  function getObjetivos(usuarioId) { const u = getUsuario(usuarioId); return u ? (u.objetivos || []) : []; }

  function crearObjetivo(usuarioId, d) {
    const u = getUsuario(usuarioId); if (!u) return null;
    const tipo = OBJ_TIPOS[d.tipo] ? d.tipo : 'personalizado';
    const meta = num(d.valorObjetivo);
    const obj = {
      id: uid('OB'), nombre: (d.nombre || '').trim() || 'Objetivo',
      tipo, ejercicioId: d.ejercicioId || null, periodo: d.periodo || 'total',
      valorObjetivo: meta,
      valorInicial: d.valorInicial != null && d.valorInicial !== '' ? num(d.valorInicial) : 0,
      valorActualManual: tipo === 'personalizado' ? num(d.valorActual) : 0,
      direccion: 'subir', principal: !!d.principal,
      fechaCreacion: todayISO(), fechaObjetivo: d.fechaObjetivo || null,
      completado: false, fechaCompletado: null,
    };
    const actual = valorActualObjetivo(u, obj);
    if (!obj.valorInicial) obj.valorInicial = actual;
    if (tipo === 'peso_corporal' && meta && meta < obj.valorInicial) obj.direccion = 'bajar';
    if (obj.principal) (u.objetivos || []).forEach(o => o.principal = false);
    u.objetivos = u.objetivos || [];
    u.objetivos.unshift(obj);
    persistUsuario(u);
    return obj;
  }

  function actualizarObjetivo(usuarioId, objId, cambios) {
    const u = getUsuario(usuarioId); if (!u) return null;
    const o = (u.objetivos || []).find(x => x.id === objId); if (!o) return null;
    if (cambios.principal) (u.objetivos || []).forEach(x => x.principal = false);
    Object.assign(o, cambios);
    persistUsuario(u);
    return o;
  }
  function eliminarObjetivo(usuarioId, objId) {
    const u = getUsuario(usuarioId); if (!u) return;
    u.objetivos = (u.objetivos || []).filter(o => o.id !== objId);
    persistUsuario(u);
  }

  // Detecta objetivos recién cumplidos, los archiva con fecha y los devuelve (para festejar)
  function evaluarObjetivos(usuarioId) {
    const u = getUsuario(usuarioId); if (!u) return [];
    let changed = false; const nuevos = [];
    (u.objetivos || []).forEach(o => {
      if (o.completado) return;
      if (o.tipo === 'entrenamientos' && o.periodo === 'semanal') return; // meta recurrente: no se archiva
      const p = progresoObjetivo(u, o);
      if (p.porcentaje >= 100) { o.completado = true; o.fechaCompletado = todayISO(); changed = true; nuevos.push(o); }
    });
    if (changed) persistUsuario(u);
    return nuevos;
  }

  /* ============================================================
     FOTOS DE PROGRESO
     La imagen grande vive en /api/foto (Vercel Blob privado).
     Acá se guarda sólo la ficha + una miniatura chica para la grilla.
     ============================================================ */
  function getFotos(usuarioId) {
    return (load().fotos || []).filter(f => f.usuarioId === usuarioId)
      .slice().sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  }
  function fotoDe(id) { return (load().fotos || []).find(f => f.id === id) || null; }
  function guardarFoto(usuarioId, datos) {
    const c = load(); if (!Array.isArray(c.fotos)) c.fotos = [];
    const f = {
      id: datos.id || uid('FT'), usuarioId,
      fecha: datos.fecha || todayISO(),
      pose: datos.pose || 'frente',
      nota: datos.nota || '',
      thumb: datos.thumb || '',
      peso: datos.peso != null && datos.peso !== '' ? num(datos.peso) : null,
      enNube: !!datos.enNube,
    };
    return upsert('fotos', f);
  }
  function eliminarFoto(id) { borrar('fotos', id); }
  // Meses (YYYY-MM) con al menos una foto
  function mesesConFoto(usuarioId) {
    return Array.from(new Set(getFotos(usuarioId).map(f => (f.fecha || '').slice(0, 7)))).sort().reverse();
  }

  /* ============================================================
     PIN POR CUENTA (privacidad entre los dos)
     Es un candado para que el otro no entre a tu cuenta.
     No encripta los datos guardados.
     ============================================================ */
  async function hashPin(pin) {
    const txt = 'gymverano:' + String(pin);
    try {
      if (window.crypto && crypto.subtle && crypto.subtle.digest) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) {}
    let h = 0; for (let i = 0; i < txt.length; i++) { h = (h * 31 + txt.charCodeAt(i)) | 0; }
    return 'f' + (h >>> 0).toString(16);
  }
  async function ponerPin(usuarioId, pin) {
    const u = getUsuario(usuarioId); if (!u) return null;
    u.pin = pin ? await hashPin(pin) : null;
    persistUsuario(u);
    return u;
  }
  async function pinCorrecto(usuarioId, pin) {
    const u = getUsuario(usuarioId); if (!u || !u.pin) return true;
    return (await hashPin(pin)) === u.pin;
  }
  function tienePin(usuarioId) { const u = getUsuario(usuarioId); return !!(u && u.pin); }
  function guardarAvatar(usuarioId, dataUrl) {
    const u = getUsuario(usuarioId); if (!u) return null;
    u.avatar = dataUrl || null;
    persistUsuario(u);
    return u;
  }

  /* ============================================================
     EXPORT / IMPORT
     ============================================================ */
  function exportar() { return JSON.stringify(load(), null, 2); }
  function importar(json) {
    const data = JSON.parse(json);
    if (!data || typeof data !== 'object') throw new Error('Archivo inválido');
    cache = Object.assign(defaultData(), data);
    save();
    if (Cloud.enabled) TABLES.forEach(t => (cache[t] || []).forEach(o => Cloud.push(t, o)));
  }

  /* ============================================================
     PILARES: COMIDAS · SUEÑO · CORRER · AGUA
     ============================================================ */
  const MOMENTOS = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena', 'Colación', 'Pre-entreno', 'Post-entreno'];

  function stamp(o) { o._u = Date.now(); return o; }
  function upsert(table, o) {
    const c = load(); stamp(o);
    const i = c[table].findIndex(x => x.id === o.id);
    if (i >= 0) c[table][i] = o; else c[table].unshift(o);
    save(); Cloud.push(table, o);
    return o;
  }
  function borrar(table, id) {
    const c = load(); const o = c[table].find(x => x.id === id);
    c[table] = c[table].filter(x => x.id !== id);
    save(); Cloud.remove(table, id, o && o.usuarioId);
  }
  const r1 = (n) => Math.round(n * 10) / 10;

  // Macros de una porción: alimento con valores cada 100 g (o por unidad)
  function macrosDe(al, gramos) {
    const f = num(gramos) / 100;
    return { kcal: Math.round(num(al.kcal) * f), p: r1(num(al.p) * f), c: r1(num(al.c) * f), g: r1(num(al.g) * f), fibra: r1(num(al.fibra) * f) };
  }

  // Comidas
  function getComidas(usuarioId, fecha) {
    return load().comidas.filter(x => x.usuarioId === usuarioId && (!fecha || x.fecha === fecha))
      .sort((a, b) => (MOMENTOS.indexOf(a.momento) - MOMENTOS.indexOf(b.momento)) || (String(a.creado || '').localeCompare(String(b.creado || ''))));
  }
  function agregarComida(usuarioId, d) {
    const al = d.alimento || {};
    const m = macrosDe(al, d.gramos);
    return upsert('comidas', Object.assign({
      id: uid('CO'), usuarioId, fecha: d.fecha || todayISO(), momento: d.momento || 'Almuerzo',
      alimentoId: al.id || null, nombre: al.nombre || d.nombre || 'Comida', marca: al.marca || '', gramos: num(d.gramos),
      porcionTxt: d.porcionTxt || '', creado: nowISO(),
    }, m));
  }
  function editarComida(id, cambios) { const o = load().comidas.find(x => x.id === id); if (!o) return null; Object.assign(o, cambios); return upsert('comidas', o); }
  function eliminarComida(id) { borrar('comidas', id); }
  function totalesDia(usuarioId, fecha) {
    const t = { kcal: 0, p: 0, c: 0, g: 0, fibra: 0, items: 0 };
    getComidas(usuarioId, fecha).forEach(x => { t.kcal += num(x.kcal); t.p += num(x.p); t.c += num(x.c); t.g += num(x.g); t.fibra += num(x.fibra); t.items++; });
    ['p', 'c', 'g', 'fibra'].forEach(k => t[k] = r1(t[k])); t.kcal = Math.round(t.kcal);
    return t;
  }
  // Alimentos recientes del atleta (para cargar rápido)
  function alimentosRecientes(usuarioId, n) {
    const vistos = new Set(), out = [];
    load().comidas.filter(x => x.usuarioId === usuarioId).sort((a, b) => (b._u || 0) - (a._u || 0)).forEach(x => {
      const k = x.alimentoId || x.nombre; if (vistos.has(k)) return; vistos.add(k); out.push(x);
    });
    return out.slice(0, n || 8);
  }

  // Metas diarias (calculadas con el perfil; se pueden pisar a mano)
  function metasDe(u) {
    const peso = num(u && u.pesoCorporal) || 65, alt = num(u && u.alturaCm) || 175, edad = num(u && u.edad) || 17;
    const fem = u && u.genero === 'femenino';
    const bmr = 10 * peso + 6.25 * alt - 5 * edad + (fem ? -161 : 5);  // Mifflin-St Jeor
    const kcal = Math.round((bmr * 1.6 + 300) / 50) * 50;                  // activo + superávit chico para ganar músculo
    const p = Math.round(peso * 1.6);                                       // 1,6 g/kg (Morton 2018)
    const g = Math.round(kcal * 0.28 / 9);
    const c = Math.max(0, Math.round((kcal - p * 4 - g * 9) / 4));
    const auto = { kcal, p, c, g, agua: Math.round(peso * 40 / 250) * 250, sueno: 8 };
    const man = (u && u.metasManual) || {};
    const out = {}; Object.keys(auto).forEach(k => { out[k] = man[k] ? num(man[k]) : auto[k]; });
    out.auto = auto;
    return out;
  }

  // Sueño: un registro por noche (fecha = día que te despertaste)
  function horasEntre(acostarse, levantarse) {
    if (!acostarse || !levantarse) return 0;
    const [ha, ma] = acostarse.split(':').map(Number), [hl, ml] = levantarse.split(':').map(Number);
    let mins = (hl * 60 + ml) - (ha * 60 + ma); if (mins <= 0) mins += 24 * 60;
    return r1(mins / 60);
  }
  function getSueno(usuarioId) { return load().sueno.filter(x => x.usuarioId === usuarioId).sort((a, b) => b.fecha.localeCompare(a.fecha)); }
  function suenoDe(usuarioId, fecha) { return load().sueno.find(x => x.usuarioId === usuarioId && x.fecha === fecha) || null; }
  function guardarSueno(usuarioId, d) {
    const fecha = d.fecha || todayISO();
    const prev = suenoDe(usuarioId, fecha);
    const horas = d.horas ? num(d.horas) : horasEntre(d.acostarse, d.levantarse);
    return upsert('sueno', Object.assign(prev || { id: uid('SU'), usuarioId, fecha }, { fecha, acostarse: d.acostarse || '', levantarse: d.levantarse || '', horas, calidad: num(d.calidad) || null, notas: d.notas || '' }));
  }
  function eliminarSueno(id) { borrar('sueno', id); }
  function promedioSueno(usuarioId, dias) {
    const lim = new Date(); lim.setDate(lim.getDate() - (dias || 7)); const iso = isoLocal(lim);
    const regs = getSueno(usuarioId).filter(x => x.fecha > iso && num(x.horas) > 0);
    if (!regs.length) return { prom: 0, n: 0 };
    return { prom: r1(regs.reduce((a, x) => a + num(x.horas), 0) / regs.length), n: regs.length };
  }

  // Correr
  function getCarreras(usuarioId) { return load().carreras.filter(x => x.usuarioId === usuarioId).sort((a, b) => b.fecha.localeCompare(a.fecha)); }
  function guardarCarrera(usuarioId, d) {
    const o = d.id ? load().carreras.find(x => x.id === d.id) : null;
    return upsert('carreras', Object.assign(o || { id: uid('CA'), usuarioId }, {
      fecha: d.fecha || todayISO(), minutos: num(d.minutos), km: num(d.km), sensacion: num(d.sensacion) || null,
      seguido: !!d.seguido, notas: d.notas || '',
    }));
  }
  function eliminarCarrera(id) { borrar('carreras', id); }

  // Agua (un registro por día)
  function aguaDe(usuarioId, fecha) { const o = load().agua.find(x => x.usuarioId === usuarioId && x.fecha === fecha); return o ? num(o.ml) : 0; }
  function sumarAgua(usuarioId, fecha, ml) {
    const id = 'AG-' + usuarioId + '-' + fecha;
    const o = load().agua.find(x => x.id === id) || { id, usuarioId, fecha, ml: 0 };
    o.ml = Math.max(0, num(o.ml) + num(ml));
    return upsert('agua', o);
  }

  // Alimentos propios del atleta (los que no están en la base)
  function crearAlimentoCustom(usuarioId, d) {
    const u = getUsuario(usuarioId); if (!u) return null;
    const a = { id: uid('AL'), nombre: (d.nombre || '').trim(), marca: d.marca || '', tienda: 'Propio', kcal: num(d.kcal), p: num(d.p), c: num(d.c), g: num(d.g), fibra: num(d.fibra), porcion: num(d.porcion) || 100, porcionTxt: d.porcionTxt || '', custom: true };
    if (!a.nombre) return null;
    u.alimentosCustom = u.alimentosCustom || []; u.alimentosCustom.unshift(a);
    persistUsuario(u); return a;
  }
  function getAlimentos(usuarioId) {
    const u = getUsuario(usuarioId);
    return ((u && u.alimentosCustom) || []).concat(window.ALIMENTOS || []);
  }

  /* ---------- Semilla: Mateo y Stalla (Plan Verano) ---------- */
  const SEMILLA = [
    { id: 'US-mateo', nombre: 'Mateo', pesoCorporal: 59, alturaCm: 170, edad: 17, genero: 'masculino' },
    { id: 'US-stalla', nombre: 'Stalla', pesoCorporal: 70, alturaCm: 182, edad: 16, genero: 'masculino' },
  ];
  function esRutinaVieja(u) { return (u.rutinas || []).length && u.rutinas.every(r => /^Sesión \d/.test(r.nombre || '')); }
  function seedIfEmpty() {
    const d = load();
    SEMILLA.forEach(sd => {
      let u = d.usuarios.find(x => x.id === sd.id) || d.usuarios.find(x => x.nombre.trim().toLowerCase() === sd.nombre.toLowerCase());
      if (!u) { u = crearUsuario(sd); }
      else if (!u.pesoCorporal) { actualizarPerfilFisico(u.id, sd); }
    });
    d.usuarios.forEach(u => {
      ensureUsuarioShape(u);
      // El plan sólo se carga en Mateo y Stalla. Los demás (chucky, Joaco) tienen sus rutinas: no tocar.
      if (u.id !== 'US-mateo' && u.id !== 'US-stalla') return;
      if (!u.planVerano) cargarPlanVerano(u.id, esRutinaVieja(u));
      else if ((u.planVersion || 1) < PLAN_VERSION) cargarPlanVerano(u.id, 'plan');
    });
    d._seeded = true;
    save();
  }

  /* ---------- Reparación del 13/12/2026 ----------
     Un celular con datos viejos revivió dos usuarios duplicados (ya borrados) y le puso el plan
     nuevo a chucky y Joaco. Esto los vuelve a borrar y les devuelve sus rutinas. Se corre a mano. */
  function reparar13dic() {
    const hecho = [];
    ['US-1-zfjogf', 'US-6-qcwh01'].forEach(id => {
      const c = load(); const i = c.usuarios.findIndex(u => u.id === id);
      if (i >= 0) { c.usuarios.splice(i, 1); save(); Cloud.remove('usuarios', id, id); hecho.push('borrado ' + id); }
    });
    const joaco = getUsuario('US-1-zvok2w');
    if (joaco && !joaco.reparado13dic) {
      joaco.rutinas = rutinasPlanVerano(PLAN_V1); joaco.planVersion = 1; joaco.reparado13dic = true;
      persistUsuario(joaco); hecho.push('Joaco: plan viejo');
    }
    const chucky = getUsuario('US-1-8enb4s');
    if (chucky && !chucky.reparado13dic) {
      const rs = rutinasPlanVerano(PLAN_V1);
      const ses = getSesiones(chucky.id).find(s => s.tipoSesion === 'Hombros / brazos');
      if (ses) rs.unshift({ id: uid('RT'), nombre: 'Hombros / brazos', sub: '', orden: 0,
        ejercicios: (ses.ejercicios || []).map(e => ({ ejercicioId: e.ejercicioId, nombre: e.nombre, categoria: e.categoria || 'Otros',
          tipo: e.tipo || 'carga', rango: e.rango || null, principal: !!e.principal, seriesObjetivo: Math.max(1, (e.series || []).length || 3) })) });
      rs.forEach((r, i) => { r.orden = i; });
      chucky.rutinas = rs; chucky.planVersion = 1; chucky.reparado13dic = true;
      persistUsuario(chucky); hecho.push('chucky: ' + rs.map(r => r.nombre).join(', '));
    }
    return hecho;
  }

  /* ---------- API pública ---------- */
  window.DB = {
    EJERCICIOS_BASE, SESIONES, DESTACADOS, TIPOS, RANGOS, GENEROS, NIVELES,
    getEjerciciosBase, getEjerciciosDisponibles, getEjercicio, porMano, crearEjercicioCustom, tipoDe, camposTipo, rangoDe, esCorporal,
    fraseDelDia,
    getUsuarios, getUsuario, crearUsuario, actualizarUsuario, actualizarPerfilFisico, pesoCorporalEn,
    getRutinas, getRutina, crearRutina, actualizarRutina, eliminarRutina, duplicarRutina, reordenarRutinas,
    agregarEjercicioARutina, quitarEjercicioDeRutina, editarEjercicioRutina, moverEjercicioRutina,
    getSesiones, getSesion, crearSesion, actualizarSesion, eliminarSesion,
    sesionDesdeRutina, nuevoEjercicioSesion, nuevaSerie,
    volumenSesion, seriesSesion, ejerciciosSesion, serieValida, cargaEfectiva,
    getRecords, recordsRecientes, detectarRecords, metricas, resumenSemana, serieTemporal,
    fuerzaRelativa, analisisRelativo, progresion, ultimaCarga,
    OBJ_TIPOS, getObjetivos, crearObjetivo, actualizarObjetivo, eliminarObjetivo,
    valorActualObjetivo, progresoObjetivo, evaluarObjetivos,
    e1rm, exportar, importar, nowISO, todayISO,
    PLAN_VERANO, PLAN_CORRER, INICIO_RUTINA, cargarPlanVerano, hoyToca, reparar13dic,
    MOMENTOS, macrosDe, getComidas, agregarComida, editarComida, eliminarComida, totalesDia, alimentosRecientes, metasDe,
    horasEntre, getSueno, suenoDe, guardarSueno, eliminarSueno, promedioSueno,
    getCarreras, guardarCarrera, eliminarCarrera, aguaDe, sumarAgua, crearAlimentoCustom, getAlimentos,
    getFotos, fotoDe, guardarFoto, eliminarFoto, mesesConFoto,
    ponerPin, pinCorrecto, tienePin, guardarAvatar,
    syncAhora() { return Cloud.flush().then(() => Cloud.pullAll()); },
    get syncEstado() { return Cloud.estado(); },
    init, get cloudEnabled() { return Cloud.enabled; }, onRemoteChange: null, onSyncState: null,
  };
})();
