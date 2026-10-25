# Magic Doors - Frontend

Aplicación web desarrollada en Angular (Standalone Components + Signals) para el sistema de gestión de accesos y aulas.

## Requisitos

- Node.js 18+
- Angular CLI
- Servidor Backend en ejecución en http://localhost:3000

## Instalación y Ejecución

1. Instalar dependencias:

```bash
npm install
```

2. Iniciar el servidor de desarrollo:

```bash
ng serve
```

Navegar a http://localhost:4200. El archivo `proxy.conf.json` redirige automáticamente las peticiones de `/api/*` al backend en `http://localhost:3000`.

## Cuentas de Prueba

- Administrador: admin@magicdoors.com / admin123
- Docente: juan.perez@magicdoors.com / docente123
- Docente: laura.sanchez@magicdoors.com / docente123

## Estructura del Proyecto

```
src/app/
├── core/
│   ├── config/environment.ts   - Configuración de URL de la API
│   ├── guards/                 - authGuard, publicGuard, adminGuard
│   ├── interceptors/           - auth.interceptor (adjunta JWT y maneja errores 401/403)
│   ├── models/                 - Modelos de datos (Building, Classroom, Subject, Group, etc.)
│   └── services/               - Servicios HTTP con Angular Signals (BuildingService, AuthService, etc.)
├── layout/                     - Shell principal con Header y Router-Outlet
├── shared/components/header/   - Encabezado de navegación con notificaciones y perfil
└── pages/
    ├── login/                  - Autenticación y pantalla de ingreso de código 2FA
    ├── home/                   - Plano interactivo de aulas y carrusel de edificios
    ├── buildings/              - Panel de administración de edificios (solo admin)
    ├── personnel/              - Panel de administración de personal (solo admin)
    ├── subjects/               - Catálogo de materias
    ├── groups/                 - Catálogo de grupos
    └── schedules/              - Consulta de horarios
```

## Rutas y Permisos

- /login - Acceso público (publicGuard)
- /home - Panel de aulas y carrusel (authGuard)
- /edificios - Administración de edificios (adminGuard)
- /personal - Administración de personal (adminGuard)
- /materias - Catálogo de materias (authGuard)
- /grupos - Catálogo de grupos (authGuard)
- /horarios - Consulta de horarios (authGuard)

## Compilación para Producción

```bash
ng build
```

Los archivos generados se ubicarán en `dist/mg-magic-doors`.
