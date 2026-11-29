-- =====================================================================
-- Sonido Vivo - Script completo de base de datos (MySQL / MariaDB)
-- Crea el esquema y lo puebla: 12 productos + 2 usuarios de prueba.
--
-- USO MANUAL (sin Flyway):
--   1. En application.properties poner:  spring.flyway.enabled=false
--   2. mysql -u root < database/tienda_sonido_vivo.sql
--   3. Arrancar el backend (ddl-auto=validate comprueba que coincida)
--
-- Usuarios (contraseñas encriptadas con BCrypt):
--   admin   / admin@duocuc.cl     / admin123    -> ADMIN
--   cliente / cliente@gmail.com   / cliente123  -> USER
--
-- OJO: si se usa Flyway (por defecto) NO hace falta este script.
--      No mezclar ambos sobre la misma base de datos.
-- =====================================================================
DROP DATABASE IF EXISTS tienda_sonido_vivo;
CREATE DATABASE tienda_sonido_vivo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE tienda_sonido_vivo;

CREATE TABLE cliente (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    apellido VARCHAR(255) NOT NULL,
    rut VARCHAR(255) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    telefono VARCHAR(255),
    direccion VARCHAR(255)
);

CREATE TABLE producto (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    categoria VARCHAR(255),
    marca VARCHAR(255),
    precio INT NOT NULL,
    stock INT NOT NULL,
    descripcion VARCHAR(500),
    imagen VARCHAR(255)
);

CREATE TABLE venta (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    cliente_id BIGINT NOT NULL,
    producto_id BIGINT NOT NULL,
    cantidad INT NOT NULL,
    total INT NOT NULL,
    forma_pago VARCHAR(255),
    tipo_entrega VARCHAR(255),
    fecha DATETIME,
    region VARCHAR(255),
    direccion VARCHAR(255)
);

CREATE TABLE usuario (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    rol VARCHAR(255) NOT NULL,
    nombre VARCHAR(255),
    apellido VARCHAR(255),
    rut VARCHAR(255) UNIQUE,
    email VARCHAR(255) UNIQUE,
    fecha_nacimiento DATE,
    instrumento VARCHAR(255),
    nivel VARCHAR(255)
);

-- Productos (catálogo inicial)
INSERT INTO producto (id, nombre, categoria, marca, precio, stock, descripcion, imagen) VALUES
(1, 'Guitarra Eléctrica Stratocaster HSS', 'Guitarras', 'Fender', 349990, 5, 'Cuerpo en tilo, mástil de arce y pastillas HSS. Ideal para rock y blues.', '/img/guitarra2.jfif'),
(2, 'Guitarra Acústica Dreadnought', 'Guitarras', 'Yamaha', 189990, 8, 'Tapa de abeto macizo y aros de caoba. Sonido cálido y proyección amplia.', '/img/guitarras.jpg'),
(3, 'Bajo Eléctrico Jazz Bass 4 Cuerdas', 'Bajos', 'Fender', 299990, 4, 'Doble pastilla single coil, mástil delgado y gran versatilidad tonal.', '/img/guitarra1.jpg'),
(4, 'Piano Digital 88 Teclas Contrapesadas', 'Teclados', 'Roland', 459990, 3, 'Acción de martillo realista, sonidos de piano de concierto y pedal de sustain.', '/img/teclados.jpg'),
(5, 'Teclado Arranger 61 Teclas', 'Teclados', 'Casio', 259990, 6, 'Cientos de voces y ritmos preprogramados, ideal para práctica y presentaciones.', '/img/piano1.jfif'),
(6, 'Controlador MIDI 49 Teclas', 'Teclados', 'Akai', 129990, 7, 'Pads sensibles a la velocidad y knobs asignables, perfecto para producción musical.', '/img/piano2.2.jfif'),
(7, 'Batería Acústica 5 Piezas', 'Baterías', 'Pearl', 549990, 2, 'Set completo con platillos, herrajes y banco. Cáscaras de álamo para gran resonancia.', '/img/bateria1.jfif'),
(8, 'Batería Electrónica Compacta', 'Baterías', 'Alesis', 389990, 4, 'Módulo con más de 100 sonidos, ideal para práctica silenciosa con audífonos.', '/img/bateria2.jfif'),
(9, 'Set de Platillos 3 Piezas', 'Baterías', 'Zildjian', 99990, 9, 'Hi-hat, crash y ride en aleación de bronce B8 para un sonido brillante.', '/img/platos.jfif'),
(10, 'Amplificador de Guitarra 40W', 'Audio', 'Marshall', 149990, 6, 'Canales limpio y distorsión, reverb integrado y salida de auriculares.', '/img/caja1.1.jfif'),
(11, 'Micrófono de Estudio Condensador', 'Audio', 'Audio-Technica', 79990, 10, 'Patrón cardioide, ideal para grabación vocal y de instrumentos acústicos.', '/img/micro2.jfif'),
(12, 'Pedal Multiefectos', 'Audio', 'Boss', 119990, 5, 'Más de 50 efectos, looper integrado y afinador cromático incorporado.', '/img/pedal.jfif');

-- Usuarios de prueba (hash BCrypt, compatible con BCryptPasswordEncoder de Spring)
INSERT INTO usuario (username, password, rol, nombre, apellido, rut, email, instrumento, nivel) VALUES
('admin',   '$2a$10$0bBIsbKCGSbDtI8WTrJ7g.XT/oiOcHBtKjaHnhFCnLzf47t1xyodS', 'ADMIN', 'Administrador', 'Sonido Vivo', '11111111-1', 'admin@duocuc.cl',   'Guitarra',        'Profesional'),
('cliente', '$2a$10$2rQ/qzCeg4NrLBtLdJCmNuJDIQc8QET.xBzzDDTg6A5TScIZEvgt.', 'USER',  'Cliente',       'Demo',        '22222222-2', 'cliente@gmail.com', 'Teclado / Piano', 'Intermedio');