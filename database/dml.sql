USE autolote_db;

START TRANSACTION;

INSERT INTO tipos_traccion (codigo, configuracion, nombre)
VALUES
    ('4X2', '4X2', 'Dos ruedas motrices, eje sin especificar'),
    ('FWD', '4X2', 'Tracción delantera'),
    ('RWD', '4X2', 'Tracción trasera'),
    ('4X4', '4X4', 'Cuatro ruedas motrices, sistema sin especificar'),
    ('4WD_PART_TIME', '4X4', 'Tracción 4x4 conectable manualmente'),
    ('4WD_FULL_TIME', '4X4', 'Tracción 4x4 permanente'),
    ('4WD_AUTO', '4X4', 'Tracción 4x4 de acoplamiento automático'),
    ('AWD', '4X4', 'Tracción integral'),
    ('E_AWD', '4X4', 'Tracción integral con asistencia eléctrica'),
    ('6X2', '6X2', 'Seis posiciones de rueda, dos motrices'),
    ('6X4', '6X4', 'Seis posiciones de rueda, cuatro motrices'),
    ('6X6', '6X6', 'Seis posiciones de rueda, seis motrices'),
    ('8X2', '8X2', 'Ocho posiciones de rueda, dos motrices'),
    ('8X4', '8X4', 'Ocho posiciones de rueda, cuatro motrices'),
    ('8X6', '8X6', 'Ocho posiciones de rueda, seis motrices'),
    ('8X8', '8X8', 'Ocho posiciones de rueda, ocho motrices'),
    ('10X4', '10X4', 'Diez posiciones de rueda, cuatro motrices'),
    ('10X6', '10X6', 'Diez posiciones de rueda, seis motrices'),
    ('10X8', '10X8', 'Diez posiciones de rueda, ocho motrices'),
    ('10X10', '10X10', 'Diez posiciones de rueda, diez motrices')
ON DUPLICATE KEY UPDATE codigo = tipos_traccion.codigo;

INSERT INTO fichas_vehiculo (marca, modelo, anio, version, cilindraje_cc, traccion_codigo)
VALUES
    ('Toyota', 'Corolla', 2023, '1.8 FWD', 1800, 'FWD'),
    ('Hyundai', 'Tucson', 2022, '2.0 AWD', 2000, 'AWD')
ON DUPLICATE KEY UPDATE id = fichas_vehiculo.id;

INSERT INTO vehiculos (ficha_id, precio, disponibilidad, descripcion, color)
SELECT f.id, demo.precio, demo.disponibilidad, 'Vehículo de demostración', demo.color
FROM (
    SELECT 'Toyota' AS marca, 'Corolla' AS modelo, 2023 AS anio, '1.8 FWD' AS version,
           285000.00 AS precio, 'DISPONIBLE' AS disponibilidad, 'Rojo' AS color
    UNION ALL SELECT 'Toyota', 'Corolla', 2023, '1.8 FWD', 285000.00, 'DISPONIBLE', 'Gris'
    UNION ALL SELECT 'Hyundai', 'Tucson', 2022, '2.0 AWD', 395000.00, 'RESERVADO', 'Rojo'
) demo
JOIN fichas_vehiculo f ON f.marca = demo.marca AND f.modelo = demo.modelo
    AND f.anio = demo.anio AND f.version = demo.version
WHERE NOT EXISTS (
    SELECT 1 FROM vehiculos v
    WHERE v.ficha_id = f.id AND v.color = demo.color AND v.descripcion = 'Vehículo de demostración'
);

INSERT INTO clientes (nombre, apellido, correo, telefono, direccion)
SELECT 'María', 'Ejemplo', 'cliente@example.test', '+504 0000-0000', 'Tegucigalpa'
WHERE NOT EXISTS (
    SELECT 1 FROM clientes WHERE correo = 'cliente@example.test'
);

INSERT INTO consultas_clientes (cliente_id, vehiculo_id, tipo, mensaje)
SELECT c.id, v.id, 'PRUEBA_MANEJO', 'Solicitud de demostración'
FROM clientes c
CROSS JOIN vehiculos v
WHERE c.id = (SELECT MIN(id) FROM clientes WHERE correo = 'cliente@example.test')
  AND v.id = (
      SELECT MIN(vd.id) FROM vehiculos vd
      JOIN fichas_vehiculo f ON f.id = vd.ficha_id
      WHERE f.marca = 'Toyota' AND f.modelo = 'Corolla' AND f.anio = 2023
        AND f.version = '1.8 FWD' AND vd.color = 'Rojo' AND vd.descripcion = 'Vehículo de demostración'
  )
  AND NOT EXISTS (
      SELECT 1 FROM consultas_clientes q
      WHERE q.cliente_id = c.id AND q.vehiculo_id = v.id
        AND q.tipo = 'PRUEBA_MANEJO' AND q.mensaje = 'Solicitud de demostración'
  );

COMMIT;
