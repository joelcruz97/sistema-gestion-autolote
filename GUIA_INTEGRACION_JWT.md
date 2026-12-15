# Guía de integración – Sistema de Gestión para un Autolote

**Módulo:** Autenticación y autorización  
**Tecnologías:** Node.js, Express, MySQL, Angular y JWT  
**Responsable:** Módulo de autenticación

## 1. Objetivo

Permitir que los integrantes del equipo utilicen el sistema de autenticación para probar sus respectivos módulos mediante tokens JWT (JSON Web Token).

El backend valida la identidad del usuario y determina qué operaciones puede realizar según su rol.

## 2. Levantar el backend

Desde la carpeta `backend`, ejecutar:

```bash
npm run dev
```

Servidor local:

```text
http://localhost:3000
```

## 3. Obtener el token JWT

Para iniciar sesión se utiliza el siguiente endpoint:

**Método:** POST

```text
http://localhost:3000/api/auth/login
```

Cuerpo de la solicitud (JSON):

```json
{
  "correo": "correo_del_usuario",
  "password": "contraseña_del_usuario"
}
```

Si las credenciales son correctas, el servidor devuelve una respuesta con el token JWT y los datos del usuario.

Cada integrante debe utilizar sus propias credenciales.

## 4. Enviar el token en las solicitudes

Para consumir endpoints protegidos, se debe agregar el siguiente encabezado HTTP:

```http
Authorization: Bearer TOKEN_JWT
```

El token debe obtenerse de la respuesta del inicio de sesión.

### Ejemplo utilizando JavaScript

```javascript
const token = 'TOKEN_JWT';

fetch('http://localhost:3000/api/protegido', {
  headers: {
    Authorization: `Bearer ${token}`
  }
})
.then(res => res.json())
.then(data => console.log(data));
```

## 5. Rutas disponibles para probar

| Método | Endpoint | Acceso |
|---|---|---|
| POST | `/api/auth/login` | Público |
| POST | `/api/auth/registrar` | ADMIN |
| GET | `/api/protegido` | Usuario autenticado |
| GET | `/api/admin` | ADMIN |

## 6. Respuestas del servidor

| Código HTTP | Significado |
|---|---|
| 200 | Solicitud autorizada correctamente. |
| 201 | Registro creado correctamente. |
| 400 | Datos de solicitud incorrectos. |
| 401 | No se proporcionó un token válido o no se autenticó correctamente. |
| 403 | El usuario está autenticado, pero no tiene permisos suficientes. |
| 500 | Error interno del servidor. |

## 7. Roles del sistema

**ADMIN**
- Acceso administrativo.
- Administración de usuarios.
- Acceso a operaciones autorizadas para administradores.

**VENDEDOR**
- Acceso a las operaciones comerciales que tenga autorizadas.
- No puede acceder a las rutas exclusivas del administrador.

Los permisos específicos de cada endpoint deben respetar la matriz de autorización acordada por el equipo.

## 8. Pruebas de autorización realizadas

Se verificaron los siguientes resultados:

| Prueba | Resultado |
|---|---|
| Login desde Angular | Exitoso |
| Almacenamiento del JWT | Exitoso |
| Validación del token en Express | Exitoso |
| VENDEDOR accediendo a `/api/admin` | 403 Forbidden |
| ADMIN accediendo a `/api/admin` | 200 OK |

## 9. Consideraciones importantes

- Cada integrante debe utilizar sus propias credenciales.
- No compartir contraseñas, tokens JWT ni archivos `.env`.
- No colocar tokens directamente en el código fuente del proyecto.
- Las solicitudes protegidas deben incluir el encabezado `Authorization`.
- El token tiene un tiempo de expiración definido por el backend.
- Si el token expira, se debe iniciar sesión nuevamente.
- Los cambios de permisos deben coordinarse con el responsable de autenticación.

## 10. Integración con los módulos

Los módulos de vehículos, clientes y ventas deben consumir el mecanismo de autenticación existente.

Cada integrante debe verificar que:
1. Puede iniciar sesión y obtener un JWT.
2. Puede acceder a los endpoints que tiene autorizados.
3. Las solicitudes sin token sean rechazadas cuando corresponda.
4. Las operaciones no autorizadas devuelvan el código HTTP correspondiente.

**Importante:** el frontend no sustituye la validación de permisos. La autorización debe aplicarse también en el backend mediante middleware.

---

**Responsable de autenticación:** Integrante encargado del módulo de seguridad y acceso.
