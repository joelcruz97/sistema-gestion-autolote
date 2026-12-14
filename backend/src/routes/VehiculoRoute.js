const express = require('express');
const pool = require('../config/bd');
const authMiddleware = require('../middleware/AuthMiddleware');
const { recibirImagen, guardarImagen, eliminarImagen, prefijo } = require('../middleware/ImagenMiddleware');
const router = express.Router();

function disponibilidadValida(disponibilidad) {
    return disponibilidad === 'DISPONIBLE' ||
        disponibilidad === 'RESERVADO' ||
        disponibilidad === 'VENDIDO';
}

function importeValido(valor) {
    if (typeof valor !== 'string' && typeof valor !== 'number') {
        return false;
    }
    return /^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/.test(String(valor));
}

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

function validarVehiculo(body, nuevaFicha = false) {
    const { ficha_id, precio, disponibilidad, descripcion, imagen_url, color, vin } = body || {};
    if ((!nuevaFicha && !enteroPositivo(ficha_id)) || !importeValido(precio) || Number(precio) <= 0 ||
        !disponibilidadValida(disponibilidad) || !textoValido(descripcion, 4000) ||
        !textoValido(imagen_url, 500) || !textoValido(color, 40) || !textoValido(vin, 17)) {
        return null;
    }
    const vinNormalizado = vin?.trim().toUpperCase() || null;
    if (vinNormalizado && !/^[A-HJ-NPR-Z0-9]{17}$/.test(vinNormalizado)) return null;
    const imagen = imagen_url?.trim() || null;
    if (imagen) {
        try {
            const protocolo = new URL(imagen).protocol;
            if (protocolo !== 'http:' && protocolo !== 'https:') {
                return null;
            }
        } catch {
            return null;
        }
    }
    return [nuevaFicha ? null : String(ficha_id), precio, disponibilidad, descripcion?.trim() || null,
        imagen, color?.trim() || null, vinNormalizado];
}

router.get('/fichas-vehiculo', (req, res) => {
    const sql = 'SELECT id, marca, modelo, anio, version, cilindraje_cc, traccion_codigo FROM fichas_vehiculo ORDER BY marca, modelo, anio DESC, version';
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

function validarFicha(datos) {
    const { marca, modelo, anio, version, cilindraje_cc, traccion_codigo } = datos || {};
    if (!textoValido(marca, 80, true) || !textoValido(modelo, 100, true) ||
        !textoValido(version, 100, true) || !enteroValido(anio, new Date().getFullYear() + 1) ||
        Number(anio) < 1886 || (cilindraje_cc != null && !enteroValido(cilindraje_cc, 65535)) ||
        !textoValido(traccion_codigo, 24)) {
        return null;
    }

    return {
        marca: marca.trim(), modelo: modelo.trim(), anio: Number(anio), version: version.trim(),
        cilindraje_cc: cilindraje_cc == null ? null : Number(cilindraje_cc),
        traccion_codigo: traccion_codigo?.trim() || null
    };
}

function insertarFicha(conexion, ficha) {
    const sql = 'INSERT INTO fichas_vehiculo (marca, modelo, anio, version, cilindraje_cc, traccion_codigo) VALUES (?, ?, ?, ?, ?, ?)';
    const valores = [ficha.marca, ficha.modelo, ficha.anio, ficha.version,
        ficha.cilindraje_cc, ficha.traccion_codigo];
    return conexion.query(sql, valores);
}

function errorFicha(res, err) {
    if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ status: 409, message: 'Esa ficha ya existe. Elígela en la lista de fichas técnicas.' });
    }
    if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_NO_REFERENCED_ROW') {
        return res.status(400).json({ status: 400, message: 'El tipo de tracción no existe.' });
    }
    return errorConsulta(res, err);
}

router.post('/fichas-vehiculo', authMiddleware, async (req, res) => {
    const ficha = validarFicha(req.body);
    if (!ficha) return res.status(400).json({ status: 400, message: 'Revisa los datos de la ficha.' });
    try {
        const [resultado] = await insertarFicha(pool.promise(), ficha);
        res.status(201).json({ status: 201, message: 'Ficha registrada.', data: { id: resultado.insertId, ...ficha } });
    } catch (err) {
        return errorFicha(res, err);
    }
});

router.param('id', (req, res, next, id) => {
    if (!enteroPositivo(id)) {
        return res.status(400).json({ status: 400, message: 'Identificador inválido.' });
    }
    next();
});

