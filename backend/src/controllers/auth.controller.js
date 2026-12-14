
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const userModel = require("../models/user.model");

// REGISTRO DE USUARIO
const registrar = async (req, res) => {
    try {
        const { nombre, apellido, correo, password, rol } = req.body;

        if (!nombre || !apellido || !correo || !password || !rol) {
            return res.status(400).json({
                mensaje: "Todos los campos son obligatorios"
            });
        }

        const expresionCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!expresionCorreo.test(correo)) {
            return res.status(400).json({
                mensaje: "El formato del correo electrónico no es válido"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                mensaje: "La contraseña debe tener al menos 8 caracteres"
            });
        }

        const rolesPermitidos = ["ADMIN", "VENDEDOR"];

        if (!rolesPermitidos.includes(rol)) {
            return res.status(400).json({
                mensaje: "El rol seleccionado no es válido"
            });
        }

        const usuarioExistente = await userModel.buscarPorCorreo(correo);

        if (usuarioExistente) {
            return res.status(409).json({
                mensaje: "Este correo electrónico ya está registrado"
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const nuevoUsuarioId = await userModel.crearUsuario(
            nombre,
            apellido,
            correo,
            passwordHash,
            rol
        );

        return res.status(201).json({
            mensaje: "Usuario registrado correctamente",
            usuario: {
                id: nuevoUsuarioId,
                nombre,
                apellido,
                correo,
                rol
            }
        });

    } catch (error) {
        console.error("Error al registrar usuario:", error);

        return res.status(500).json({
            mensaje: "Error interno del servidor"
        });
    }
};

// INICIO DE SESIÓN
const login = async (req, res) => {
    try {
        const { correo, password } = req.body;

        if (!correo || !password) {
            return res.status(400).json({
                mensaje: "El correo y la contraseña son obligatorios"
            });
        }

        const usuario = await userModel.buscarPorCorreo(correo);

        if (!usuario) {
            return res.status(401).json({
                mensaje: "Correo o contraseña incorrectos"
            });
        }

        if (!usuario.activo) {
            return res.status(403).json({
                mensaje: "Esta cuenta se encuentra desactivada"
            });
        }

        const passwordValida = await bcrypt.compare(
            password,
            usuario.password_hash
        );

        if (!passwordValida) {
            return res.status(401).json({
                mensaje: "Correo o contraseña incorrectos"
            });
        }

        const token = jwt.sign(
            {
                id: usuario.id,
                correo: usuario.correo,
                rol: usuario.rol
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN
            }
        );

        return res.status(200).json({
            mensaje: "Inicio de sesión exitoso",
            token,
            usuario: {
                id: usuario.id,
                nombre: usuario.nombre,
                apellido: usuario.apellido,
                correo: usuario.correo,
                rol: usuario.rol
            }
        });

    } catch (error) {
        console.error("Error al iniciar sesión:", error);

        return res.status(500).json({
            mensaje: "Error interno del servidor"
        });
    }
};

module.exports = {
    registrar,
    login
};