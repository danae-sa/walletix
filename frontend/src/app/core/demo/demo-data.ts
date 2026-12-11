import {
  AppNotification,
  Budget,
  Category,
  Expense,
  Income,
  LearnItem,
  Merchant,
  NotificationPreferences,
  Participation,
  SavingGoal,
  User,
} from '../models';

// Sample data of the demo: a university student in Lima with six months of movements.
// The dates are built from today, so the demo always looks current.

export interface DemoLesson {
  item: LearnItem;
  contenido: string;
  tituloQuiz: string;
  preguntas: {
    idPregunta: number;
    enunciado: string;
    opciones: { letra: string; texto: string }[];
    correcta: string;
    explicacion: string;
  }[];
}

export interface DemoChallenge {
  idDesafio: number;
  titulo: string;
  descripcion: string;
  tipo: string;
  montoObjetivo: number;
  puntosRecompensa: number;
  duracionDias: number;
  participantes: number;
}

export interface DemoState {
  user: User;
  expenses: Expense[];
  incomes: Income[];
  budgets: Budget[];
  goals: SavingGoal[];
  categories: Category[];
  merchants: Merchant[];
  notifications: AppNotification[];
  preferences: NotificationPreferences;
  participations: Participation[];
  challenges: DemoChallenge[];
  lessons: DemoLesson[];
  medals: { idLogro: number; nombre: string; descripcion: string; puntos: number; desbloqueada: boolean }[];
  progressDays: string[]; // days (yyyy-MM-dd) with progress registered, for the streak
  nextId: number;
}

export const DEMO_USER_ID = 7;

export function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function daysAgo(today: Date, n: number): string {
  const d = new Date(today);
  d.setDate(d.getDate() - n);
  return isoDate(d);
}

function category(id: number, name: string, type: 'gasto' | 'ingreso', icon: string, color: string): Category {
  return {
    idCategoria: id,
    idUsuario: DEMO_USER_ID,
    nombreCategoria: name,
    tipoCategoria: type,
    urlIconoCategoria: icon,
    colorHexCategoria: color,
    predeterminadoCategoria: true,
  };
}

