import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ChallengeSummary, Expense, QuizResult, User } from '../models';
import { demoInterceptor, endDemo, isDemo, startDemo } from './demo';

describe('demo mode', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  const api = environment.apiUrl;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([demoInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    endDemo();
    httpMock.verify();
  });

  it('does nothing while the demo is off: the request goes to the API', () => {
    expect(isDemo()).toBe(false);
    http.get(`${api}/gastos`).subscribe();
    httpMock.expectOne(`${api}/gastos`).flush([]);
  });

  it('answers in the browser while the demo is on', async () => {
    startDemo();
    const user = await firstValueFrom(http.get<User>(`${api}/usuarios/yo`));
    expect(user.correoUsuario).toBe('demo@walletix.pe');
    httpMock.expectNone(`${api}/usuarios/yo`);
  });

  it('never answers third-party services (they keep going to the internet)', () => {
    startDemo();
    http.get(environment.exchangeRatesUrl).subscribe();
    httpMock.expectOne(environment.exchangeRatesUrl).flush({});
  });

  it('a new expense lowers the balance and is listed', async () => {
    startDemo();
    const before = await firstValueFrom(http.get<User>(`${api}/usuarios/yo`));
    const today = new Date().toISOString().slice(0, 10);
    await firstValueFrom(
      http.post<Expense>(`${api}/gastos/web`, { idCategoria: 5, idComerciante: 10, descripcionGasto: 'Vitaminas', montoGasto: 20, fechaGasto: today, metodoPagoGasto: 'yape', fijoGasto: false }),
    );
    const after = await firstValueFrom(http.get<User>(`${api}/usuarios/yo`));
    const list = await firstValueFrom(http.get<Expense[]>(`${api}/gastos`));
    expect(after.saldoActualUsuario).toBeCloseTo(before.saldoActualUsuario - 20, 2);
    expect(list.some((e) => e.descripcionGasto === 'Vitaminas')).toBe(true);
  });

  it('warns when an expense goes over the budget of its category (US15)', async () => {
    startDemo();
    const today = new Date().toISOString().slice(0, 10);
    const saved = await firstValueFrom(
      http.post<Expense>(`${api}/gastos/web`, { idCategoria: 1, idComerciante: 1, descripcionGasto: 'Cena', montoGasto: 90, fechaGasto: today, metodoPagoGasto: 'tarjeta', fijoGasto: false }),
    );
    expect(saved.alertaPresupuesto).toContain('Superaste tu presupuesto de Comida');
  });

  it('grades the quiz and unlocks the next lesson when it is approved', async () => {
    startDemo();
    const result = await firstValueFrom(http.post<QuizResult>(`${api}/aprende/2/quiz`, { respuestas: { 3: 'C', 4: 'B' } }));
    expect(result.aprobado).toBe(true);
    expect(result.puntosGanados).toBe(25);
    const lessons = await firstValueFrom(http.get<{ idMicroleccion: number; bloqueado: boolean }[]>(`${api}/aprende`));
    expect(lessons.find((l) => l.idMicroleccion === 3)?.bloqueado).toBe(false);
  });

  it('registers the progress of a challenge only once a day', async () => {
    startDemo();
    const summary = await firstValueFrom(http.get<ChallengeSummary>(`${api}/retos/resumen`));
    const id = summary.activos[0].idUsuarioDesafio;
    await firstValueFrom(http.post(`${api}/retos/participaciones/${id}/progreso`, null));
    await expect(firstValueFrom(http.post(`${api}/retos/participaciones/${id}/progreso`, null))).rejects.toMatchObject({ status: 409 });
  });

  it('keeps the changes after a reload and forgets them when the demo ends', async () => {
    startDemo();
    await firstValueFrom(http.put(`${api}/usuarios/actualiza`, { nombreUsuario: 'Otra Persona' }, { responseType: 'text' }));
    expect(localStorage.getItem('walletix_demo_data')).toContain('Otra Persona');
    endDemo();
    expect(localStorage.getItem('walletix_demo_data')).toBeNull();
    expect(isDemo()).toBe(false);
  });
});
