
require('dotenv').config();

const bcrypt = require('bcryptjs');
const pool = require('../src/config/database');

const actualizarPasswordAdmin = async () => {
    try {
        const correo = process.env.ADMIN_CORREO;
        const password = process.env.ADMIN_PASSWORD;

        if (!correo || !password || password.length < 8) {
            throw new Error('Verifica las variables del administrador en .env');
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const [resultado] = await pool.query(
            `UPDATE usuarios
             SET password_hash = ?
             WHERE correo = ? AND rol = 'ADMIN'`,
            [passwordHash, correo]
        );

        if (resultado.affectedRows === 0) {
            console.log('No se encontró el administrador para actualizar.');
            return;
        }

        console.log('Contraseña del administrador actualizada correctamente.');

    } catch (error) {
        console.error('Error al actualizar contraseña:', error.message);

    } finally {
        await pool.end();
    }
};

actualizarPasswordAdmin();
