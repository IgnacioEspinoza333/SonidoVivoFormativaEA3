# Sonido Vivo – Sistema de gestión de tienda

Proyecto académico (Desarrollo Fullstack II). Aplicación web para gestionar productos, clientes y ventas de una tienda de instrumentos musicales.

- **Backend:** Spring Boot 3 + Spring Data JPA + MySQL + Flyway (carpeta `tienda`)
- **Seguridad:** autenticación con JWT y roles `USER` y `ADMIN` (Spring Security)
- **Documentación de la API:** Swagger / OpenAPI
- **Frontend:** React con Axios (carpeta `frontend`)

## Requisitos
- Java 17
- XAMPP con MySQL encendido (puerto 3306, usuario `root` sin contraseña)
- Node.js (para el frontend)

## Cómo ejecutar el backend
1. Enciende MySQL desde XAMPP. La base `tienda_sonido_vivo` se crea sola.
2. Desde la carpeta `tienda`:
   ```
   .\mvnw.cmd spring-boot:run
   ```
   (en Linux o Mac: `./mvnw spring-boot:run`)
3. El backend queda en `http://localhost:8081`.

Al arrancar, Flyway crea las tablas (`cliente`, `producto`, `venta`, `usuario`) y la aplicación crea los usuarios de prueba si no existen.

## Swagger
Documentación y pruebas de los endpoints: `http://localhost:8081/swagger-ui/index.html`

Cómo probar con autenticación:
1. Abre `POST /api/auth/login` → Try it out y envía un usuario de prueba.
2. Copia el valor de `token` de la respuesta.
3. Presiona el botón **Authorize**, pega solo el token y confirma.
4. Ya puedes ejecutar los demás endpoints.

## Usuarios de prueba
El login pide **usuario, correo y contraseña**.

| Usuario | Correo | Contraseña | Rol |
|---|---|---|---|
| `admin` | `admin@duocuc.cl` | `admin123` | ADMIN |
| `cliente` | `cliente@gmail.com` | `cliente123` | USER |

Las contraseñas se guardan encriptadas con BCrypt.

## Autenticación y permisos
El login (`POST /api/auth/login`) devuelve un token JWT que incluye el rol del usuario. El token se envía en el encabezado `Authorization: Bearer <token>`.

| Operación | Sin token | USER | ADMIN |
|---|---|---|---|
| Login, registro y Swagger | Permitido | Permitido | Permitido |
| `GET /api/productos/**` (catálogo) | Permitido | Permitido | Permitido |
| `GET /api/clientes/**` y `GET /api/ventas/**` | 401 | 403 | Permitido |
| `POST /api/ventas/comprar` (compra) | Permitido | Permitido | Permitido |
| Otros `POST`, `PUT`, `DELETE` en `/api/**` | 401 | 403 | Permitido |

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

## Validaciones y errores
| Código | Cuándo ocurre |
|---|---|
| 400 | Datos inválidos (campos vacíos, precio o stock negativo, RUT sin formato `12345678-9`, JSON mal formado). La respuesta indica el detalle de cada campo |
| 401 | Falta el token o es inválido |
| 403 | El rol del usuario no tiene permiso para esa operación |
| 404 | No existe el registro con ese ID |
| 409 | RUT o correo de cliente ya registrado |

## Estructura del backend
```
tienda/src/main/java/sonidoVivo/tienda/
├── config/       Configuración (seguridad, CORS, Swagger, usuarios iniciales)
├── controller/   Endpoints REST (@RestController)
├── entity/       Entidades JPA (Producto, Cliente, Venta, Usuario)
├── exception/    Manejo global de errores
├── repository/   Repositorios (extienden JpaRepository)
├── security/     JWT (generación, validación y filtro)
└── service/      Lógica de negocio (@Service)
```
## Configuración (variables de entorno)
Todas son opcionales: sin ellas el proyecto funciona en local con XAMPP.

| Variable | Dónde | Para qué | Por defecto |
|---|---|---|---|
| `DB_USER` | Backend | Usuario de MySQL | `root` |
| `DB_PASSWORD` | Backend | Contraseña de MySQL | vacía |
| `JWT_SECRET` | Backend | Clave para firmar los tokens (mínimo 32 caracteres) | Clave de desarrollo |
| `VITE_API_URL` | Frontend | URL de la API | `http://localhost:8081/api` |

En un entorno real hay que definir `JWT_SECRET`. Para el frontend, copia `frontend/.env.example` como `frontend/.env`.

## Frontend (React + Vite)
Aplicación web en `frontend/` que consume la API con **Axios**.

Cómo ejecutarlo (con el backend ya corriendo):
```
cd frontend
npm install
npm run dev
```
Se abre en `http://localhost:5173`.

Pantallas:
| Ruta | Pantalla | Quién puede entrar |
|---|---|---|
| `/` | Inicio | Todos |
| `/productos` | Catálogo con filtros y búsqueda | Todos |
| `/producto/:id` | Detalle del producto | Todos |
| `/carrito` | Carrito y pago (compra sin necesidad de cuenta) | Todos |
| `/login` | Inicio de sesión | Todos |
| `/registro` | Registro de usuario | Todos |
| `/perfil` | Perfil del usuario | Con sesión iniciada |
| `/panel` | Administración de productos (crear, editar, eliminar) | Solo ADMIN |

Cómo está organizado (`frontend/src/`):
```
components/   Atomic design: atoms, molecules y organisms
pages/        Una página por ruta
context/      Estado global: Auth, Products, Cart, Favorites y Theme
services/     api.js (Axios), authService.js, productService.js, ventaService.js
routes/       ProtectedRoute: protege rutas por sesión y por rol
hooks/        useForm (validación de formularios)
utils/        Validadores y funciones auxiliares
data/         Textos y opciones fijas (y catálogo de prueba para los tests)
```

El catálogo, el login, el registro y las compras usan la API. El token JWT y los datos de la sesión se guardan en `localStorage` y se envían en cada petición (`Authorization: Bearer <token>`). El rol solo se usa para mostrar u ocultar opciones: los permisos reales los valida el backend.

## Pruebas
- **Frontend:** `cd frontend` y `npm test -- --run`.
- **Backend:** `cd tienda` y `./mvnw test` (en Windows `.\mvnw.cmd test`). `VentaServiceTest` y `JwtUtilTest` no necesitan MySQL; `TiendaApplicationTests` sí.