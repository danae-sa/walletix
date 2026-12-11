# Walletix

[![CI](https://github.com/danae-sa/walletix/actions/workflows/ci.yml/badge.svg)](https://github.com/danae-sa/walletix/actions/workflows/ci.yml)

Walletix es una app web de finanzas personales pensada para estudiantes y gente que recién empieza a manejar su propio dinero. Registras tus gastos e ingresos, le pones un tope mensual a cada categoría y la app te avisa cuando te acercas o te pasas. También detecta los gastos hormiga (compras menores a S/ 10) y tiene retos de ahorro y microlecciones con quiz.

Demo: **https://danae-sa.github.io/walletix/** (entra con "Explorar la demo", no necesitas cuenta)

![Panel principal](docs/capturas/panel.png)

## Qué se puede hacer

- Crear una cuenta e iniciar sesión. Si olvidas la contraseña, te llega un código de 6 dígitos al correo.
- Registrar gastos e ingresos con categoría, comercio, método de pago y fecha. El saldo se actualiza solo.
- Ver el panel con el saldo, lo que entró y salió en el mes, la evolución de los últimos seis meses y los gastos hormiga.
- Comparar meses (ingresos contra gastos) y descargar ese reporte en PDF.
- Ver en qué categorías se va el dinero con un gráfico de dona.
- Ponerle presupuesto a cada categoría. Al 80 % sale un aviso y al pasarte llega una notificación.
- Crear metas de ahorro y seguir su avance.
- Unirse a retos (por ejemplo "7 días sin delivery") o crear uno propio. Cada día cumplido da XP, se sube de nivel y se desbloquean medallas que se pueden compartir.
- Leer microlecciones de finanzas y responder su quiz. Algunas se desbloquean al aprobar la anterior.
- Usar la app en español o en inglés, en modo claro u oscuro, desde la computadora o el celular.
- Si tienes rol ADMIN, administrar usuarios y roles.

| Presupuestos | Retos y logros |
| --- | --- |
| ![Presupuestos](docs/capturas/presupuestos.png) | ![Retos](docs/capturas/retos.png) |

| Comparativo mensual | Microlección con quiz |
| --- | --- |
| ![Comparativo](docs/capturas/comparativo.png) | ![Lección](docs/capturas/leccion.png) |

| Modo oscuro | Celular |
| --- | --- |
| ![Modo oscuro](docs/capturas/panel-oscuro.png) | <img src="docs/capturas/panel-movil.png" width="260" alt="Panel en el celular"> |

## Tecnologías

| Parte | Tecnologías |
| --- | --- |
| Backend (`backend/`) | Java 17, Spring Boot 4, Spring Security con JWT, Spring Data JPA, PostgreSQL, OpenPDF, Swagger (springdoc) |
| Frontend (`frontend/`) | Angular 21 con componentes standalone y signals, Angular Material 3, TypeScript |
| Base de datos (`base-de-datos/`) | PostgreSQL: 20 tablas y datos iniciales (categorías, comercios, retos, logros, lecciones) |
| Pruebas | JUnit 5, MockMvc y Cucumber (Gherkin) sobre H2 en el backend; Vitest en el frontend |
| Infraestructura | Docker, docker compose, GitHub Actions (pruebas y despliegue en GitHub Pages) |
| APIs externas | ExchangeRate-API (saldo en otras monedas), Nager.Date (próximos feriados en Perú), Brevo (correos) |

## Cómo está armado

```
Angular (GitHub Pages)  ──HTTP + JWT──▶  API Spring Boot  ──JPA──▶  PostgreSQL
        │                                     │
        └─ modo demo: responde en el          └─ Brevo para el correo de recuperación
           navegador, sin llamar a la API
```

El backend sigue la estructura de capas `controllers` → `servicesimplements` → `repositories` → `entities`, con DTOs para lo que entra y sale de la API. Cada endpoint revisa que el usuario solo pueda ver y cambiar sus propios datos. Los errores salen todos por un `GlobalExceptionHandler` y los mensajes están en español e inglés según el header `Accept-Language`.

En el frontend hay un servicio por recurso sobre una clase base de CRUD, un interceptor que agrega el token y cierra la sesión cuando la API responde 401, y guards para las rutas privadas y la de administración.

### Modo demo

La versión publicada en GitHub Pages no tiene backend detrás. Para que igual se pueda probar todo, agregué un modo demo: al entrar con "Explorar la demo", un interceptor de Angular contesta las llamadas a la API desde el navegador con datos de ejemplo (seis meses de movimientos de una estudiante). Lo que agregas, editas o borras se guarda en el `localStorage` hasta que cierras sesión. El código está en `frontend/src/app/core/demo/` y tiene sus propias pruebas.

### Seguridad

- Contraseñas cifradas con BCrypt y sesiones sin estado con JWT (HS512, 5 horas).
- El secreto del JWT, las credenciales de la base y los orígenes permitidos por CORS se leen de variables de entorno. En el repositorio solo hay valores para desarrollo local.
- CORS acepta solo los orígenes configurados (antes aceptaba cualquier `*.github.io`, que incluye páginas de cualquier persona).
- Control por rol (`USUARIO`, `ADMIN`) y por dueño del dato: un usuario no puede leer ni modificar registros de otro cambiando el id en la URL. Hay pruebas para esto en `SeguridadTests`.
- El código de recuperación vence en 15 minutos, sirve una vez y permite 5 intentos.
- El sistema no deja eliminar ni degradar al último ADMIN.

## Correr el proyecto en local

### Opción 1: con Docker

Necesitas Docker Desktop.

```bash
cp .env.example .env          # y pon un JWT_SECRET (openssl rand -base64 64)
docker compose up --build     # PostgreSQL + API en http://localhost:8080
```

Después, en otra terminal:

```bash
cd frontend
npm install
npm start                     # http://localhost:4200
```

### Opción 2: sin Docker

Necesitas PostgreSQL 14 o superior, JDK 17 y Node.js 20.19 o superior.

1. Crea una base vacía llamada `walletix` y ejecuta `base-de-datos/walletix.sql` sobre ella (`psql -U postgres -d walletix -f base-de-datos/walletix.sql`).
2. Levanta la API. Si tu usuario `postgres` no tiene la contraseña `postgres`, pásala en la variable `DB_PASSWORD`.

   ```bash
   cd backend
   ./mvnw spring-boot:run      # en Windows: mvnw spring-boot:run
   ```

3. Levanta el frontend con `npm install` y `npm start` dentro de `frontend/`.

Swagger queda en http://localhost:8080/swagger-ui/index.html. Para probar los endpoints protegidos, llama a `POST /login`, copia el `token` y pégalo en **Authorize**.

### Cuentas de prueba

| Rol | Correo | Contraseña |
| --- | --- | --- |
| ADMIN y USUARIO | admin@walletix.pe | Admin123 |
| USUARIO | demo@walletix.pe | Demo123 |

### Variables de entorno del backend

| Variable | Para qué | Valor en local |
| --- | --- | --- |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Conexión a PostgreSQL | `jdbc:postgresql://localhost:5432/walletix`, `postgres`, `postgres` |
| `JWT_SECRET` | Firma de los tokens (Base64, 64 bytes) | uno de desarrollo, en `application.properties` |
| `CORS_ALLOWED_ORIGINS` | Sitios que pueden llamar a la API, separados por comas | `http://localhost:4200` |
| `BREVO_API_KEY`, `MAIL_FROM` | Envío del código de recuperación | vacías: todo funciona menos ese correo |

## Pruebas

```bash
cd backend && ./mvnw test        # JUnit, MockMvc y Cucumber sobre H2 (no toca PostgreSQL)
cd frontend && npm test          # 132 pruebas con Vitest
```

Las pruebas del backend cubren cada módulo por integración, la seguridad (tokens alterados, roles, acceso a datos de otros usuarios, CORS) y ocho archivos `.feature` con los escenarios de aceptación de las historias de usuario. GitHub Actions corre las dos suites en cada push.

## Despliegue

- Frontend: cada push a `main` corre las pruebas, compila Angular y lo publica en GitHub Pages (`.github/workflows/deploy.yml`). Sin API configurada, la app publicada usa el modo demo.
- Backend: el `Dockerfile` de `backend/` sirve para Render, Railway o cualquier servicio que corra contenedores. Después de desplegarlo, pon su URL en `frontend/src/environments/environment.ts` (`apiUrl`) y agrega la URL de GitHub Pages en `CORS_ALLOWED_ORIGINS`.

## Estructura

```
walletix/
├── backend/            API REST (Spring Boot)
├── frontend/           App web (Angular)
├── base-de-datos/      Script de PostgreSQL con tablas y datos iniciales
├── docs/capturas/      Imágenes de este README
├── docker-compose.yml  PostgreSQL + API para desarrollo
└── .github/workflows/  CI y despliegue
```

## Autora

Flavia Dánae Sánchez Arribasplata, estudiante de Ingeniería de Sistemas de Información en la UPC (Lima, Perú).
GitHub: [@danae-sa](https://github.com/danae-sa)

## Licencia

MIT. Ver [LICENSE](LICENSE).
