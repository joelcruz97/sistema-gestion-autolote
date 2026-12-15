const pool = require('../config/database');

const buscarPorCorreo = async (correo) => {
    const [rows] = await pool.query(
        'SELECT * FROM usuarios WHERE correo = ?',
        [correo]
    );

    return rows[0];
};

const crearUsuario = async (nombre, apellido, correo, passwordHash, rol) => {
    const [resultado] = await pool.query(
        `INSERT INTO usuarios (nombre, apellido, correo, password_hash, rol)
         VALUES (?, ?, ?, ?, ?)`,
        [nombre, apellido, correo, passwordHash, rol]
    );

    return resultado.insertId;
};

module.exports = {
    buscarPorCorreo,
    crearUsuario
};