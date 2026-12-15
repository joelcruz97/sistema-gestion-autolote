# Sistema de Gestión para un Autolote

## 1. Objetivo del sistema

El Sistema de Gestión para un Autolote es una aplicación web desarrollada para facilitar la administración y consulta de vehículos disponibles en un autolote.

El sistema permite gestionar fichas de vehículos, registrar unidades con sus características e imágenes, consultar el inventario y controlar el acceso mediante autenticación de usuarios y permisos según su rol.

Su propósito es centralizar la información de los vehículos y proporcionar una interfaz que facilite las tareas administrativas y de consulta.

## 2. Tecnologías utilizadas

El proyecto fue desarrollado utilizando las siguientes tecnologías:

### Backend
- **Node.js:** entorno de ejecución de JavaScript.
- **Express:** framework para desarrollar la API REST.
- **MySQL:** sistema de gestión de base de datos relacional.
- **JWT (JSON Web Token):** mecanismo de autenticación y protección de rutas.
- **bcryptjs:** herramienta para el cifrado de contraseñas.
- **Multer:** gestión de archivos e imágenes enviados desde el frontend.

### Frontend
- **Angular 21:** framework para el desarrollo de la interfaz de usuario.
- **TypeScript:** lenguaje utilizado para implementar la lógica del frontend.
- **HTML5 y CSS3:** estructura y estilos de la aplicación.

### Herramientas de desarrollo
- **Git:** control de versiones.
- **GitHub:** alojamiento del repositorio.
- **Gitflow:** metodología de organización de ramas y desarrollo colaborativo.
- **Visual Studio Code:** entorno de desarrollo.

## 3. Funcionalidades implementadas

### 3.1. Autenticación y seguridad
- Inicio de sesión mediante correo electrónico y contraseña.
- Registro de nuevos usuarios por parte del administrador.
- Cifrado de contraseñas mediante bcryptjs.
- Generación y validación de tokens JWT.
- Protección de rutas del backend.
- Control de acceso según los roles de usuario.
- Manejo de sesiones mediante almacenamiento del token en sessionStorage.

### 3.2. Administración de usuarios
- Registro de usuarios.
- Asignación de roles ADMIN y VENDEDOR.
- Validación de datos durante el registro.
- Restricción del registro de usuarios al administrador.

### 3.3. Gestión de fichas de vehículos
- Consulta de fichas de vehículos.
- Registro de fichas con información general.
- Organización de características como marca, modelo, año, versión, cilindraje y tipo de tracción.

### 3.4. Gestión de vehículos
- Registro de vehículos asociados a fichas.
- Consulta del inventario.
- Visualización de detalles de cada vehículo.
- Edición de información.
- Eliminación de vehículos.
- Registro de precio, color, VIN, descripción y disponibilidad.
- Administración de imágenes de los vehículos.

### 3.5. Búsqueda y filtros
- Búsqueda por marca y modelo.
- Filtrado por rango de precios.
- Filtrado por disponibilidad.
- Filtrado por color.
- Filtrado por cilindraje.
- Filtrado por tipo de tracción.

### 3.6. Gestión de imágenes
- Carga de imágenes de vehículos.
- Validación de formatos JPEG, PNG y WebP.
- Límite de tamaño de archivo de 5 MB.
- Almacenamiento de imágenes en el backend.
- Visualización de imágenes asociadas a los vehículos.

## 4. Base de datos MySQL

El sistema utiliza MySQL para almacenar y administrar la información.

La estructura de la base de datos está organizada mediante tablas relacionadas, claves primarias, claves foráneas, restricciones e índices.

Las tablas definidas en el proyecto son:

| Tabla | Descripción |
|---|---|
| usuarios | Almacena los datos de los usuarios y sus credenciales. |
| tipos_traccion | Contiene los tipos y configuraciones de tracción. |
| fichas_vehiculo | Almacena las características generales de los modelos de vehículos. |
| vehiculos | Contiene las unidades registradas en el inventario. |
| clientes | Estructura para almacenar información de clientes. |
| consultas_clientes | Estructura para registrar consultas relacionadas con clientes y vehículos. |
| ventas | Estructura destinada al registro de operaciones de venta. |

