
require('dotenv').config();

const bcrypt = require('bcryptjs');
const pool = require('../src/config/database');

const crearAdmin = async () => {
    try {
        const nombre = process.env.ADMIN_NOMBRE;
        const apellido = process.env.ADMIN_APELLIDO;
        const correo = process.env.ADMIN_CORREO;
        const password = process.env.ADMIN_PASSWORD;

        if (!nombre || !apellido || !correo || !password) {
            throw new Error('Faltan datos del administrador en el archivo .env');
        }

        if (password.length < 8) {
            throw new Error('La contraseña del administrador debe tener al menos 8 caracteres');
        }

        const [admins] = await pool.query(
            "SELECT id FROM usuarios WHERE rol = 'ADMIN'"
        );

        if (admins.length > 0) {
            console.log('Ya existe un administrador registrado.');
            return;
        }

        const [usuarios] = await pool.query(
            'SELECT id FROM usuarios WHERE correo = ?',
            [correo]
        );

        if (usuarios.length > 0) {
            console.log('El correo ya está registrado. No se creó el administrador.');
            return;
        }

        const passwordHash = await bcrypt.hash(password, 10);

        await pool.query(
            `INSERT INTO usuarios
            (nombre, apellido, correo, password_hash, rol)
            VALUES (?, ?, ?, ?, ?)`,
            [nombre, apellido, correo, passwordHash, 'ADMIN']
        );

        console.log('Administrador creado correctamente.');
        console.log(`Correo: ${correo}`);
        console.log('Contraseña: utiliza la definida en el archivo .env.');

    } catch (error) {
        console.error('Error al crear administrador:', error.message);

    } finally {
        await pool.end();
    }
};

crearAdmin();
