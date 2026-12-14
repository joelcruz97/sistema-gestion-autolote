
require('dotenv').config();

const bcrypt = require('bcryptjs');
const pool = require('../src/config/database');

const actualizarPasswordVendedor = async () => {
    try {
        const correo = process.env.VENDEDOR_CORREO;
        const password = process.env.VENDEDOR_PASSWORD;

        if (!correo || !password) {
            throw new Error('Faltan las variables del vendedor en el archivo .env');
        }

        if (password.length < 12) {
            throw new Error('La contraseña debe tener al menos 12 caracteres');
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const [resultado] = await pool.query(
            `UPDATE usuarios
             SET password_hash = ?
             WHERE correo = ? AND rol = 'VENDEDOR'`,
            [passwordHash, correo]
        );

        if (resultado.affectedRows === 0) {
            console.log('No se encontró el usuario vendedor indicado.');
            return;
        }

        console.log('Contraseña del vendedor actualizada correctamente.');

    } catch (error) {
        console.error('Error al actualizar la contraseña:', error.message);
    } finally {
        await pool.end();
    }
};

actualizarPasswordVendedor();
