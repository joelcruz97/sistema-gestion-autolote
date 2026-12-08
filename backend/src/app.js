const express = require('express');
const cors = require('cors');

const app = express();

// Middlewares globales
app.use(cors());
app.use(express.json());

// Ruta principal
app.get('/', (req, res) => {
    res.json({
        mensaje: 'API del Sistema de Gestión para un Autolote funcionando correctamente'
    });
});

module.exports = app;