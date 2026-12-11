import { HttpErrorResponse, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { delay, Observable, of, throwError } from 'rxjs';
import { apiPath, isApiRequest } from '../api';
import { Participation } from '../models';
import { createDemoState, DEMO_USER_ID, DemoState, isoDate } from './demo-data';

// Demo mode: the whole app works in the browser with sample data, without the API.
// It is what the published version (GitHub Pages) uses, so anyone can try Walletix with one click.
// The changes are kept in localStorage until the person leaves the demo.

const FLAG_KEY = 'walletix_demo';
const DATA_KEY = 'walletix_demo_data';

function b64url(value: object): string {
  return btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// A token with the same shape as the real one (the app only reads email, roles and expiration)
export function demoToken(): string {
  const payload = { sub: 'demo@walletix.pe', roles: 'USUARIO', exp: Math.floor(Date.now() / 1000) + 7 * 24 * 3600 };
  return `${b64url({ alg: 'none' })}.${b64url(payload)}.demo`;
}

export function isDemo(): boolean {
  try {
    return localStorage.getItem(FLAG_KEY) === '1';
  } catch {
    return false;
  }
}

export function startDemo(): void {
  try {
    localStorage.setItem(FLAG_KEY, '1');
    localStorage.removeItem(DATA_KEY);
  } catch {
    // Without storage the demo still works until the page is reloaded
  }
  state = createDemoState();
}

export function endDemo(): void {
  try {
    localStorage.removeItem(FLAG_KEY);
    localStorage.removeItem(DATA_KEY);
  } catch {
    // nothing to clean
  }
  state = null;
}

let state: DemoState | null = null;

function data(): DemoState {
  if (state) return state;
  try {
    const saved = localStorage.getItem(DATA_KEY);
    if (saved) state = JSON.parse(saved) as DemoState;
  } catch {
    state = null;
  }
  return (state ??= createDemoState());
}

function save(): void {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(state));
  } catch {
    // full or blocked storage: the data lives in memory
  }
}

// A copy, like a real response: the components must never hold (and mutate) the demo's own objects
const ok = <T>(body: T) => of(new HttpResponse({ status: 200, body: body === null ? body : structuredClone(body) }));
const fail = (status: number, message: string) =>
  throwError(() => new HttpErrorResponse({ status, error: message, statusText: 'Demo' }));

// The API answers some PUT/DELETE as text; HttpClient expects a string there
function reply(req: HttpRequest<unknown>, body: unknown): Observable<HttpResponse<unknown>> {
  if (req.responseType === 'text') return ok(typeof body === 'string' ? body : 'OK');
  return ok(body);
}

const money = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const round = (n: number) => Math.round(n * 100) / 100;

// ---- Generic CRUD: /gastos, /ingresos, /metas-ahorro, /presupuestos, /categorias, /comercios ----

type Crud = { list: keyof DemoState; id: string };
const CRUD: Record<string, Crud> = {
  gastos: { list: 'expenses', id: 'idGasto' },
  ingresos: { list: 'incomes', id: 'idIngreso' },
  'metas-ahorro': { list: 'goals', id: 'idMetaAhorro' },
  presupuestos: { list: 'budgets', id: 'idPresupuesto' },
  categorias: { list: 'categories', id: 'idCategoria' },
  comercios: { list: 'merchants', id: 'idComerciante' },
};

function budgetAlert(s: DemoState, expense: any): string | undefined {
  const [year, month] = String(expense.fechaGasto).split('-').map(Number);
  const budget = s.budgets.find((b) => b.idCategoria === expense.idCategoria && b.mes === month && b.anio === year);
  if (!budget) return undefined;
  const spent = s.expenses
    .filter((e) => e.idCategoria === expense.idCategoria && e.fechaGasto.startsWith(`${year}-${String(month).padStart(2, '0')}`))
    .reduce((sum, e) => sum + e.montoGasto, 0);
  if (spent <= budget.montoAsignado) return undefined;
  const name = s.categories.find((c) => c.idCategoria === expense.idCategoria)?.nombreCategoria ?? '';
  return `Superaste tu presupuesto de ${name}: llevas S/ ${money(spent)} de S/ ${money(budget.montoAsignado)}`;
}

