# Magic Doors — Frontend

Aplicación web para visualizar aulas, gestionar catálogos y consultar horarios y actividad de acceso. Está construida con Angular, componentes standalone, Signals, TypeScript y SCSS; consume la API HTTP del backend.

> **Estado:** la aplicación se ha probado con datos ficticios. El estado de un aula y los mensajes sobre hardware son representaciones de software: no hay una integración de cerraduras físicas comprobada. No conectar dispositivos reales sin completar y validar la seguridad y la integración del backend.

## Requisitos

- Node.js compatible con Angular 20: `^20.19.0`, `^22.12.0` o `>=24.0.0`, y npm.
- Backend Magic Doors y PostgreSQL configurados. Para iniciar sesión también se necesita el envío de correo 2FA configurado en el backend.
- No es necesario instalar Angular CLI globalmente: se utiliza la versión del proyecto.

## Desarrollo local

Desde este repositorio:

```powershell
npm ci
npm start
```

Abre `http://localhost:4200`. El servidor de desarrollo utiliza `proxy.conf.json`: las solicitudes a `/api` se envían a `http://localhost:3000`. Arranca el backend por separado; consulta su README para configurar la base de datos y Brevo. Cambia el destino del proxy si el backend local usa otro puerto.

No hay cuentas ni contraseñas predeterminadas recomendadas. Usa una cuenta creada en tu entorno y un correo al que puedas acceder. No publiques credenciales de prueba ni reutilices credenciales que hayan aparecido en documentación o ejemplos antiguos.

## Compilación y pruebas

```powershell
npm run build
```

La salida de producción está en `dist\mg-magic-doors\browser`. Para ejecutar en Windows las pruebas independientes de distribución de aulas:

```powershell
npx tsc --target ES2022 --module commonjs --moduleResolution node --types node --skipLibCheck --strict --outDir .angular\cache\classroom-layout-test test\classroom-layout.test.ts
node --test .angular\cache\classroom-layout-test\test\classroom-layout.test.js
```

La salida de prueba queda en `.angular\cache`, una carpeta generada e ignorada por Git. El script `npm test` existe en `package.json`, pero actualmente no hay un target `test` configurado en `angular.json`; no lo consideres una suite funcional hasta configurarlo.

## Configuración y despliegue

- `src/environments/environment.ts` y `environment.prod.ts` establecen `apiUrl: '/api'`; `src/app/core/config/environment.ts` reexporta la configuración.
- En desarrollo, `proxy.conf.json` envía `/api` al backend local.
- En Vercel, `vercel.json` establece el directorio de salida, reescribe `/api/:path*` al backend configurado y redirige el resto a `index.html` para que funcionen las rutas de Angular. Revisa el destino del proxy antes de desplegar en otro entorno.
- El navegador no debe recibir secretos: no incluyas contraseñas, URL de conexión de PostgreSQL, clave de Brevo ni `JWT_SECRET` en el código o las variables del frontend.
- El despliegue del frontend no configura ni comprueba por sí solo PostgreSQL, Brevo o el backend.

## Navegación y permisos

| Ruta | Función | Acceso en la interfaz |
| --- | --- | --- |
| `/login` | Contraseña y código enviado por correo | Público, sin sesión |
| `/home` | Carrusel de edificios, plano y detalle de aulas | Autenticado |
| `/dashboard` | Indicadores, accesos y analítica | Autenticado |
| `/horarios` | Lista y filtros de sesiones | Autenticado |
| `/materias`, `/grupos` | Catálogos | Autenticado |
| `/edificios`, `/personal` | Administración de edificios y personal | Administrador |

Los guards controlan la navegación, **no sustituyen la autorización del servidor**. La edición de horarios en la interfaz es actualmente un marcador pendiente; la eliminación utiliza una ruta restringida a administradores.

## Funcionamiento principal

1. El usuario envía correo y contraseña. El backend verifica los datos y envía un código de seis dígitos mediante Brevo.
2. El usuario introduce el código; el backend devuelve un JWT y los datos básicos del usuario.
3. `AuthService` guarda la sesión en `localStorage` (`edu_token` y `edu_user`), y el interceptor adjunta `Authorization: Bearer ...` a las solicitudes. Si el servidor rechaza el token, se cierra la sesión.
4. El panel carga edificios y aulas desde la API. El plano ordena las aulas por nombre y reparte la cantidad entre dos filas; la fila superior recibe el aula adicional si el número es impar. Esto es una disposición visual, **no un plano físico ni una separación por piso**. En pantallas estrechas se desplaza horizontalmente.
5. Se puede consultar el detalle, solicitar un QR de aula o asignar una sesión. El backend es la fuente de los estados; mostrar «hardware» no demuestra que haya una conexión real.

El panel refresca periódicamente las aulas del edificio seleccionado mientras la pestaña es visible. La gestión de personal permite generar el QR de un docente; este QR no es el mismo que el QR del aula.

## Estructura

```text
src/
  environments/              URL relativa de la API por entorno
  app/
    app.routes.ts            Rutas y guards
    app.config.ts            Proveedores e interceptor HTTP
    core/
      config/                Reexportación del entorno
      guards/                Controles de navegación
      interceptors/          Token y manejo de respuestas de autenticación
      models/                Tipos usados por la interfaz
      services/              Acceso HTTP y estado compartido con Signals
    layout/                  Estructura principal
    shared/components/       Componentes compartidos
    pages/
      login/                 Inicio de sesión y 2FA
      home/                  Plano, distribución de aulas y modal
      dashboard/             Indicadores y gráficas
      buildings/             Edificios
      personnel/             Personal y QR de docentes
      subjects/, groups/     Catálogos
      schedules/             Sesiones y filtros
test/                        Pruebas independientes del plano
```

## Limitaciones y diagnóstico

- Si `/api` devuelve errores, comprueba que el backend esté disponible, que el proxy apunte al servicio correcto y que la base de datos y Brevo estén configurados; `/api/health` solo comprueba que el proceso HTTP responde.
- Si no llega el correo, revisa el remitente verificado y los logs del backend sin registrar códigos ni secretos.
- Los IDs de roles del backend son `1` administrador, `2` usuario/docente y `3` limpieza. Algunas etiquetas de la interfaz se mapean a esos tres roles; no implican permisos adicionales.
- El JWT en `localStorage` queda expuesto si se ejecuta JavaScript malicioso en el origen: revisa XSS, dependencias y políticas del navegador antes de uso público.
- La interfaz y el backend aún requieren revisión de controles de acceso, limitación de intentos 2FA y pruebas integrales antes de conectar hardware o tratar datos reales.
