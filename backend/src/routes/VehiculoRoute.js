const express = require('express');
const pool = require('../config/bd');
const authMiddleware = require('../middleware/AuthMiddleware');

const router = express.Router();
const estados = ['DISPONIBLE', 'RESERVADO', 'VENDIDO'];
const importeValido = valor => (typeof valor === 'string' || typeof valor === 'number') && /^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/.test(String(valor));

function enteroPositivo(valor) {
    return (typeof valor === 'string' || typeof valor === 'number') &&
        /^[1-9]\d*$/.test(String(valor));
}

function enteroValido(valor, maximo) {
    return enteroPositivo(valor) && Number(valor) <= maximo;
}

function textoValido(valor, maximo, obligatorio = false) {
    if (valor == null) return !obligatorio;
    return typeof valor === 'string' && valor.trim().length <= maximo &&
        (!obligatorio || valor.trim().length > 0);
}

function validarVehiculo(body) {
    const { ficha_id, precio, disponibilidad, descripcion, imagen_url, color, vin } = body || {};
    if (!enteroPositivo(ficha_id) || !importeValido(precio) || Number(precio) <= 0 ||
        !estados.includes(disponibilidad) || !textoValido(descripcion, 4000) ||
        !textoValido(imagen_url, 500) || !textoValido(color, 40) || !textoValido(vin, 17)) {
        return null;
    }
    const vinNormalizado = vin?.trim().toUpperCase() || null;
    if (vinNormalizado && !/^[A-HJ-NPR-Z0-9]{17}$/.test(vinNormalizado)) return null;
    const imagen = imagen_url?.trim() || null;
    if (imagen) {
        try {
            if (!['http:', 'https:'].includes(new URL(imagen).protocol)) return null;
        } catch {
            return null;
        }
    }
    return [String(ficha_id), precio, disponibilidad, descripcion?.trim() || null,
        imagen, color?.trim() || null, vinNormalizado];
}

router.get('/fichas-vehiculo', (req, res) => {
    const sql = 'SELECT id, marca, modelo, anio, version FROM fichas_vehiculo ORDER BY marca, modelo, anio DESC, version';
    pool.query(sql, (err, results) => {
        if (err) return errorConsulta(res, err);
        res.status(200).json({ status: 200, message: 'Success', data: results });
    });
});

router.get('/tipos-traccion', (req, res) => {
    const sql = 'SELECT codigo, configuracion, nombre FROM tipos_traccion ORDER BY configuracion, codigo';
    pool.query(sql, (err, results) => {
        if (err) return errorConsulta(res, err);
        res.status(200).json({ status: 200, message: 'Success', data: results });
    });
});

router.post('/fichas-vehiculo', authMiddleware, (req, res) => {
    const { marca, modelo, anio, version, cilindraje_cc, traccion_codigo } = req.body || {};
    if (!textoValido(marca, 80, true) || !textoValido(modelo, 100, true) ||
        !textoValido(version, 100, true) || !enteroValido(anio, new Date().getFullYear() + 1) ||
        Number(anio) < 1886 || (cilindraje_cc != null && !enteroValido(cilindraje_cc, 65535)) ||
        !textoValido(traccion_codigo, 24)) {
        return res.status(400).json({ status: 400, message: 'Revisa los datos de la ficha.' });
    }

    const ficha = { marca: marca.trim(), modelo: modelo.trim(), anio: Number(anio), version: version.trim() };
    const sql = 'INSERT INTO fichas_vehiculo (marca, modelo, anio, version, cilindraje_cc, traccion_codigo) VALUES (?, ?, ?, ?, ?, ?)';
    const valores = [ficha.marca, ficha.modelo, ficha.anio, ficha.version,
        cilindraje_cc == null ? null : Number(cilindraje_cc), traccion_codigo?.trim() || null];
    pool.query(sql, valores, (err, results) => {
        if (err?.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ status: 409, message: 'Esa ficha ya existe. Selecciónala en el inventario.' });
        }
        if (err?.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(400).json({ status: 400, message: 'El tipo de tracción no existe.' });
        }
        if (err) return errorConsulta(res, err);
        res.status(201).json({ status: 201, message: 'Ficha registrada.', data: { id: results.insertId, ...ficha } });
    });
});

router.param('id', (req, res, next, id) => {
    if (!enteroPositivo(id)) {
        return res.status(400).json({ status: 400, message: 'Identificador inválido.' });
    }
    next();
});

