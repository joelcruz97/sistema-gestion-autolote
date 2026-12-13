const express = require('express');
const cors = require('cors');

const app = express();

// Middlewares globales
app.use(cors());
app.use(express.json());

const { carpeta, prefijo } = require('./middleware/ImagenMiddleware');
app.use(prefijo, express.static(carpeta, { index: false }));

// Ruta principal
app.get('/', (req, res) => {
    res.json({
        mensaje: 'API del Sistema de Gestión para un Autolote funcionando correctamente'
    });
});

const vehiculoRoute = require('./routes/VehiculoRoute');
app.use('/api/', vehiculoRoute);

module.exports = app;