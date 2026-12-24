# Órbito

Órbito es el compañero original de Bita: un pequeño planeta con antenas y un anillo. Aparece en la cápsula y se puede mostrar u ocultar desde **Opciones → Personalizar → Mostrar a Órbito en la cápsula**. La elección se guarda. Al ocultarlo, vuelven el logo o la miniportada según el contenido que se esté mostrando. Los controles y la portada grande de Música se conservan.

El [boceto conceptual aprobado](images/orbito-concept.png) se conserva como referencia del personaje. La implementación utiliza una representación simplificada para la cápsula.

## Estados automáticos

| Estado | Cuándo aparece |
| --- | --- |
| Transferencia | Mientras se prepara o ejecuta un envío desde Archivos. |
| Recordatorio | Hay avisos pendientes del calendario, aunque la tarjeta esté temporalmente oculta. |
| Enfoque | Hay una sesión de concentración en marcha. |
| Contento | Durante cuatro segundos al completar una concentración o copiar archivos con éxito. |
| Música | Spotify está reproduciendo. |
| Curioso | El puntero está sobre Bita, sin otra actividad de mayor prioridad. |
| Dormido | Pasaron dos minutos sin interacción con Bita y no hay otra actividad. No significa que Windows esté inactivo. |
| Tranquilo | Estado de reposo. |

Se aplica la prioridad de la tabla de arriba hacia abajo. Por ejemplo, al terminar una transferencia con un recordatorio pendiente, vuelve al estado Recordatorio. Las copias fallidas o canceladas no generan una celebración nueva.

## Pieles y accesibilidad

La silueta, antenas y anillo son constantes. El acento se toma de la personalización o de la portada del álbum. Clásica usa colores suaves; Pixel utiliza bordes discretizados y movimiento por pasos; Terminal usa contornos y detalles monocromáticos; Pocket mantiene contraste sobre la pantalla clara; Synthwave agrega un brillo moderado al anillo.

La representación de 32 píxeles está simplificada respecto al boceto conceptual para que sea legible. Es un vector original definido en `src/orbito.ts`, con capas independientes para expresiones y accesorios; `orbito.css` controla sus acabados y movimientos. Funciona sin conexión, sin fuentes de iconos ni servicios externos.

El icono tiene una descripción accesible del estado. Respeta **reducir movimiento** de Windows y pausa la animación cuando el documento deja de estar visible. No agrega sonidos, captura de audio, analítica ni solicitudes de red.
