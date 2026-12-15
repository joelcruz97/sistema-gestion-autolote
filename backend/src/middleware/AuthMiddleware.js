const jwt = require('jsonwebtoken');

module.exports = function autenticar(req, res, next) {
    const token = req.get('authorization')?.match(/^Bearer\s+(\S+)$/i)?.[1];

    if (!token) {
        return res.status(401).json({ status: 401, message: 'Falta el token de acceso.' });
    }
    if (!process.env.JWT_SECRET) {
        return res.status(503).json({ status: 503, message: 'Autenticación sin configurar.' });
    }

    try {
        req.usuario = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    } catch {
        return res.status(401).json({ status: 401, message: 'Token inválido o vencido.' });
    }

    next();
};
