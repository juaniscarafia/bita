<p align="center">
  <img src="docs/images/bita-banner.svg" alt="Bita · Tu bitácora del día" width="100%">
</p>

<p align="center">
  <strong>Lo que necesitás durante el día, a un clic de distancia.</strong><br>
  Una isla para Windows con música, clima, calendario, notas y enfoque.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/versión-0.3.0-bca4ff?style=flat-square" alt="Versión 0.3.0">
  <img src="https://img.shields.io/badge/plataforma-Windows-8dbdff?style=flat-square" alt="Windows">
  <img src="https://img.shields.io/badge/Electron-TypeScript-98ddc5?style=flat-square" alt="Electron y TypeScript">
</p>

<p align="center">
  <a href="#empezar">Empezar</a> ·
  <a href="#cómo-usar-bita">Cómo usarla</a> ·
  <a href="#a-tu-manera">Personalizar</a> ·
  <a href="#desarrollo">Desarrollo</a>
</p>

---

## Tu día en una cápsula

Bita vive en la parte superior de tu escritorio. Contraída, muestra la canción que escuchás, el clima, la fecha o tu próximo evento. Con un clic se despliega tu espacio de trabajo; al hacer clic fuera, vuelve a contraerse.

Podés elegir qué información ver o dejar que vaya alternando automáticamente. La barra de tareas de Windows sigue funcionando como siempre.

<p align="center">
  <a href="docs/images/escritorio.png"><img src="docs/images/escritorio.png" alt="Bita contraída en la parte superior del escritorio de Windows" width="100%"></a>
</p>

## Música, clima y un lugar para tus ideas

| Función           | Qué podés hacer                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| **Música**        | Ver canción, artista y portada de Spotify; pausar, avanzar, retroceder y consultar el progreso.   |
| **Clima**         | Consultar temperatura y condiciones con iconos, usando ubicación automática o una ciudad elegida. |
| **Calendario**    | Crear eventos y series diarias, de lunes a viernes, semanales o mensuales.                        |
| **Recordatorios** | Recibir notificaciones y conservar los pendientes en una tarjeta bajo la cápsula.                 |
| **Bitácora**      | Escribir varias notas por día, cada una con título y guardado automático.                         |
| **Enfoque**       | Iniciar sesiones de concentración de 25 minutos y descansos de 5 o 15 minutos.                    |

## Empezar

Necesitás **Windows**, PowerShell y **Node.js 22.18 o posterior**. La primera ejecución requiere Internet para instalar las dependencias. Spotify para Windows es necesario únicamente para las funciones musicales.

1. Cloná este repositorio o descargá su código y extraelo en una carpeta.
2. Abrí **Iniciar Bita.cmd**.
3. Esperá a que se instalen las dependencias y se compile la aplicación. Bita aparecerá arriba de la pantalla.

También podés iniciarla desde PowerShell, ubicado en la carpeta del proyecto:

```powershell
& ".\Iniciar Bita.cmd"
```

Ejecutá el archivo completo: las instrucciones internas del archivo .cmd usan una sintaxis diferente de PowerShell.

El iniciador prepara una copia de trabajo en `%LOCALAPPDATA%\Bita\TypeScript-work` e instala la aplicación en `%LOCALAPPDATA%\Bita\Bita-win32-x64`. También registra un acceso Bita en el menú Inicio.

Si ya está abierta, el iniciador muestra la instancia existente. Para actualizarla después de modificar el código, cerrala desde **Salir** y ejecutá otra vez el iniciador. Los archivos **Iniciar Isla** se mantienen por compatibilidad; usá **Iniciar Bita** para comenzar.

## Cómo usar Bita

### Abrir, contraer y controlar el volumen

- **Clic en la cápsula superior:** abre el contenido mostrado.
- **Clic fuera, flecha superior o Escape:** contrae Bita.
- **Rueda del mouse sobre la cápsula superior:** ajusta el volumen general de Windows de a dos puntos. La rueda dentro de un panel sigue sirviendo para desplazarte.
- **Flechas arriba y abajo con la cápsula enfocada:** también ajustan el volumen.
- **Opciones o clic derecho:** abre el menú de Bita.