router.get('/vehiculos', (req, res) => {
    const { marca, modelo, precioMin, precioMax, disponibilidad, color, cilindrajeMin, cilindrajeMax, traccion } = req.query;
    if ([marca, modelo, color, traccion].some(valor => valor !== undefined && !textoValido(valor, 100)) ||
        [precioMin, precioMax].some(valor => valor !== undefined &&
            (typeof valor !== 'string' || !importeValido(valor))) ||
        (precioMin !== undefined && precioMax !== undefined && Number(precioMin) > Number(precioMax)) ||
        [cilindrajeMin, cilindrajeMax].some(valor => valor !== undefined && !enteroValido(valor, 65535)) ||
        (cilindrajeMin !== undefined && cilindrajeMax !== undefined && Number(cilindrajeMin) > Number(cilindrajeMax)) ||
        (disponibilidad !== undefined && !estados.includes(disponibilidad))) {
        return res.status(400).json({ status: 400, message: 'Revisa los filtros de búsqueda.' });
    }

    const filtros = [];
    const valores = [];
    for (const [condicion, valor] of [
        ['LOCATE(?, f.marca) > 0', marca?.trim()],
        ['LOCATE(?, f.modelo) > 0', modelo?.trim()],
        ['v.precio >= ?', precioMin],
        ['v.precio <= ?', precioMax],
        ['v.disponibilidad = ?', disponibilidad],
        ['v.color = ?', color?.trim()],
        ['f.cilindraje_cc >= ?', cilindrajeMin],
        ['f.cilindraje_cc <= ?', cilindrajeMax],
        [traccion === '4X2' || traccion === '4X4' ? 't.configuracion = ?' : 't.codigo = ?', traccion]
    ]) {
        if (valor) {
            filtros.push(condicion);
            valores.push(valor);
        }
    }

    const where = filtros.length ? 'WHERE ' + filtros.join(' AND ') : '';
    const sql = `
        SELECT
            v.id, v.ficha_id, v.color, v.vin, v.precio,
            v.disponibilidad, v.descripcion, v.imagen_url,
            f.marca, f.modelo, f.anio, f.version, f.cilindraje_cc,
            f.traccion_codigo, t.nombre AS traccion
        FROM vehiculos AS v
        JOIN fichas_vehiculo AS f ON f.id = v.ficha_id
        LEFT JOIN tipos_traccion AS t ON t.codigo = f.traccion_codigo
        ${where}
        ORDER BY v.id DESC
    `;

    pool.query(sql, valores, (err, results) => {
        if (err) return errorConsulta(res, err);
        res.status(200).json({ status: 200, message: 'Success', data: results });
    });
});

router.get('/vehiculos/:id', (req, res) => {
    const sql = `
        SELECT
            v.id, v.ficha_id, v.color, v.vin, v.precio,
            v.disponibilidad, v.descripcion, v.imagen_url,
            f.marca, f.modelo, f.anio, f.version, f.cilindraje_cc,
            f.traccion_codigo, t.nombre AS traccion
        FROM vehiculos AS v
        JOIN fichas_vehiculo AS f ON f.id = v.ficha_id
        LEFT JOIN tipos_traccion AS t ON t.codigo = f.traccion_codigo
        WHERE v.id = ?
    `;

    pool.query(sql, [req.params.id], (err, results) => {
        if (err) return errorConsulta(res, err);
        if (!results.length) {
            return res.status(404).json({ status: 404, message: 'Vehículo no encontrado.' });
        }
        res.status(200).json({ status: 200, message: 'Success', data: results[0] });
    });
});

router.post('/vehiculos', authMiddleware, (req, res) => {
    const valores = validarVehiculo(req.body);
    if (!valores) return res.status(400).json({ status: 400, message: 'Revisa los datos del vehículo.' });

    const sql = 'INSERT INTO vehiculos (ficha_id, precio, disponibilidad, descripcion, imagen_url, color, vin) VALUES (?, ?, ?, ?, ?, ?, ?)';
    pool.query(sql, valores, (err, results) => {
        if (err) return errorUnidad(res, err);
        res.status(201).json({
            status: 201,
            message: 'Vehículo registrado.',
            data: { id: results.insertId }
        });
    });
});

router.put('/vehiculos/:id', authMiddleware, (req, res) => {
    const valores = validarVehiculo(req.body);
    if (!valores) return res.status(400).json({ status: 400, message: 'Revisa los datos del vehículo.' });

    const sql = 'UPDATE vehiculos SET ficha_id = ?, precio = ?, disponibilidad = ?, descripcion = ?, imagen_url = ?, color = ?, vin = ? WHERE id = ?';
    pool.query(sql, [...valores, req.params.id], (err, results) => {
        if (err) return errorUnidad(res, err);
        if (!results.affectedRows) {
            return res.status(404).json({ status: 404, message: 'Vehículo no encontrado.' });
        }
        res.status(200).json({
            status: 200,
            message: 'Vehículo actualizado.',
            data: { id: Number(req.params.id) }
        });
    });
});

router.delete('/vehiculos/:id', authMiddleware, (req, res) => {
    const sql = 'DELETE FROM vehiculos WHERE id = ?';

    pool.query(sql, [req.params.id], (err, results) => {
        if (err?.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({ status: 409, message: 'El vehículo tiene registros asociados.' });
        }
        if (err) return errorConsulta(res, err);
        if (!results.affectedRows) {
            return res.status(404).json({ status: 404, message: 'Vehículo no encontrado.' });
        }
        res.status(204).end();
    });
});

function errorUnidad(res, err) {
    if (err.code === 'ER_WARN_DATA_OUT_OF_RANGE') {
        return res.status(400).json({ status: 400, message: 'El identificador de la ficha está fuera de rango.' });
    }
    if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ status: 409, message: 'Ya existe un vehículo con ese VIN.' });
    }
    if (err.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(400).json({ status: 400, message: 'La ficha del vehículo no existe.' });
    }
    return errorConsulta(res, err);
}

function errorConsulta(res, err) {
    console.error('Error en la consulta de vehículos:', err.code || err.message);
    return res.status(500).json({ status: 500, message: 'No se pudo completar la operación.' });
}

module.exports = router;
