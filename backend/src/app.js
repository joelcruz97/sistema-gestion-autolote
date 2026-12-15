
const express = require('express');
const cors = require('cors');
const { verificarToken } = require('./middlewares/auth.middleware');
const { verificarRol } = require('./middlewares/role.middleware');

const app = express();

const authRoutes = require('./routes/auth.routes');

// Middlewares globales
app.use(cors());
app.use(express.json());
app.use('/api/auth', authRoutes);

const { carpeta, prefijo } = require('./middleware/ImagenMiddleware');
app.use(prefijo, express.static(carpeta, { index: false }));

// Ruta principal
app.get('/', (req, res) => {
    res.json({
        mensaje: 'API del Sistema de Gestión para un Autolote funcionando correctamente'
    });
});

// Ruta protegida de prueba
app.get('/api/protegido', verificarToken, (req, res) => {
    res.json({
        mensaje: 'Acceso autorizado. Token válido.',
        usuario: req.usuario
    });
});

// Ruta administradores
app.get(
    '/api/admin',
    verificarToken,
    verificarRol('ADMIN'),
    (req, res) => {
        res.json({
            mensaje: 'Acceso autorizado. Bienvenido, administrador.',
            usuario: req.usuario
        });
    }
);

// Rutas de vehículos
const vehicleRoute = require('./routes/VehiculoRoute');
app.use('/api/', vehicleRoute);

module.exports = app;