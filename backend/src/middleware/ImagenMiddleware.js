const multer = require('multer');
const path = require('node:path');
const fs = require('node:fs/promises');
const { randomUUID } = require('node:crypto');

const carpeta = path.resolve(__dirname, '../../uploads/vehiculos');
const prefijo = '/api/imagenes/vehiculos/';
const recibir = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 12, fieldSize: 16000 }
}).single('imagen');

function recibirImagen(req, res, next) {
    recibir(req, res, (err) => {
        if (!err) return next();
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({ status: 413, message: 'La imagen supera los 5 MB.' });
        }
        return res.status(400).json({ status: 400, message: 'Envía una sola foto en el campo imagen.' });
    });
}

async function guardarImagen(archivo) {
    // Identificar el formato por los primeros bytes, sin confiar en el nombre recibido.
    const foto = archivo.buffer;
    let extension;
    if (foto.toString('hex', 0, 3) === 'ffd8ff') {
        extension = '.jpg';
    } else if (foto.toString('hex', 0, 8) === '89504e470d0a1a0a') {
        extension = '.png';
    } else if (foto.toString('utf8', 0, 4) === 'RIFF' && foto.toString('utf8', 8, 12) === 'WEBP') {
        extension = '.webp';
    } else {
        return null;
    }

    const nombre = randomUUID() + extension;
    await fs.mkdir(carpeta, { recursive: true });
    await fs.writeFile(path.join(carpeta, nombre), foto, { flag: 'wx' });
    return prefijo + nombre;
}

async function eliminarImagen(url) {
    if (!url || !url.startsWith(prefijo)) return;
    const nombre = url.slice(prefijo.length);
    if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(nombre)) return;
    try {
        await fs.unlink(path.join(carpeta, nombre));
    } catch (err) {
        if (err.code !== 'ENOENT') console.error('No se pudo eliminar la foto:', err.code);
    }
}

module.exports = { recibirImagen, guardarImagen, eliminarImagen, carpeta, prefijo };
