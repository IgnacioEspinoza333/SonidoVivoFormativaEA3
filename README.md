# Sonido Vivo – Backend (Spring Boot)

Proyecto académico de **Desarrollo Fullstack II (DSY1104)**. API REST de una tienda de instrumentos musicales: gestiona productos, clientes y ventas, con autenticación JWT y roles `USER` y `ADMIN`.

## Enlaces del proyecto

| Recurso | Enlace |
|---|---|
| Repositorio del frontend (React) | `PEGAR_AQUI_LINK_GITHUB_FRONTEND` |
| Repositorio del backend (este) | `PEGAR_AQUI_LINK_GITHUB_BACKEND` |
| Tablero de planificación (Trello) | `PEGAR_AQUI_LINK_TRELLO` |

**Integrantes:** `NOMBRE 1`, `NOMBRE 2`, `NOMBRE 3`

## Tecnologías

- Java 17 y Spring Boot 3.2.5
- Spring Data JPA (Hibernate) y MySQL
- Flyway (migraciones de la base de datos)
- Spring Security con JWT (jjwt) y contraseñas con BCrypt
- Swagger / OpenAPI (springdoc)
- Pruebas: JUnit 5, Mockito y MockMvc

## Requisitos

- **JDK 17** o superior
- **XAMPP** con MySQL encendido (puerto 3306, usuario `root` sin contraseña)
- Conexión a internet la primera vez (Maven descarga las dependencias)

No hace falta instalar Maven: el proyecto incluye `mvnw`.

## Cómo ejecutar el backend

1. Abre XAMPP y pulsa **Start** en MySQL.
2. En una terminal, dentro de la carpeta del proyecto (donde está `pom.xml`):

   ```
   .\mvnw.cmd spring-boot:run
   ```

   En Linux o Mac: `./mvnw spring-boot:run`

3. Espera la línea `Started TiendaApplication in ... seconds`. El backend queda en `http://localhost:8081`.
4. Deja esa terminal abierta: si la cierras, el backend se apaga.

La base `tienda_sonido_vivo` se crea sola. Al arrancar, Flyway crea las tablas (`cliente`, `producto`, `venta`, `usuario`) y carga el catálogo de 12 productos; luego la aplicación crea los usuarios de prueba si no existen.

> El mensaje `Using generated security password` de la consola es normal: es el usuario por defecto de Spring Security. No se usa, porque el login funciona con JWT.

## Base de datos

### Opción A: Flyway (por defecto)

No hay que hacer nada. Las migraciones están en `src/main/resources/db/migration`:

| Script | Qué hace |
|---|---|
| `V1__Inicializar_bd.sql` | Crea las tablas `cliente`, `producto` y `venta` |
| `V2__Crear_usuarios.sql` | Crea la tabla `usuario` |
| `V3__Ampliar_usuarios.sql` | Agrega los datos personales del usuario |
| `V4__Cargar_productos.sql` | Carga los 12 productos iniciales |
| `V5__Agregar_entrega_a_venta.sql` | Agrega tipo de entrega, región y dirección a la venta |

### Opción B: script SQL manual

El archivo `database/tienda_sonido_vivo.sql` crea el esquema completo, los 12 productos y los 2 usuarios de prueba (con contraseña BCrypt).

1. En `src/main/resources/application.properties` cambia `spring.flyway.enabled=true` por `false`.
2. Ejecuta el script:

   ```
   mysql -u root < database/tienda_sonido_vivo.sql
   ```

   (o impórtalo desde phpMyAdmin, pestaña **Importar**).
3. Arranca el backend normalmente.

> No mezcles las dos opciones sobre la misma base de datos: las migraciones de Flyway fallarían. Si cambias de opción, borra antes la base `tienda_sonido_vivo`.

## Swagger

Documentación y pruebas de los endpoints: **http://localhost:8081/swagger-ui/index.html**

Cómo probar los endpoints protegidos:

1. Abre `POST /api/auth/login` → **Try it out** y envía un usuario de prueba.
2. Copia el valor de `token` de la respuesta.
3. Pulsa **Authorize**, pega solo el token y confirma.
4. Ya puedes ejecutar los demás endpoints.

## Usuarios de prueba

El login pide **usuario, correo y contraseña**.

| Usuario | Correo | Contraseña | Rol |
|---|---|---|---|
| `admin` | `admin@duocuc.cl` | `admin123` | ADMIN |
| `cliente` | `cliente@gmail.com` | `cliente123` | USER |

## Autenticación y permisos

El login devuelve un token JWT (firmado con HS256, dura 10 horas) que incluye el rol del usuario. Se envía en cada petición con el encabezado `Authorization: Bearer <token>`.

**Renovación del token:** `POST /api/auth/refresh` recibe un token vigente y devuelve uno nuevo con la expiración reiniciada. El rol se vuelve a leer desde la base de datos. Si el token venció o es inválido responde 401.