Las cinco barras de la cápsula son un vúmetro del nivel real de salida de Windows. Responden al audio de cualquier aplicación; no usan el micrófono ni graban audio.

### Escuchar música

<p align="center">
  <a href="docs/images/musica.png"><img src="docs/images/musica.png" alt="Spotify en Bita con portada, controles y progreso" width="100%"></a>
</p>

Abrí Spotify para Windows y reproducí una canción. Bita detecta su sesión multimedia y actualiza la información aproximadamente cada 2,5 segundos. No hace falta una cuenta de desarrollador ni configurar claves.

En **Música** encontrás portada, controles y progreso. Cuando Spotify permite cambiar la posición, podés usar la barra para avanzar o retroceder. Las tarjetas de cambio de canción se activan desde **Opciones → Personalizar → Avisos al cambiar de canción**. Spotify web no se detecta como la aplicación de Spotify.

<p align="center">
  <a href="docs/images/aviso-musical.png"><img src="docs/images/aviso-musical.png" alt="Tarjeta de cambio de canción debajo de la cápsula de Bita" width="100%"></a>
</p>

### Consultar el clima

<p align="center">
  <a href="docs/images/clima.png"><img src="docs/images/clima.png" alt="Clima en Bita con ciudad, temperatura y condiciones actuales" width="100%"></a>
</p>

En **Clima**, Bita intenta detectar una ubicación aproximada por la conexión. Si muestra una ciudad cercana, escribí la tuya y pulsá **Buscar**. **Usar mi ubicación** vuelve al modo automático.

La ciudad y el modo elegido se conservan. El clima se actualiza cada 30 minutos mientras Bita está abierta; si falla la consulta, reintenta cada 5 minutos. El panel indica el proveedor y la hora de actualización.

### Crear eventos y recordatorios

<p align="center">
  <a href="docs/images/calendario.png"><img src="docs/images/calendario.png" alt="Calendario de Bita con selección de día y creación de eventos" width="100%"></a>
</p>

Seleccioná un día en **Calendario** y pulsá **Nuevo evento**. Completá título, fecha, hora y anticipación del aviso. En **Repetir** elegí una frecuencia si corresponde; por ejemplo, una daily de lunes a viernes a las 8:30.

Tocar un evento permite editarlo. En una serie recurrente, editar o eliminar afecta a todas las repeticiones. La repetición mensual omite los meses que no tienen el día elegido. Podés deshacer la última eliminación.

Los avisos también quedan en una tarjeta debajo de la cápsula. **Ver evento** abre el calendario y marca el aviso como visto; **×** lo descarta. Si hay varios pendientes, aparece el siguiente. La tarjeta se conserva aunque la notificación de Windows desaparezca.

Bita debe estar ejecutándose para emitir avisos, aunque esté oculta en la bandeja. Las notificaciones nativas dependen de los permisos de Windows. Al volver a abrirla recupera los pendientes dentro de la aplicación.

### Escribir en la bitácora

<p align="center">
  <a href="docs/images/bitacora.png"><img src="docs/images/bitacora.png" alt="Bitácora de Bita con fecha, nueva nota y selector de días con notas" width="100%"></a>
</p>

En **Bitácora**, elegí un día y pulsá **+ Nueva nota**. Cada nota tiene título y texto propios; la lista permite separar temas. Se guarda automáticamente al dejar de escribir un momento.

**Días con notas…** permite volver a fechas anteriores y **Hoy** regresa al día actual. **Eliminar nota** borra la seleccionada; podés recuperar la última con **Deshacer eliminación**. Admite hasta 100 notas por día y 10.000 caracteres por nota.

### Enviar archivos a la Raspberry

En **Archivos**, soltá uno o varios archivos sobre la zona de carga, o hacé clic para elegirlos. También podés arrastrarlos sobre la **cápsula superior contraída**: Bita se despliega en Archivos para soltarlos allí.

La copia usa la carpeta compartida SMB configurada en la aplicación. Windows debe poder abrirla desde el Explorador y recordar sus credenciales. **Abrir carpeta** permite acceder al destino. Los originales se conservan; si existe un nombre igual, la copia agrega un número. Muestra progreso por archivo y resultados; los archivos arrastrados que fallen se pueden reintentar.

