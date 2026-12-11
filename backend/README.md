# Walletix API

API REST de Walletix en Spring Boot. Las instrucciones para correrla, las variables de entorno y las cuentas de prueba están en el [README principal](../README.md).

```bash
./mvnw spring-boot:run   # http://localhost:8080 (Swagger en /swagger-ui/index.html)
./mvnw test              # pruebas sobre H2, no necesitan PostgreSQL
```

Paquetes en `src/main/java/pe/edu/upc/walletix`:

| Paquete | Qué hay |
| --- | --- |
| `controllers` | Endpoints REST |
| `servicesimplements` | Reglas de negocio: saldo, alertas de presupuesto, retos, niveles, reportes |
| `repositories` | Consultas JPA y JPQL |
| `entities`, `dtos` | Tablas y objetos que entran y salen de la API |
| `securities` | JWT, filtro de autenticación, CORS, configuración de Swagger |
| `i18n`, `exceptions` | Mensajes en español e inglés y manejo de errores |