function crud(req: HttpRequest<unknown>, s: DemoState, resource: string, rest: string[]): Observable<HttpResponse<unknown>> {
  const { list, id } = CRUD[resource];
  const items = s[list] as any[];
  const body = (req.body ?? {}) as any;

  if (req.method === 'GET' && rest.length === 0) return ok(items);
  if (req.method === 'GET' && rest.length === 1) {
    const found = items.find((i) => String(i[id]) === rest[0]);
    return found ? ok(found) : fail(404, 'No se encontró el registro');
  }
  if (req.method === 'POST' && rest[0] === 'web') {
    const item = { ...body, [id]: s.nextId++, idUsuario: DEMO_USER_ID };
    if (resource === 'categorias') item.predeterminadoCategoria = false;
    if (resource === 'comercios') item.predeterminadoComerciante = false;
    items.push(item);
    if (resource === 'gastos') {
      s.user.saldoActualUsuario = round(s.user.saldoActualUsuario - Number(item.montoGasto));
      const alert = budgetAlert(s, item);
      if (alert) {
        s.notifications.unshift({ idNotificacion: s.nextId++, idUsuario: DEMO_USER_ID, titulo: 'Presupuesto excedido', tipo: 'alerta', mensaje: alert, estadoNotificacion: false, fechaNotificacion: new Date().toISOString().slice(0, 19) });
        save();
        return ok({ ...item, alertaPresupuesto: alert });
      }
    }
    if (resource === 'ingresos') s.user.saldoActualUsuario = round(s.user.saldoActualUsuario + Number(item.monto));
    save();
    return ok(item);
  }
  if (req.method === 'PUT' && rest[0] === 'actualiza') {
    const index = items.findIndex((i) => i[id] === body[id]);
    if (index < 0) return fail(404, 'No se encontró el registro');
    if (resource === 'gastos') s.user.saldoActualUsuario = round(s.user.saldoActualUsuario + items[index].montoGasto - Number(body.montoGasto));
    if (resource === 'ingresos') s.user.saldoActualUsuario = round(s.user.saldoActualUsuario - items[index].monto + Number(body.monto));
    items[index] = { ...items[index], ...body };
    save();
    return reply(req, 'Registro actualizado');
  }
  if (req.method === 'DELETE' && rest.length === 1) {
    const index = items.findIndex((i) => String(i[id]) === rest[0]);
    if (index < 0) return fail(404, 'No se encontró el registro');
    if (resource === 'gastos') s.user.saldoActualUsuario = round(s.user.saldoActualUsuario + items[index].montoGasto);
    if (resource === 'ingresos') s.user.saldoActualUsuario = round(s.user.saldoActualUsuario - items[index].monto);
    items.splice(index, 1);
    save();
    return reply(req, 'Registro eliminado');
  }
  return fail(404, 'Ruta no disponible en la demo');
}

// ---- Challenges (/retos) ----

const LEVELS = [0, 100, 250, 500, 900, 1400, 2000];
const LEVEL_NAMES = ['principiante', 'aprendiz', 'constante', 'ahorrador', 'ahorrador_pro', 'experto', 'maestro'];