| Operación | Sin token | USER | ADMIN |
|---|---|---|---|
| Login, registro y Swagger | Permitido | Permitido | Permitido |
| `POST /api/auth/refresh` | 401 | Permitido | Permitido |
| `GET /api/productos/**` (catálogo) | Permitido | Permitido | Permitido |
| `GET /api/clientes/**` y `GET /api/ventas/**` | 401 | 403 | Permitido |
| `POST /api/ventas/comprar` (compra) | Permitido | Permitido | Permitido |
| Otros `POST`, `PUT`, `DELETE` en `/api/**` | 401 | 403 | Permitido |

- **401:** no estás identificado (falta el token o es inválido).
- **403:** estás identificado, pero tu rol no tiene permiso.

La compra es pública: se puede pagar sin iniciar sesión. El comprador viaja en el cuerpo de la petición y queda guardado en la tabla `cliente` (si su RUT ya existía, se reutiliza ese cliente sin modificarlo).

## Endpoints

| Recurso | Ruta base |
|---|---|
| Autenticación | `/api/auth` |
| Productos | `/api/productos` |
| Clientes | `/api/clientes` |
| Ventas | `/api/ventas` |

Cada recurso ofrece el CRUD completo:

| Operación | Método y ruta | Respuesta |
|---|---|---|
| Listar todos | `GET /api/{recurso}` | 200 |
| Buscar por ID | `GET /api/{recurso}/{id}` | 200, o 404 si no existe |
| Crear | `POST /api/{recurso}` | 201 |
| Actualizar | `PUT /api/{recurso}/{id}` | 200, o 404 si no existe |
| Eliminar | `DELETE /api/{recurso}/{id}` | 204, o 404 si no existe |

Endpoints de autenticación: `POST /api/auth/login`, `POST /api/auth/register` y `POST /api/auth/refresh`. Endpoint de compra: `POST /api/ventas/comprar`.

## Validaciones y errores

| Código | Cuándo ocurre |
|---|---|
| 400 | Datos inválidos (campos vacíos, precio o stock negativo, RUT sin formato `12345678-9`, JSON mal formado). La respuesta indica el detalle de cada campo |
| 401 | Falta el token o es inválido |
| 403 | El rol del usuario no tiene permiso para esa operación |
| 404 | No existe el registro con ese ID |
| 409 | Usuario, correo o RUT ya registrado |

## Pruebas

```
.\mvnw.cmd test
```

| Prueba | Tipo | ¿Necesita MySQL? |
|---|---|---|
| `JwtUtilTest`, `VentaServiceTest` | Unitarias | No |
| `ApiIntegrationTest` | **Integración** (11 pruebas) | Sí |
| `TiendaApplicationTests` | Carga del contexto | Sí |

`ApiIntegrationTest` levanta toda la aplicación contra MySQL y comprueba el login, el JWT, la renovación del token, los permisos por rol (401, 403 y 200) y el CRUD completo de productos. Para ejecutar solo esa prueba:

```
.\mvnw.cmd test -Dtest=ApiIntegrationTest
```

## Configuración (variables de entorno)

Todas son opcionales: sin ellas el proyecto funciona en local con XAMPP.

| Variable | Para qué | Por defecto |
|---|---|---|
| `DB_USER` | Usuario de MySQL | `root` |
| `DB_PASSWORD` | Contraseña de MySQL | vacía |
| `JWT_SECRET` | Clave para firmar los tokens (mínimo 32 caracteres) | Clave de desarrollo |

En un entorno real hay que definir `JWT_SECRET`.

## Estructura del proyecto

```
src/main/java/sonidoVivo/tienda/
├── config/       Configuración (seguridad, CORS, Swagger, usuarios iniciales)
├── controller/   Endpoints REST (@RestController)
├── dto/          Objetos de entrada y salida (login, registro, compra)
├── entity/       Entidades JPA (Producto, Cliente, Venta, Usuario)
├── exception/    Manejo global de errores
├── repository/   Repositorios (extienden JpaRepository)
├── security/     JWT (generación, validación y filtro)
└── service/      Lógica de negocio (@Service)
src/main/resources/db/migration/   Migraciones de Flyway
database/                          Script SQL completo (alternativa a Flyway)
```

## Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---|---|---|
| `Communications link failure` al arrancar | MySQL apagado | Iniciar MySQL en XAMPP |
| `Port 8081 was already in use` | Otra copia del backend abierta | Cerrarla, o cambiar `server.port` |
| `Schema-validation` o error de Flyway | Base de datos creada con otro método | Borrar la base `tienda_sonido_vivo` y arrancar de nuevo |
| Swagger no abre | El backend no está corriendo | Ejecutar `.\mvnw.cmd spring-boot:run` y esperar `Started TiendaApplication` |
| 401 en Swagger | Falta el token | Hacer login y pulsar **Authorize** |
| 403 en Swagger | El token es de `cliente` | Hacer login con `admin` |