Admite hasta 200 archivos por envío. Las carpetas todavía no se admiten. Si falla la conexión, comprobá que la Raspberry esté disponible y que Windows pueda acceder a la carpeta. Las credenciales las administra Windows.

### Concentrarte

<p align="center">
  <a href="docs/images/enfoque.png"><img src="docs/images/enfoque.png" alt="Temporizador de enfoque con concentración y descansos" width="100%"></a>
</p>

En **Enfoque**, elegí concentración o un descanso y pulsá **Comenzar**. Podés pausar, continuar o reiniciar. El contador aparece en la cápsula y tocarlo abre el panel. Al terminar se intenta enviar una notificación; la siguiente sesión se inicia manualmente.

## A tu manera

Abrí **Opciones → Personalizar**:

| Ajuste                           | Opciones                                                                                       |
| -------------------------------- | ---------------------------------------------------------------------------------------------- |
| **Color de acento**              | Color de la portada del álbum, violeta, azul, menta o ámbar.                                   |
| **Monitor**                      | Cualquier pantalla conectada o principal automático.                                           |
| **Posición**                     | Izquierda, centro o derecha. A la derecha se reserva espacio para los botones de las ventanas. |
| **Contenido de la cápsula**      | Música, clima, fecha, próximo evento o alternancia automática.                                 |
| **Cambiar cada**                 | Intervalos de 5, 10, 15 o 30 segundos para la alternancia.                                     |
| **Avisos al cambiar de canción** | Activa o desactiva las tarjetas musicales.                                                     |

Los cambios se guardan automáticamente. Si desconectás el monitor elegido, Bita usa temporalmente el principal y vuelve al guardado cuando lo reconectás.

La alternancia recorre solo información disponible y se pausa mientras usás Bita o colocás el puntero sobre la cápsula. **Restaurar valores iniciales** restablece la personalización sin borrar notas ni eventos.

Desde **Opciones** también podés activar **Iniciar con Windows**. **Ocultar** mantiene Bita en ejecución en la bandeja; **Salir** la cierra y guarda los cambios pendientes.

## Tus datos

Las notas, eventos, preferencias y sesiones se guardan localmente en `%APPDATA%\isla`. El nombre de la carpeta se conserva por compatibilidad con las primeras versiones. No hay sincronización con Google Calendar ni Outlook.

Para hacer un respaldo, cerrá Bita desde **Salir** y copiá esa carpeta completa. Los datos personales y respaldos no forman parte del repositorio.

El clima consulta [Open-Meteo](https://open-meteo.com/) y usa [wttr.in](https://github.com/chubin/wttr.in) como alternativa. La ubicación automática consulta [ipwho.is](https://ipwho.is/), comunicando la IP pública al servicio y coordenadas aproximadas al proveedor meteorológico. Una VPN o la red del proveedor pueden identificar otra ciudad. Open-Meteo publica datos bajo CC BY 4.0.

## Desarrollo

```powershell
npm ci
npm start
```

| Comando                | Resultado                                                                |
| ---------------------- | ------------------------------------------------------------------------ |
| `npm run check`        | Comprueba los tipos de la aplicación y las herramientas.                 |
| `npm test`             | Compila y ejecuta las pruebas de lógica.                                 |
| `npm run smoke`        | Comprueba la interfaz en Electron.                                       |
| `npm run validate`     | Comprueba tipos, compila y ejecuta ambas clases de pruebas.              |
| `npm run format:check` | Revisa formato de TypeScript y configuración.                            |
| `npm run build`        | Valida, genera iconos y empaqueta Windows en `artifacts/Bita-win32-x64`. |

El código está en **src/**, las pruebas en **tests/** y las herramientas en **scripts/**. **dist/** contiene archivos generados; no se edita a mano. Los auxiliares de integración con Windows usan PowerShell y C#.

Más detalles en la [guía de TypeScript](docs/TYPESCRIPT.md) y las [notas de la versión 0.3.0](docs/VERSION-0.3.0.md).
