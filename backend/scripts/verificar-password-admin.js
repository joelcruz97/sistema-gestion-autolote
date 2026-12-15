
require('dotenv').config();

const bcrypt = require('bcryptjs');
const pool = require('../src/config/database');

const verificar = async () => {
    try {
        const correo = process.env.ADMIN_CORREO;
const password = process.env.ADMIN_PASSWORD;

if (!correo || !password) {
    throw new Error('Faltan las variables del administrador en el archivo .env');
}

        const [usuarios] = await pool.query(
            `SELECT password_hash
             FROM usuarios
             WHERE correo = ? AND rol = 'ADMIN'`,
            [correo]
        );

        if (usuarios.length === 0) {
            console.log('No se encontró el administrador.');
            return;
        }

        const coincide = await bcrypt.compare(
            password,
            usuarios[0].password_hash
        );

        console.log(
            coincide
                ? 'La contraseña del .env coincide con MySQL.'
                : 'La contraseña del .env NO coincide con MySQL.'
        );

    } catch (error) {
        console.error('Error de diagnóstico:', error.message);

    } finally {
        await pool.end();
    }
};

verificar();