export function createDemoState(today = new Date()): DemoState {
  const ago = (n: number) => daysAgo(today, n);
  const month = today.getMonth() + 1;
  const year = today.getFullYear();
  const dayOfMonth = today.getDate();
  // Days ago that still fall in the current month (so "this month" always has movements)
  const inMonth = (n: number) => Math.min(n, dayOfMonth - 1);

  const categories = [
    category(1, 'Comida', 'gasto', 'restaurant', '#C88252'),
    category(2, 'Transporte', 'gasto', 'directions_bus', '#6697BD'),
    category(3, 'Entretenimiento', 'gasto', 'movie', '#9A7DBE'),
    category(4, 'Educación', 'gasto', 'school', '#6C84C0'),
    category(5, 'Salud', 'gasto', 'favorite', '#5D9A94'),
    category(6, 'Ropa', 'gasto', 'checkroom', '#BF7DA1'),
    category(7, 'Prácticas', 'ingreso', 'work', '#6C9D7B'),
    category(8, 'Clases particulares', 'ingreso', 'school', '#869A51'),
  ];

  const merchants: Merchant[] = [
    { idComerciante: 1, idCategoria: 1, nombreComerciante: 'Rappi', idUsuario: null, predeterminadoComerciante: true },
    { idComerciante: 2, idCategoria: 1, nombreComerciante: 'Starbucks', idUsuario: null, predeterminadoComerciante: true },
    { idComerciante: 3, idCategoria: 2, nombreComerciante: 'Uber', idUsuario: null, predeterminadoComerciante: true },
    { idComerciante: 4, idCategoria: 3, nombreComerciante: 'Cineplanet', idUsuario: null, predeterminadoComerciante: true },
    { idComerciante: 5, idCategoria: 1, nombreComerciante: 'Tambo', idUsuario: null, predeterminadoComerciante: true },
    { idComerciante: 6, idCategoria: 6, nombreComerciante: 'Saga Falabella', idUsuario: null, predeterminadoComerciante: true },
    { idComerciante: 7, idCategoria: 1, nombreComerciante: 'Plaza Vea', idUsuario: null, predeterminadoComerciante: true },
    { idComerciante: 8, idCategoria: 2, nombreComerciante: 'Metropolitano', idUsuario: null, predeterminadoComerciante: true },
    { idComerciante: 9, idCategoria: 4, nombreComerciante: 'Librería Crisol', idUsuario: null, predeterminadoComerciante: true },
    { idComerciante: 10, idCategoria: 5, nombreComerciante: 'Inkafarma', idUsuario: null, predeterminadoComerciante: true },
    { idComerciante: 11, idCategoria: 1, nombreComerciante: 'Huariques de la U', idUsuario: DEMO_USER_ID, predeterminadoComerciante: false },
  ];

  let id = 1;
  const expenses: Expense[] = [];
  const addExpense = (desc: string, amount: number, cat: number, merchant: number, n: number, method = 'yape') =>
    expenses.push({
      idGasto: id++,
      idUsuario: DEMO_USER_ID,
      idCategoria: cat,
      idComerciante: merchant,
      descripcionGasto: desc,
      montoGasto: amount,
      fechaGasto: ago(n),
      metodoPagoGasto: method,
      fijoGasto: false,
    });

  // This month
  addExpense('Almuerzo', 18.5, 1, 11, inMonth(0));
  addExpense('Café con amigas', 14, 1, 2, inMonth(1));
  addExpense('Taxi a la universidad', 12, 2, 3, inMonth(1));
  addExpense('Pizza', 45, 1, 1, inMonth(2), 'tarjeta');
  addExpense('Cine', 28, 3, 4, inMonth(3));
  addExpense('Libro de redes', 65, 4, 9, inMonth(4), 'tarjeta');
  addExpense('Galletas', 4.5, 1, 5, inMonth(5), 'efectivo');
  addExpense('Farmacia', 32, 5, 10, inMonth(6));
  addExpense('Frappé', 16, 1, 2, inMonth(8));
  addExpense('Chicle', 2.5, 1, 5, inMonth(9), 'efectivo');
  addExpense('Pasajes de la semana', 40, 2, 8, inMonth(10), 'efectivo');

  // Five previous months
  for (let k = 1; k <= 5; k++) {
    const base = 30 * k;
    addExpense('Supermercado', 290 + 15 * k, 1, 7, base + 3, 'tarjeta');
    addExpense('Pasajes del mes', 95, 2, 8, base + 4, 'efectivo');
    addExpense('Salida con amigas', 70 + 8 * k, 3, 4, base + 6);
    addExpense('Útiles', 60 + 10 * k, 4, 9, base + 8, 'tarjeta');
    addExpense('Delivery', 42, 1, 1, base + 10);
    addExpense('Café', 12, 1, 2, base + 12);
    if (k % 2 === 0) addExpense('Polo', 79.9, 6, 6, base + 14, 'tarjeta');
  }

  const incomes: Income[] = [];
  const addIncome = (desc: string, amount: number, cat: number, n: number, type: string, freq: string, source: string) =>
    incomes.push({
      idIngreso: id++,
      monto: amount,
      fecha: ago(n),
      tipoIngreso: type,
      frecuencia: freq,
      fuente: source,
      descripcion: desc,
      idUsuario: DEMO_USER_ID,
      idCategoria: cat,
    });
  addIncome('Pago de prácticas', 1200, 7, inMonth(7), 'fijo', 'mensual', 'Prácticas');
  addIncome('Clases de inglés', 250, 8, inMonth(3), 'variable', 'unica', 'Clases particulares');
  for (let k = 1; k <= 5; k++) {
    addIncome('Pago de prácticas', 1200, 7, 30 * k + 7, 'fijo', 'mensual', 'Prácticas');
    if (k % 2 === 1) addIncome('Clases de matemáticas', 180, 8, 30 * k + 2, 'variable', 'unica', 'Clases particulares');
  }

  const totalIn = incomes.reduce((s, i) => s + i.monto, 0);
  const totalOut = expenses.reduce((s, e) => s + e.montoGasto, 0);

  const user: User = {
    idUsuario: DEMO_USER_ID,
    nombreUsuario: 'Camila Rojas',
    correoUsuario: 'demo@walletix.pe',
    telefonoUsuario: 987654321,
    fechaNacimientoUsuario: '2004-08-21',
    segmentoUsuario: 'estudiante',
    saldoActualUsuario: Math.round((600 + totalIn - totalOut) * 100) / 100,
    puntosGamificacionUsuario: 340,
    estadoUsuario: 1,
  };

  const budgets: Budget[] = [
    { idPresupuesto: id++, mes: month, anio: year, montoAsignado: 120, idUsuario: DEMO_USER_ID, idCategoria: 1, estado: 1 },
    { idPresupuesto: id++, mes: month, anio: year, montoAsignado: 80, idUsuario: DEMO_USER_ID, idCategoria: 2, estado: 1 },
    { idPresupuesto: id++, mes: month, anio: year, montoAsignado: 60, idUsuario: DEMO_USER_ID, idCategoria: 3, estado: 1 },
    { idPresupuesto: id++, mes: month, anio: year, montoAsignado: 100, idUsuario: DEMO_USER_ID, idCategoria: 4, estado: 1 },
  ];

  const goals: SavingGoal[] = [
    { idMetaAhorro: id++, titulo: 'Laptop nueva', montoObjetivo: 3500, montoActual: 1450, fechaLimite: daysAgo(today, -200), estadoMetaAhorro: 'activa', idUsuario: DEMO_USER_ID },
    { idMetaAhorro: id++, titulo: 'Viaje a Cusco', montoObjetivo: 1200, montoActual: 900, fechaLimite: daysAgo(today, -95), estadoMetaAhorro: 'activa', idUsuario: DEMO_USER_ID },
    { idMetaAhorro: id++, titulo: 'Fondo de emergencia', montoObjetivo: 1000, montoActual: 1000, fechaLimite: daysAgo(today, 20), estadoMetaAhorro: 'cumplida', idUsuario: DEMO_USER_ID },
  ];

  const notifications: AppNotification[] = [
    { idNotificacion: id++, idUsuario: DEMO_USER_ID, titulo: 'Vas por el 80% en Comida', tipo: 'alerta', mensaje: 'Ya usaste casi todo tu presupuesto de comida de este mes.', estadoNotificacion: false, fechaNotificacion: ago(0) + 'T09:12:00' },
    { idNotificacion: id++, idUsuario: DEMO_USER_ID, titulo: 'Nuevo logro', tipo: 'logro', mensaje: 'Desbloqueaste "Racha de 7 días".', estadoNotificacion: false, fechaNotificacion: ago(2) + 'T18:40:00' },
    { idNotificacion: id++, idUsuario: DEMO_USER_ID, titulo: 'Reto en curso', tipo: 'reto', mensaje: 'Te faltan 2 días para terminar "7 días sin delivery".', estadoNotificacion: true, fechaNotificacion: ago(4) + 'T08:05:00' },
  ];

  const challenges: DemoChallenge[] = [
    { idDesafio: 1, titulo: '7 días sin delivery', descripcion: 'Cocina o lleva táper durante una semana.', tipo: 'sin_delivery', montoObjetivo: 100, puntosRecompensa: 50, duracionDias: 7, participantes: 124 },
    { idDesafio: 2, titulo: 'Semana sin taxi', descripcion: 'Muévete en transporte público o a pie.', tipo: 'transporte_inteligente', montoObjetivo: 60, puntosRecompensa: 40, duracionDias: 7, participantes: 87 },
    { idDesafio: 3, titulo: 'Mes sin compras impulsivas', descripcion: 'Compra solo lo que tenías planeado.', tipo: 'sin_compras_impulsivas', montoObjetivo: 200, puntosRecompensa: 120, duracionDias: 30, participantes: 41 },
    { idDesafio: 4, titulo: '15 días sin gastos hormiga', descripcion: 'Nada de snacks, cafés ni antojos menores a S/ 10.', tipo: 'sin_gastos_hormiga', montoObjetivo: 80, puntosRecompensa: 70, duracionDias: 15, participantes: 63 },
  ];

  const participation = (pid: number, c: DemoChallenge, day: number, state: Participation['estadoDesafio']): Participation => ({
    idUsuarioDesafio: pid,
    idDesafio: c.idDesafio,
    titulo: c.titulo,
    descripcion: c.descripcion,
    tipo: c.tipo,
    oficial: true,
    diaActual: day,
    duracionDias: c.duracionDias,
    porcentaje: Math.round((day / c.duracionDias) * 100),
    ahorroEstimado: Math.round((c.montoObjetivo * day) / c.duracionDias),
    montoObjetivo: c.montoObjetivo,
    puntosRecompensa: c.puntosRecompensa,
    estadoDesafio: state,
    registradoHoy: false,
    fechaFin: daysAgo(today, day - c.duracionDias),
    diasRestantes: c.duracionDias - day,
  });

  const participations = [
    participation(id++, challenges[0], 5, 'EN_PROGRESO'),
    participation(id++, challenges[1], 2, 'EN_PROGRESO'),
    { ...participation(id++, challenges[3], 15, 'COMPLETADO'), fechaFin: ago(25), diasRestantes: 0 },
  ];

  const lessons: DemoLesson[] = [
    {
      item: { idMicroleccion: 1, titulo: 'Qué son los gastos hormiga', descripcion: 'Los gastos pequeños que se comen tu presupuesto sin que lo notes.', categoria: 'Ahorro', tipo: 'leccion', minutosLectura: 3, preguntas: 2, puntosRecompensa: 20, bloqueado: false, condicion: null, favorito: true, aprobado: true, mejorPuntaje: 100 },
      contenido:
        'Un gasto hormiga es una compra chica que haces casi sin pensar: un café, una galleta, un pasaje en taxi cuando podías ir en bus. Uno solo no pesa, pero al mes pueden sumar más que un recibo de luz.\n\nPara encontrarlos, revisa tus gastos menores a S/ 10 de las últimas semanas. Walletix los marca en el panel principal. Luego elige uno o dos que puedas cambiar, por ejemplo llevar tu propio café dos veces por semana.',
      tituloQuiz: 'Gastos hormiga',
      preguntas: [
        { idPregunta: 1, enunciado: '¿Cuál de estos es un gasto hormiga?', opciones: [{ letra: 'A', texto: 'El pago de la pensión' }, { letra: 'B', texto: 'Un snack diario de S/ 4' }, { letra: 'C', texto: 'La compra del mes en el supermercado' }], correcta: 'B', explicacion: 'Es pequeño, frecuente y casi siempre se puede evitar.' },
        { idPregunta: 2, enunciado: '¿Qué conviene hacer primero para reducirlos?', opciones: [{ letra: 'A', texto: 'Revisar en qué se van' }, { letra: 'B', texto: 'Dejar de comprar todo' }, { letra: 'C', texto: 'Pedir un préstamo' }], correcta: 'A', explicacion: 'Si no sabes cuáles son, no puedes elegir cuál cambiar.' },
      ],
    },
    {
      item: { idMicroleccion: 2, titulo: 'La regla 50/30/20', descripcion: 'Una forma simple de repartir lo que ganas cada mes.', categoria: 'Presupuesto', tipo: 'leccion', minutosLectura: 4, preguntas: 2, puntosRecompensa: 25, bloqueado: false, condicion: null, favorito: false, aprobado: false, mejorPuntaje: null },
      contenido:
        'La regla 50/30/20 divide tus ingresos en tres partes. El 50 % va a lo necesario: comida, transporte, estudios. El 30 % a lo que te gusta pero no es indispensable, como salidas o ropa. El 20 % restante va al ahorro.\n\nNo tiene que ser exacto. Si este mes tus necesidades suben, baja un poco los gustos antes que el ahorro.',
      tituloQuiz: 'Regla 50/30/20',
      preguntas: [
        { idPregunta: 3, enunciado: 'Si ganas S/ 1,000, ¿cuánto ahorrarías con esta regla?', opciones: [{ letra: 'A', texto: 'S/ 500' }, { letra: 'B', texto: 'S/ 300' }, { letra: 'C', texto: 'S/ 200' }], correcta: 'C', explicacion: 'El 20 % de S/ 1,000 son S/ 200.' },
        { idPregunta: 4, enunciado: 'Una salida al cine entra en…', opciones: [{ letra: 'A', texto: 'Necesidades (50 %)' }, { letra: 'B', texto: 'Gustos (30 %)' }, { letra: 'C', texto: 'Ahorro (20 %)' }], correcta: 'B', explicacion: 'Es algo que disfrutas, pero no es indispensable.' },
      ],
    },
    {
      item: { idMicroleccion: 3, titulo: 'Tu primer fondo de emergencia', descripcion: 'Cuánto guardar y dónde tenerlo.', categoria: 'Ahorro', tipo: 'leccion', minutosLectura: 5, preguntas: 2, puntosRecompensa: 30, bloqueado: true, condicion: 'Aprueba "La regla 50/30/20" para desbloquearla', favorito: false, aprobado: false, mejorPuntaje: null },
      contenido: 'Un fondo de emergencia cubre gastos que no esperabas. Empieza con una meta chica, como un mes de gastos básicos.',
      tituloQuiz: 'Fondo de emergencia',
      preguntas: [
        { idPregunta: 5, enunciado: '¿Para qué sirve un fondo de emergencia?', opciones: [{ letra: 'A', texto: 'Para imprevistos' }, { letra: 'B', texto: 'Para vacaciones' }], correcta: 'A', explicacion: 'Es dinero reservado para lo que no planeaste.' },
      ],
    },
    {
      item: { idMicroleccion: 4, titulo: 'Compara antes de comprar', descripcion: 'Un tip de 30 segundos.', categoria: 'Consumo', tipo: 'tip', minutosLectura: 1, preguntas: 1, puntosRecompensa: 5, bloqueado: false, condicion: null, favorito: false, aprobado: false, mejorPuntaje: null },
      contenido: 'Antes de una compra mayor a S/ 50, espera un día y busca el mismo producto en otras dos tiendas. Muchas veces la diferencia paga tu almuerzo.',
      tituloQuiz: 'Comparar precios',
      preguntas: [
        { idPregunta: 6, enunciado: '¿Qué hacer antes de una compra grande?', opciones: [{ letra: 'A', texto: 'Comprar al toque' }, { letra: 'B', texto: 'Esperar y comparar' }], correcta: 'B', explicacion: 'Esperar un día evita compras por impulso.' },
      ],
    },
  ];

  const medals = [
    { idLogro: 1, nombre: 'Primer paso', descripcion: 'Registraste tu primer gasto.', puntos: 10, desbloqueada: true },
    { idLogro: 2, nombre: 'Racha de 7 días', descripcion: 'Registraste progreso 7 días seguidos.', puntos: 30, desbloqueada: true },
    { idLogro: 3, nombre: 'Reto superado', descripcion: 'Completaste tu primer reto.', puntos: 40, desbloqueada: true },
    { idLogro: 4, nombre: 'Estudiante aplicada', descripcion: 'Aprobaste 3 microlecciones.', puntos: 50, desbloqueada: false },
    { idLogro: 5, nombre: 'Meta cumplida', descripcion: 'Llegaste al 100 % de una meta de ahorro.', puntos: 80, desbloqueada: true },
    { idLogro: 6, nombre: 'Mes en verde', descripcion: 'Terminaste un mes sin pasarte de ningún presupuesto.', puntos: 60, desbloqueada: false },
  ];

  return {
    user,
    expenses,
    incomes,
    budgets,
    goals,
    categories,
    merchants,
    notifications,
    preferences: { alerta: true, logro: true, reto: true },
    participations,
    challenges,
    lessons,
    medals,
    progressDays: [1, 2, 3, 4].map((n) => ago(n)),
    nextId: id + 100,
  };
}
