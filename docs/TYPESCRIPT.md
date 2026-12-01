# Bita 0.3 · Migración a TypeScript

La lógica de la aplicación, la interfaz, los puentes de Electron, las pruebas y las herramientas de compilación están en TypeScript. Los auxiliares nativos conservan PowerShell y C#.

## Estructura

- `src/`: implementación TypeScript, con comprobación estricta habilitada.
- `src/types.ts`: modelos de datos y contratos de comunicación entre procesos.
- `src/ipc.ts` y `src/preload.ts`: registro de mensajes y API del navegador con tipos.
- `src/globals.d.ts`: tipos de la interfaz y las APIs expuestas a la ventana.
- `tests/`: pruebas de lógica y de integración con Electron, también en TypeScript.
- `scripts/`: compilación, empaquetado e instalación.
- `dist/`: JavaScript generado y recursos; nunca se edita a mano.
- `artifacts/`: ejecutable y carpeta de distribución para Windows.

Los scripts del navegador se compilan sin cambiar su alcance global, conservando el comportamiento de la interfaz y las pruebas existentes. El preload sigue aislado y con sandbox; los módulos compartidos de calendario y rotación se compilan también para el navegador. Las dependencias y versiones se fijan en `package-lock.json`.

## Desarrollo

Requiere Node.js 22.18 o posterior. En una carpeta donde Windows permita escribir:

```powershell
npm ci
npm run typecheck
npm run compile
npm start
```

`Iniciar Bita.cmd` prepara una copia de trabajo en `%LOCALAPPDATA%\Bita\TypeScript-work`, evitando el bloqueo de escritura observado en Documentos. Si Bita ya está abierta, la muestra sin modificar sus archivos. Para actualizarla desde el código, salir primero desde el menú de Bita.

```powershell
npm test
npm run smoke
npm run validate
npm run build
```

`validate` verifica tipos, compila, ejecuta las 42 pruebas de lógica actuales y recorre la interfaz en Electron. `build` hace esa validación, genera los iconos y empaqueta el ejecutable en `artifacts/Bita-win32-x64/Bita.exe`. El instalador conserva la carpeta anterior al sustituir una versión.

## Datos y respaldo

Los formatos de eventos, notas, preferencias y temporizador no cambian. Los datos permanecen en `%APPDATA%\isla`; la aplicación instalada mantiene su ruta y su identidad `Bita.Desktop`.

El respaldo anterior a la migración está en:

`%LOCALAPPDATA%\Bita\Backups\20261201-125256-pre-typescript`

Contiene `source/`, `application/`, `data/isla/`, un inventario con SHA-256 y el resultado de la comparación de compatibilidad. Para volver atrás, cerrar Bita y recuperar la aplicación desde `application/`. La copia de datos representa ese momento: restaurarla descartaría cualquier nota o evento creado después, por lo que debe hacerse solo si se desea volver también a esos datos.

Se corrigió el cambio de visibilidad de los SVG de reproducir/pausar usando atributos DOM en lugar de una propiedad que no corresponde a SVG. Las pruebas de interfaz verifican ambos estados.