router.get('/vehiculos', (req, res) => {
    const fichaId = req.query.ficha_id;
    const marca = req.query.marca;
    const modelo = req.query.modelo;
    const precioMin = req.query.precioMin;
    const precioMax = req.query.precioMax;
    const disponibilidad = req.query.disponibilidad;
    const color = req.query.color;
    const cilindrajeMin = req.query.cilindrajeMin;
    const cilindrajeMax = req.query.cilindrajeMax;
    const traccion = req.query.traccion;

    if ((fichaId !== undefined && !enteroPositivo(fichaId)) ||
        !textoValido(marca, 100) || !textoValido(modelo, 100) ||
        !textoValido(color, 100) || !textoValido(traccion, 100)) {
        return res.status(400).json({ status: 400, message: 'Revisa los filtros de búsqueda.' });
    }

    if ((precioMin !== undefined && !importeValido(precioMin)) ||
        (precioMax !== undefined && !importeValido(precioMax)) ||
        (precioMin !== undefined && precioMax !== undefined && Number(precioMin) > Number(precioMax))) {
        return res.status(400).json({ status: 400, message: 'Revisa los filtros de búsqueda.' });
    }

    if ((cilindrajeMin !== undefined && !enteroValido(cilindrajeMin, 65535)) ||
        (cilindrajeMax !== undefined && !enteroValido(cilindrajeMax, 65535)) ||
        (cilindrajeMin !== undefined && cilindrajeMax !== undefined && Number(cilindrajeMin) > Number(cilindrajeMax))) {
        return res.status(400).json({ status: 400, message: 'Revisa los filtros de búsqueda.' });
    }

    if (disponibilidad !== undefined && !disponibilidadValida(disponibilidad)) {
        return res.status(400).json({ status: 400, message: 'Revisa los filtros de búsqueda.' });
    }

    const filtros = [];
    const valores = [];

    if (fichaId !== undefined) {
        if (!enteroPositivo(fichaId)) {
            return res.status(400).json({ status: 400, message: 'Identificador de ficha inválido.' });
        }
        filtros.push('v.ficha_id = ?');
        valores.push(fichaId);
    }

    if (marca && marca.trim()) {
        filtros.push('LOCATE(?, f.marca) > 0');
        valores.push(marca.trim());
    }

    if (modelo && modelo.trim()) {
        filtros.push('LOCATE(?, f.modelo) > 0');
        valores.push(modelo.trim());
    }

    if (precioMin) {
        filtros.push('v.precio >= ?');
        valores.push(precioMin);
    }

    if (precioMax) {
        filtros.push('v.precio <= ?');
        valores.push(precioMax);
    }

    if (disponibilidad) {
        filtros.push('v.disponibilidad = ?');
        valores.push(disponibilidad);
    }

    if (color && color.trim()) {
        filtros.push('v.color = ?');
        valores.push(color.trim());
    }

    if (cilindrajeMin) {
        filtros.push('f.cilindraje_cc >= ?');
        valores.push(cilindrajeMin);
    }

    if (cilindrajeMax) {
        filtros.push('f.cilindraje_cc <= ?');
        valores.push(cilindrajeMax);
    }

    if (traccion) {
        if (traccion === '4X2' || traccion === '4X4') {
            filtros.push('t.configuracion = ?');
        } else {
            filtros.push('t.codigo = ?');
        }
        valores.push(traccion);
    }

    let where = '';
    if (filtros.length > 0) {
        where = 'WHERE ' + filtros.join(' AND ');
    }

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

router.post('/vehiculos', authMiddleware, recibirImagen, async (req, res) => {
    // Una unidad puede reutilizar una ficha o registrar el modelo por primera vez.
    const nuevaFicha = req.body?.ficha_id == null;
    const ficha = nuevaFicha ? validarFicha(req.body) : null;
    if (nuevaFicha && !ficha) return res.status(400).json({ status: 400, message: 'Revisa los datos de la ficha.' });
    const valores = validarVehiculo(req.body, nuevaFicha);
    if (!valores) return res.status(400).json({ status: 400, message: 'Revisa los datos del vehículo.' });

    let conexion;
    let nuevaFoto;
    let fichaId = req.body.ficha_id;
    try {
        if (req.file) {
            nuevaFoto = await guardarImagen(req.file);
            if (!nuevaFoto) return imagenInvalida(res);
            valores[4] = nuevaFoto;
        }
        // Si falla el alta del auto, tampoco se guarda la ficha nueva.
        conexion = await pool.promise().getConnection();
        await conexion.beginTransaction();
        if (ficha) {
            const [resultadoFicha] = await insertarFicha(conexion, ficha);
            valores[0] = resultadoFicha.insertId;
        }
        const sql = 'INSERT INTO vehiculos (ficha_id, precio, disponibilidad, descripcion, imagen_url, color, vin) VALUES (?, ?, ?, ?, ?, ?, ?)';
        const [resultado] = await conexion.query(sql, valores);
        await conexion.commit();
        res.status(201).json({ status: 201, message: 'Vehículo registrado.',
            data: { id: resultado.insertId, ficha_id: Number(valores[0]), imagen_url: valores[4] } });
    } catch (err) {
        if (conexion) await conexion.rollback();
        await eliminarImagen(nuevaFoto);
        if (nuevaFicha && valores[0] === null) return errorFicha(res, err);
        return errorUnidad(res, err);
    } finally {
        if (conexion) conexion.release();
    }
});

function imagenInvalida(res) {
    return res.status(400).json({ status: 400, message: 'Usa una imagen JPG, PNG o WebP válida.' });
}

// Bloqueamos la unidad mientras se cambia su foto para evitar dos ediciones simultáneas.
async function modificarUnidad(req, res, valores) {
    let conexion;
    let nuevaFoto;
    let anterior;
    let imagen;
    try {
        conexion = await pool.promise().getConnection();
        await conexion.beginTransaction();
        const [filas] = await conexion.query('SELECT imagen_url FROM vehiculos WHERE id = ? FOR UPDATE', [req.params.id]);
        if (!filas.length) {
            await conexion.rollback();
            return res.status(404).json({ status: 404, message: 'Vehículo no encontrado.' });
        }
        anterior = filas[0].imagen_url;
        if (req.method === 'DELETE') {
            await conexion.query('DELETE FROM vehiculos WHERE id = ?', [req.params.id]);
        } else {
            imagen = valores[4] || anterior;
            if (req.file) {
                nuevaFoto = await guardarImagen(req.file);
                if (!nuevaFoto) {
                    await conexion.rollback();
                    return imagenInvalida(res);
                }
                imagen = nuevaFoto;
            }
            valores[4] = imagen;
            const sql = 'UPDATE vehiculos SET ficha_id = ?, precio = ?, disponibilidad = ?, descripcion = ?, imagen_url = ?, color = ?, vin = ? WHERE id = ?';
            await conexion.query(sql, [...valores, req.params.id]);
        }
        await conexion.commit();
    } catch (err) {
        if (conexion) await conexion.rollback();
        await eliminarImagen(nuevaFoto);
        if (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_ROW_IS_REFERENCED') {
            return res.status(409).json({ status: 409, message: 'El vehículo tiene registros asociados.' });
        }
        return errorUnidad(res, err);
    } finally {
        if (conexion) conexion.release();
    }

    // Borrar el archivo anterior solo cuando MySQL confirme el cambio.
    if (anterior !== imagen) await eliminarImagen(anterior);
    if (req.method === 'DELETE') return res.status(204).end();
    res.status(200).json({ status: 200, message: 'Vehículo actualizado.',
        data: { id: Number(req.params.id), imagen_url: imagen } });
}

router.put('/vehiculos/:id', authMiddleware, recibirImagen, (req, res) => {
    const vehiculo = { ...req.body };
    // El inventario puede devolver la ruta anterior. Solo el servidor asigna rutas locales.
    if (typeof vehiculo.imagen_url === 'string' && vehiculo.imagen_url.startsWith(prefijo)) {
        delete vehiculo.imagen_url;
    }
    const valores = validarVehiculo(vehiculo);
    if (!valores) return res.status(400).json({ status: 400, message: 'Revisa los datos del vehículo.' });
    return modificarUnidad(req, res, valores);
});

router.delete('/vehiculos/:id', authMiddleware, (req, res) => {
    return modificarUnidad(req, res);
});

function errorUnidad(res, err) {
    if (err.code === 'ER_WARN_DATA_OUT_OF_RANGE') {
        return res.status(400).json({ status: 400, message: 'El identificador de la ficha está fuera de rango.' });
    }
    if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ status: 409, message: 'Ya existe un vehículo con ese VIN.' });
    }
    if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_NO_REFERENCED_ROW') {
        return res.status(400).json({ status: 400, message: 'La ficha del vehículo no existe.' });
    }
    return errorConsulta(res, err);
}

function errorConsulta(res, err) {
    console.error('Error en la consulta de vehículos:', err.code || err.message);
    return res.status(500).json({ status: 500, message: 'No se pudo completar la operación.' });
}

module.exports = router;