function streak(s: DemoState): number {
  const days = new Set(s.progressDays);
  let count = 0;
  const d = new Date();
  if (!days.has(isoDate(d))) d.setDate(d.getDate() - 1);
  while (days.has(isoDate(d))) {
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}

function summary(s: DemoState) {
  const xp = s.user.puntosGamificacionUsuario;
  let level = 0;
  while (level + 1 < LEVELS.length && xp >= LEVELS[level + 1]) level++;
  const done = s.participations.filter((p) => p.estadoDesafio === 'COMPLETADO');
  return {
    nivel: level + 1,
    nombreNivel: LEVEL_NAMES[level],
    xp,
    xpInicioNivel: LEVELS[level],
    xpSiguienteNivel: LEVELS[level + 1] ?? null,
    retosSuperados: done.length,
    retosTotales: s.participations.length,
    dineroBlindado: done.reduce((sum, p) => sum + p.montoObjetivo, 0),
    racha: streak(s),
    activos: s.participations.filter((p) => p.estadoDesafio === 'EN_PROGRESO'),
    historial: s.participations.filter((p) => p.estadoDesafio !== 'EN_PROGRESO'),
  };
}

function newParticipation(s: DemoState, c: { idDesafio: number; titulo: string; descripcion: string; tipo: string; montoObjetivo: number; puntosRecompensa: number; duracionDias: number }, official: boolean): Participation {
  const end = new Date();
  end.setDate(end.getDate() + c.duracionDias);
  return {
    idUsuarioDesafio: s.nextId++,
    idDesafio: c.idDesafio,
    titulo: c.titulo,
    descripcion: c.descripcion,
    tipo: c.tipo,
    oficial: official,
    diaActual: 0,
    duracionDias: c.duracionDias,
    porcentaje: 0,
    ahorroEstimado: 0,
    montoObjetivo: c.montoObjetivo,
    puntosRecompensa: c.puntosRecompensa,
    estadoDesafio: 'EN_PROGRESO',
    registradoHoy: false,
    fechaFin: isoDate(end),
    diasRestantes: c.duracionDias,
  };
}

function challenges(req: HttpRequest<unknown>, s: DemoState, rest: string[]): Observable<HttpResponse<unknown>> {
  const [first, second, third] = rest;
  if (req.method === 'GET' && first === 'resumen') return ok(summary(s));
  if (req.method === 'GET' && first === 'medallas') {
    return ok(s.medals.map((m) => ({ ...m, avanceActual: m.desbloqueada ? null : 1, avanceMeta: m.desbloqueada ? null : 3 })));
  }
  if (req.method === 'GET' && first === 'disponibles') {
    const joined = new Set(s.participations.filter((p) => p.estadoDesafio === 'EN_PROGRESO').map((p) => p.idDesafio));
    const today = new Date();
    return ok(
      s.challenges
        .filter((c) => !joined.has(c.idDesafio))
        .map((c) => {
          const end = new Date(today);
          end.setDate(end.getDate() + c.duracionDias);
          return { ...c, fechaInicio: isoDate(today), fechaFin: isoDate(end), edadMinima: 16, puedeUnirse: true, requisitosFaltantes: [] };
        }),
    );
  }
  if (req.method === 'POST' && second === 'unirme') {
    const c = s.challenges.find((x) => String(x.idDesafio) === first);
    if (!c) return fail(404, 'El reto no existe');
    const p = newParticipation(s, c, true);
    s.participations.unshift(p);
    c.participantes++;
    save();
    return ok(p);
  }
  if (req.method === 'POST' && first === 'personal') {
    const body = req.body as { tipo: string; titulo?: string | null; duracionDias: number; montoObjetivo: number };
    const p = newParticipation(
      s,
      { idDesafio: s.nextId++, titulo: body.titulo || 'Mi reto', descripcion: 'Reto personal', tipo: body.tipo, montoObjetivo: body.montoObjetivo, puntosRecompensa: 10 * body.duracionDias, duracionDias: body.duracionDias },
      false,
    );
    s.participations.unshift(p);
    save();
    return ok(p);
  }
  if (first === 'participaciones') {
    const p = s.participations.find((x) => String(x.idUsuarioDesafio) === second);
    if (!p) return fail(404, 'No participas en ese reto');
    if (req.method === 'PUT' && third === 'abandonar') {
      p.estadoDesafio = 'ABANDONADO';
      save();
      return ok(p);
    }
    if (req.method === 'POST' && third === 'progreso') {
      if (p.registradoHoy) return fail(409, 'Ya registraste el progreso de hoy');
      const today = isoDate(new Date());
      const firstToday = !s.progressDays.includes(today);
      const xp = firstToday ? 20 : 0;
      if (firstToday) s.progressDays.push(today);
      p.diaActual++;
      p.registradoHoy = true;
      p.diasRestantes = Math.max(0, p.duracionDias - p.diaActual);
      p.porcentaje = Math.round((p.diaActual / p.duracionDias) * 100);
      p.ahorroEstimado = Math.round((p.montoObjetivo * p.diaActual) / p.duracionDias);
      const completed = p.diaActual >= p.duracionDias;
      if (completed) p.estadoDesafio = 'COMPLETADO';
      s.user.puntosGamificacionUsuario += xp + (completed ? p.puntosRecompensa : 0);
      save();
      return ok({ xpGanado: xp, diaActual: p.diaActual, duracionDias: p.duracionDias, completado: completed, puntosRecompensa: p.puntosRecompensa, logrosDesbloqueados: [] });
    }
  }
  return fail(404, 'Ruta no disponible en la demo');
}

// ---- Learn (/aprende) ----

function learn(req: HttpRequest<unknown>, s: DemoState, rest: string[]): Observable<HttpResponse<unknown>> {
  const [first, second] = rest;
  const detail = (l: DemoState['lessons'][number]) => ({
    resumen: l.item,
    contenido: l.contenido,
    tituloQuiz: l.tituloQuiz,
    puntajeAprobatorio: 70,
    preguntas: l.preguntas.map(({ idPregunta, enunciado, opciones }) => ({ idPregunta, enunciado, opciones })),
  });

  if (req.method === 'GET' && !first) {
    const search = (req.params.get('buscar') ?? '').toLowerCase();
    const items = s.lessons
      .filter((l) => !search || `${l.item.titulo} ${l.item.descripcion} ${l.contenido}`.toLowerCase().includes(search))
      .map((l) => l.item);
    return ok(items);
  }
  if (req.method === 'GET' && first === 'tip-del-dia') {
    const tip = s.lessons.find((l) => l.item.tipo === 'tip');
    return ok(tip ? detail(tip) : null);
  }
  const lesson = s.lessons.find((l) => String(l.item.idMicroleccion) === first);
  if (!lesson) return fail(404, 'La lección no existe');
  if (req.method === 'GET' && !second) {
    return lesson.item.bloqueado ? fail(403, lesson.item.condicion ?? 'Lección bloqueada') : ok(detail(lesson));
  }
  if (req.method === 'PUT' && second === 'favorito') {
    lesson.item.favorito = !lesson.item.favorito;
    save();
    return ok({ idMicroleccion: lesson.item.idMicroleccion, favorito: lesson.item.favorito, totalFavoritos: s.lessons.filter((l) => l.item.favorito).length });
  }
  if (req.method === 'POST' && second === 'quiz') {
    const answers = ((req.body as { respuestas?: Record<string, string> })?.respuestas ?? {}) as Record<string, string>;
    const feedback = lesson.preguntas.map((q) => {
      const answer = answers[q.idPregunta] ?? '';
      return {
        idPregunta: q.idPregunta,
        enunciado: q.enunciado,
        respuestaUsuario: answer,
        respuestaCorrecta: q.correcta,
        textoCorrecto: q.opciones.find((o) => o.letra === q.correcta)?.texto ?? '',
        acerto: answer === q.correcta,
        explicacion: q.explicacion,
      };
    });
    const right = feedback.filter((f) => f.acerto).length;
    const score = Math.round((right / feedback.length) * 100);
    const passed = score >= 70;
    const firstTime = passed && !lesson.item.aprobado;
    if (passed) {
      lesson.item.aprobado = true;
      // Passing the 50/30/20 lesson unlocks the emergency fund one (US33)
      for (const l of s.lessons) if (l.item.bloqueado) { l.item.bloqueado = false; l.item.condicion = null; break; }
    }
    lesson.item.mejorPuntaje = Math.max(lesson.item.mejorPuntaje ?? 0, score);
    if (firstTime) s.user.puntosGamificacionUsuario += lesson.item.puntosRecompensa;
    save();
    return ok({ puntaje: score, correctas: right, total: feedback.length, puntajeAprobatorio: 70, aprobado: passed, primeraVezAprobado: firstTime, puntosGanados: firstTime ? lesson.item.puntosRecompensa : 0, logrosDesbloqueados: [], retroalimentacion: feedback });
  }
  return fail(404, 'Ruta no disponible en la demo');
}

// ---- Notifications (/notificaciones) ----

function notifications(req: HttpRequest<unknown>, s: DemoState, rest: string[]): Observable<HttpResponse<unknown>> {
  const [first, second] = rest;
  if (req.method === 'GET' && !first) return ok(s.notifications);
  if (first === 'preferencias') {
    if (req.method === 'PUT') {
      s.preferences = { ...s.preferences, ...(req.body as object) };
      save();
    }
    return ok(s.preferences);
  }
  if (req.method === 'PUT' && first === 'leer-todas') {
    const unread = s.notifications.filter((n) => !n.estadoNotificacion).length;
    s.notifications.forEach((n) => (n.estadoNotificacion = true));
    save();
    return ok({ marcadas: unread });
  }
  if (req.method === 'PUT' && second === 'leida') {
    const n = s.notifications.find((x) => String(x.idNotificacion) === first);
    if (!n) return fail(404, 'La notificación no existe');
    n.estadoNotificacion = req.params.get('leida') !== 'false';
    save();
    return ok(n);
  }
  if (req.method === 'DELETE' && first) {
    s.notifications = s.notifications.filter((x) => String(x.idNotificacion) !== first);
    save();
    return reply(req, 'Notificación eliminada');
  }
  return fail(404, 'Ruta no disponible en la demo');
}

// ---- Router of the demo ----

function handle(req: HttpRequest<unknown>): Observable<HttpResponse<unknown>> {
  const s = data();
  const [resource, ...rest] = apiPath(req.url).split('/').filter(Boolean);

  if (resource === 'login' && req.method === 'POST') return ok({ token: demoToken() });
  if (resource === 'usuarios') {
    if (req.method === 'GET' && rest[0] === 'yo') return ok(s.user);
    if (req.method === 'PUT' && rest[0] === 'actualiza') {
      const { contrasenaUsuario: _ignored, ...changes } = (req.body ?? {}) as Record<string, unknown>;
      s.user = { ...s.user, ...changes, idUsuario: DEMO_USER_ID };
      save();
      return reply(req, 'Datos actualizados');
    }
    if (req.method === 'PUT' && rest[0] === 'contrasena') return reply(req, 'Contraseña actualizada');
    if (req.method === 'DELETE') return reply(req, 'Cuenta eliminada');
  }
  if (resource in CRUD) return crud(req, s, resource, rest);
  if (resource === 'retos') return challenges(req, s, rest);
  if (resource === 'aprende') return learn(req, s, rest);
  if (resource === 'notificaciones') return notifications(req, s, rest);
  if (resource === 'reportes') return fail(503, 'El reporte en PDF lo genera la API. En la demo no está disponible.');
  return fail(404, 'Esta acción no está disponible en la demo');
}

// Goes before the auth interceptor: in demo mode the API calls never leave the browser
export const demoInterceptor: HttpInterceptorFn = (req, next) => {
  if (!isDemo() || !isApiRequest(req.url)) return next(req);
  return handle(req).pipe(delay(200));
};
