# Feriados en el calendario

Bita consulta feriados nacionales de Argentina y días no laborables con fines turísticos. Se marcan con **◆** y **◇**, respectivamente. Al seleccionar una fecha se muestra su nombre y tipo junto a los eventos personales.

Los feriados no se guardan como eventos, no son editables ni generan recordatorios. Los eventos recurrentes mantienen su comportamiento habitual: esta función no salta automáticamente los feriados.

## Fuentes y años

Se prioriza el archivo JSON que utiliza el calendario de [Argentina.gob.ar](https://www.argentina.gob.ar/feriados):

`https://www.argentina.gob.ar/sites/default/files/holidays-{año}-es.json`

Si todavía no está disponible para un año y no hay una copia oficial guardada, se consulta [Nager.Date](https://date.nager.at/) para las fechas nacionales de referencia. En ese caso el calendario muestra **Fechas de referencia**: los traslados excepcionales y días turísticos pueden estar pendientes de publicación. La próxima actualización vuelve a intentar primero la fuente oficial y la reemplaza cuando está disponible.

Durante la implementación se verificaron 2026 y 2027 contra las fuentes reales: el archivo oficial de 2026 está disponible; para 2027 se utiliza la referencia mientras el archivo oficial siga sin publicarse en ese endpoint. No se calculan localmente las fechas ni se copian las del año anterior.

No se incluyen celebraciones regionales ni días no laborables de alcance religioso o especial que también aparecen en el archivo oficial. No deben confundirse con feriados nacionales aplicables a todos.

## Actualización y uso sin conexión

- Al iniciar se precargan el año actual y el siguiente.
- Al navegar por otros años se consulta su calendario, entre 2000 y 2100.
- Cada calendario se vuelve a consultar al cumplir 24 horas desde su última descarga.
- La comprobación de vencimiento se hace cada cinco minutos mientras Bita está abierta y al volver de suspensión.
- Los errores se reintentan después de cinco minutos. Se conserva la última copia válida y no se reemplaza una copia oficial por una referencia menos completa.
- El botón **↻** junto al estado de feriados fuerza la actualización del año visible.
- Los datos se guardan por año en `%APPDATA%\isla\holidays-ar.json`, mediante escritura temporal y sustitución del archivo. Si falla el guardado, se conservan en memoria durante la sesión y se informa el error.

Las fechas se comparan como días de calendario (`AAAA-MM-DD`), sin convertirlas en medianoche UTC. Esto evita mostrarlas en el día anterior por diferencias de zona horaria.

Los indicadores respetan las cinco pieles y el acento activo; los títulos de las fechas y sus etiquetas accesibles incluyen el nombre del feriado. Las consultas solo envían el año y país a las fuentes, sin notas, eventos ni ubicación personal.
