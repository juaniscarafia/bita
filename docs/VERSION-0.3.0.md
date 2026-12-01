# Bita 0.3.0

Estado de la versión al 1 de diciembre de 2026.

## Funciones disponibles

- Calendario local con eventos diarios, de lunes a viernes, semanales o mensuales. Editar o eliminar afecta a toda la serie; permite deshacer la última eliminación.
- Notificaciones de Windows y tarjetas de recordatorio que permanecen bajo la cápsula hasta verlas o cerrarlas. Los pendientes se conservan al reiniciar.
- Integración con Spotify para Windows: portada, canción, artista, controles, progreso y avisos al cambiar de tema.
- Clima con iconos, ubicación aproximada por IP o búsqueda manual. Actualización cada 30 minutos y reintentos cada 5 minutos si falla.
- Bitácora con varias notas por día, títulos y guardado automático.
- Temporizador de enfoque de 25 minutos y descansos de 5 o 15 minutos, con pausa y recuperación de sesión.
- Colores personalizables y cápsula con música, clima, fecha, próximo evento o rotación automática.
- Volumen de Windows mediante la rueda sobre la cápsula superior, en pasos de dos puntos. Vúmetro del nivel real de salida, sin grabación.

## Cambios técnicos

Aplicación, pruebas y herramientas migradas a TypeScript estricto. Contratos tipados entre proceso principal, preload e interfaz, conservando aislamiento y sandbox. Dependencias fijadas en `package-lock.json`.

Identidad nativa Bita con iconos propios, acceso en Inicio y notificaciones. Los datos y las rutas de instalación anteriores se conservan.

## Ajustes de escritorio

- Igual ancho al expandir o contraer; clic fuera para contraer.
- Selector en **Opciones → Personalizar → Monitor**, con nombre y resolución de las pantallas.
- Monitor guardado: si se desconecta, usa temporalmente el principal; vuelve al elegido al reconectarlo.
- La posición derecha reserva 180 píxeles lógicos para mantener accesibles los controles de las ventanas.
- Personalizar limita su altura y permite desplazamiento. Scroll fino, sin flechas ni margen adicional reservado cuando no hace falta.

## Ejecutar y desarrollar

Requiere Windows, PowerShell y Node.js 22.18 o posterior. Desde la raíz del repositorio:

```powershell
& ".\Iniciar Bita.cmd"
```

El iniciador compila e instala desde una copia en `%LOCALAPPDATA%\Bita\TypeScript-work`. Si Bita está abierta, muestra esa instancia. Para aplicar cambios del código, salir primero desde el menú de Bita y volver a ejecutar el iniciador.

Para desarrollo directo en el repositorio:

```powershell
npm ci
npm start
```

`npm run validate` comprueba tipos, compila y ejecuta pruebas de lógica e integración con Electron. `npm run build` además genera iconos y empaqueta en `artifacts/Bita-win32-x64`. `npm run format:check` comprueba el formato de TypeScript y configuración.

## Validación y límites

Se ejecutaron 42 pruebas de lógica, comprobación de tipos e integración de la interfaz en Electron. La aplicación empaquetada detectó las dos pantallas conectadas y mantuvo el mismo ancho en ambos estados. Los ajustes del scroll se revisaron a partir de capturas de uso real; la primera revisión también pasó la prueba de integración.

Spotify se probó con una sesión real de Windows. Otras escalas, equipos y configuraciones de audio pueden necesitar comprobaciones adicionales. Spotify web no se detecta como Spotify.

Los datos personales permanecen en `%APPDATA%\isla`, fuera del repositorio. Para respaldarlos, cerrar desde **Salir** y copiar esa carpeta completa. No hay sincronización con Google Calendar ni Outlook. Los avisos requieren que Bita esté ejecutándose y las notificaciones nativas dependen de permisos de Windows; los pendientes se recuperan al abrirla. La ubicación por IP puede identificar una ciudad cercana.

El repositorio excluye dependencias, compilados y paquetes de distribución. Los respaldos locales anteriores a TypeScript no se trasladan al repositorio.
