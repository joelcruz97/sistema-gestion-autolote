CREATE DATABASE IF NOT EXISTS autolote_db;
USE autolote_db;

CREATE TABLE IF NOT EXISTS usuarios (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    correo VARCHAR(150) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    rol ENUM('ADMIN', 'VENDEDOR') NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_usuarios_correo (correo),
    CONSTRAINT chk_usuarios_activo CHECK (activo IN (0, 1))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tipos_traccion (
    codigo VARCHAR(24) PRIMARY KEY,
    configuracion VARCHAR(12) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    INDEX idx_traccion_configuracion (configuracion)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS fichas_vehiculo (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    marca VARCHAR(80) NOT NULL,
    modelo VARCHAR(100) NOT NULL,
    anio SMALLINT UNSIGNED NOT NULL,
    version VARCHAR(100) NOT NULL,
    cilindraje_cc SMALLINT UNSIGNED,
    traccion_codigo VARCHAR(24),
    UNIQUE KEY uq_fichas_version (marca, modelo, anio, version),
    INDEX idx_fichas_modelo (modelo),
    INDEX idx_fichas_cilindraje (cilindraje_cc),
    INDEX idx_fichas_traccion (traccion_codigo),
    CONSTRAINT fk_fichas_traccion FOREIGN KEY (traccion_codigo) REFERENCES tipos_traccion (codigo),
    CONSTRAINT chk_fichas_cilindraje CHECK (cilindraje_cc > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS vehiculos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    ficha_id INT UNSIGNED NOT NULL,
    precio DECIMAL(12,2) NOT NULL CHECK (precio > 0),
    disponibilidad ENUM('DISPONIBLE', 'RESERVADO', 'VENDIDO') NOT NULL DEFAULT 'DISPONIBLE',
    descripcion TEXT,
    imagen_url VARCHAR(500),
    color VARCHAR(40),
    vin VARCHAR(17) CHARACTER SET ascii COLLATE ascii_general_ci,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_vehiculos_ficha (ficha_id),
    INDEX (precio),
    INDEX (disponibilidad),
    INDEX idx_vehiculos_color (color),
    UNIQUE KEY uq_vehiculos_vin (vin),
    CONSTRAINT fk_vehiculos_ficha FOREIGN KEY (ficha_id) REFERENCES fichas_vehiculo (id),
    CONSTRAINT chk_vehiculos_vin CHECK (REGEXP_LIKE(vin, '^[A-HJ-NPR-Z0-9]{17}$', 'i'))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS clientes (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    correo VARCHAR(150) NOT NULL,
    telefono VARCHAR(30) NOT NULL,
    direccion VARCHAR(255),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_clientes_correo (correo)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS consultas_clientes (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    cliente_id INT UNSIGNED NOT NULL,
    vehiculo_id INT UNSIGNED,
    tipo ENUM('CONSULTA', 'PRUEBA_MANEJO') NOT NULL,
    mensaje TEXT NOT NULL,
    fecha_solicitud DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado ENUM('PENDIENTE', 'ATENDIDA', 'CANCELADA') NOT NULL DEFAULT 'PENDIENTE',
    INDEX idx_consultas_cliente_fecha (cliente_id, fecha_solicitud),
    INDEX idx_consultas_vehiculo (vehiculo_id),
    INDEX idx_consultas_estado_fecha (estado, fecha_solicitud),
    CONSTRAINT fk_consultas_cliente FOREIGN KEY (cliente_id) REFERENCES clientes (id),
    CONSTRAINT fk_consultas_vehiculo FOREIGN KEY (vehiculo_id) REFERENCES vehiculos (id),
    CONSTRAINT chk_consultas_prueba_vehiculo CHECK (tipo <> 'PRUEBA_MANEJO' OR vehiculo_id IS NOT NULL)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ventas (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    fecha_venta DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    vehiculo_id INT UNSIGNED NOT NULL,
    cliente_id INT UNSIGNED NOT NULL,
    vendedor_id INT UNSIGNED NOT NULL,
    precio_venta DECIMAL(12,2) NOT NULL,
    impuestos DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    precio_total DECIMAL(12,2) GENERATED ALWAYS AS (precio_venta + impuestos) STORED,
    UNIQUE KEY uq_ventas_vehiculo (vehiculo_id),
    INDEX idx_ventas_cliente_fecha (cliente_id, fecha_venta),
    INDEX idx_ventas_vendedor_fecha (vendedor_id, fecha_venta),
    INDEX idx_ventas_fecha (fecha_venta),
    CONSTRAINT fk_ventas_vehiculo FOREIGN KEY (vehiculo_id) REFERENCES vehiculos (id),
    CONSTRAINT fk_ventas_cliente FOREIGN KEY (cliente_id) REFERENCES clientes (id),
    CONSTRAINT fk_ventas_vendedor FOREIGN KEY (vendedor_id) REFERENCES usuarios (id),
    CONSTRAINT chk_ventas_precio CHECK (precio_venta > 0),
    CONSTRAINT chk_ventas_impuestos CHECK (impuestos >= 0),
    CONSTRAINT chk_ventas_total CHECK (precio_venta + impuestos <= 9999999999.99)
) ENGINE=InnoDB;