**Nota:** La existencia de las tablas clientes, consultas_clientes y ventas en la base de datos no significa que sus respectivos módulos funcionales estén implementados en esta versión.

## 5. Instalación y ejecución del proyecto

### 5.1. Requisitos previos

Para ejecutar el proyecto se necesita tener instalado:

- Node.js.
- npm (incluido con Node.js).
- MySQL Server.
- Git.
- Un editor de código, como Visual Studio Code.

### 5.2. Clonar el repositorio

Abrir una terminal y ejecutar:

```bash
git clone https://github.com/joelcruz97/sistema-gestion-autolote.git
```

Ingresar a la carpeta del proyecto:

```bash
cd sistema-gestion-autolote
```

### 5.3. Configurar la base de datos

1. Iniciar el servicio de MySQL.
2. Crear la base de datos utilizada por el proyecto.
3. Ejecutar el script `database/ddl.sql` para crear las tablas.
4. Ejecutar `database/dml.sql` para insertar los datos iniciales de demostración, si se necesitan.

Es necesario configurar las credenciales de conexión a MySQL de acuerdo con las variables de entorno utilizadas por el backend.

### 5.4. Configurar el backend

Ingresar a la carpeta del backend:

```bash
cd backend
```

Instalar las dependencias:

```bash
npm install
```

Crear el archivo `.env` con las variables de configuración requeridas por el proyecto, incluyendo los datos de conexión a MySQL, el puerto del servidor y la clave secreta para JWT.

**Importante:** Los valores de las credenciales y claves deben configurarse localmente. No se deben publicar contraseñas ni secretos en GitHub.

Iniciar el servidor de desarrollo:

```bash
npm run dev
```

El backend utiliza el puerto 3000 de forma predeterminada, salvo que se configure otro mediante la variable correspondiente.

### 5.5. Configurar el frontend

Abrir una segunda terminal e ingresar a la carpeta del frontend:

```bash
cd frontend
```

Instalar las dependencias:

```bash
npm install
```

Iniciar Angular utilizando la configuración del proxy:

```bash
npx ng serve --proxy-config proxy.conf.json
```

Abrir el navegador en:

```text
http://localhost:4200
```

El frontend se comunica con el backend mediante las rutas de la API.

## 6. Seguridad y control de acceso

El sistema implementa autenticación mediante JWT para proteger las operaciones que requieren un usuario autenticado.

Los roles definidos son:

- **ADMIN:** cuenta con acceso a las funciones administrativas, incluyendo el registro de usuarios.
- **VENDEDOR:** cuenta con acceso al sistema según las restricciones de su rol.



El backend valida los tokens recibidos y aplica controles de autorización en las rutas correspondientes. El control de acceso del frontend complementa estas restricciones, pero no sustituye la validación del servidor.

## 7. API externa

En la versión actual del sistema no se integró una API externa para consultar tasas de cambio.

Esta funcionalidad fue contemplada inicialmente, pero no llegó a implementarse. Por lo tanto, no existe una API externa utilizada que deba configurarse para ejecutar la versión actual del proyecto.

## 8. Estructura general del proyecto

```text
sistema-gestion-autolote/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── middlewares/
│   │   ├── models/
│   │   └── routes/
│   ├── uploads/
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   └── app/
│   │       ├── core/
│   │       ├── features/
│   │       ├── component/
│   │       └── services/
│   └── package.json
│
├── database/
│   ├── ddl.sql
│   └── dml.sql
│
└── README.md
```

## 9. Control de versiones y metodología de trabajo

El desarrollo del proyecto se gestionó mediante Git y GitHub, utilizando Gitflow para organizar el trabajo en ramas.

Se emplearon ramas de desarrollo y ramas de funcionalidades y correcciones, integrando los cambios mediante Pull Requests.

El repositorio permite consultar el historial de cambios y las contribuciones realizadas durante el desarrollo.

## 10. Usuarios de prueba

El sistema dispone de cuentas de demostración con los roles ADMIN y VENDEDOR para facilitar la evaluación de sus funcionalidades y controles de acceso.

Las credenciales correspondientes se encuentran detalladas en la documentación técnica entregada junto con el proyecto.

## 11. Integrantes del proyecto

- Carlos Velasquez
- Joel Cruz

