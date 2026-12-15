
const express = require('express');

const router = express.Router();

const authController = require('../controllers/auth.controller');
const { verificarToken } = require('../middlewares/auth.middleware');
const { verificarRol } = require('../middlewares/role.middleware');

// Registro protegido: solamente ADMIN
router.post(
    '/registrar',
    verificarToken,
    verificarRol('ADMIN'),
    authController.registrar
);

// Inicio de sesión público
router.post('/login', authController.login);

module.exports = router;
