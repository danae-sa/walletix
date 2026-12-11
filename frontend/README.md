# Walletix web

App en Angular 21 con Angular Material. Las instrucciones generales están en el [README principal](../README.md).

```bash
npm install
npm start        # http://localhost:4200, usa la API de http://localhost:8080
npm test         # pruebas con Vitest
npm run build    # build de producción
```

La URL de la API está en `src/environments/environment.development.ts` (local) y `src/environments/environment.ts` (producción). Si `apiUrl` está vacío, la app publicada funciona solo con el modo demo.

## Dónde está cada cosa

| Qué | Dónde |
| --- | --- |
| Login, registro y recuperación de contraseña | `pages/auth`, `core/auth.service.ts` |
| Token en cada llamada y cierre de sesión con 401 | `core/auth.interceptor.ts` |
| Rutas privadas y de administración | `core/auth.guard.ts`, `app.routes.ts` |
| Modo demo sin backend | `core/demo/` |
| CRUD genérico (tabla, orden, filtro, paginación, diálogos) | `shared/resource-page.*`, `shared/resource-form-dialog.*`, `pages/resources.ts` |
| Gráficos (línea, barras, dona) hechos con SVG | `shared/charts.ts` |
| Español e inglés (textos, números, fechas, moneda) | `core/i18n` |
| Tema claro y oscuro, paleta de colores | `material-theme.scss`, `_theme-colors.scss`, `styles.css` |
| Tipo de cambio y feriados (APIs externas) | `core/exchange-rate.service.ts`, `core/holidays.service.ts` |
