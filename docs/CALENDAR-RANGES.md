# Eventos de todo el día y varios días

En **Calendario → Nuevo evento**, activar **Todo el día / varios días**. Aparecen los campos **Desde** y **Hasta (inclusive)**. Para unas vacaciones del 18 al 22 de enero, ingresar esas dos fechas: Bita incluye el día 22 completo.

El evento se guarda una sola vez, se marca en cada día comprendido y aparece en la agenda al seleccionar cualquiera de ellos. El rango puede cruzar meses y años. Se puede registrar un evento que ya comenzó si todavía no terminó.

Los rangos de más de un día se muestran como una franja continua en las cajas del calendario, con bordes al comienzo y al final de cada tramo visible. Al cruzar una semana o mes la franja continúa en la fila o mes siguiente. El recuadro del día seleccionado se conserva. Los eventos distintos tienen extremos separados aunque sus fechas sean consecutivas. Si hay rangos superpuestos, se prioriza uno que incluya el día seleccionado y la ayuda de cada fecha muestra los nombres de los rangos coincidentes; el punto indica que hay otro evento ese día.

Al editar desde un día intermedio se recuperan las fechas originales del rango. Editar o eliminar afecta al evento completo; **Deshacer eliminación** recupera todo el rango. No se generan entradas separadas por día.

## Avisos y repeticiones

Los eventos de todo el día se crean con **Sin aviso** seleccionado. Se puede elegir un recordatorio: se enviará una sola vez al inicio del primer día o con la anticipación elegida, nunca una vez por día. También se puede usar **Sin aviso** en un evento con hora.

En esta primera implementación, los eventos de todo el día y rango no admiten repetición. Los eventos con hora siguen admitiendo las repeticiones anteriores. En **Próximo evento**, un rango activo puede mostrarse como **En curso** hasta que termina.

## Compatibilidad de datos

Los eventos anteriores mantienen su fecha, hora, repetición y estado de avisos. Los nuevos campos opcionales son `allDay: true` y `end`, que representa el comienzo del día siguiente al último incluido. La interfaz siempre presenta el último día incluido, no ese límite interno. Los días se construyen en la zona horaria local para conservar su significado ante cambios de horario de verano.

Los datos siguen en `%APPDATA%\isla\calendar-events.json`. Antes de guardar por primera vez datos que incluyan un rango se conserva el archivo anterior como `calendar-events-before-ranges.json`, sin reemplazar una copia que ya exista.
