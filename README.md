# Encuesta en línea — Instrumento 1 (interoperabilidad del SGH)

Cuestionario autoadministrado para las 30 IPRESS de nivel II y III de la macro región sur del Perú.
Tesis de maestría: *Diseño de un modelo de interoperabilidad HL7 para la integración de información clínica entre hospitales de nivel II y III de la macro región sur del Perú* (UNMSM, FISI).

## Archivos

| Archivo | Función |
|---|---|
| `Code.gs` | Servidor (Google Apps Script): muestra el formulario y guarda cada respuesta en la pestaña «Respuestas» con el puntaje por ítem, por dimensión, el promedio general y el nivel (apartado 3.9). |
| `Index.html` | Formulario por pasos: consentimiento, selección de la IPRESS (autocompleta RENIPRESS, región y categoría), bloques 1 a 7 con preguntas condicionales. |

## Instalación

1. Crear una hoja de Google: «Respuestas Instrumento 1».
2. **Extensiones → Apps Script**. Pegar `Code.gs`.
3. **+ → HTML**, nombre `Index`, pegar `Index.html`.
4. Ejecutar la función `inicializar` y aceptar los permisos.
5. **Implementar → Nueva implementación → Aplicación web**: ejecutar como *Yo*; acceso *Cualquier usuario*.
6. Enviar la URL de la aplicación web a las IPRESS.

Al cambiar el código: **Implementar → Administrar implementaciones → Editar → Nueva versión** (la URL no cambia).

## Puntaje

- Bloques 1 a 5: cada opción vale de 0 a 3; la dimensión es el promedio de sus ítems.
- P15 = promedio de P15a–P15d. P16 = número de alertas marcadas (0 a 3).
- Nivel: < 1,00 inicial; 1,00–1,99 básico; 2,00–2,49 intermedio; 2,50–3,00 avanzado.
- Bloques 6 y 7: descriptivos, sin puntaje.

## Confidencialidad

Las respuestas se guardan solo en la hoja de cálculo del investigador. En la tesis se reportan con el código IPRESS-01 a IPRESS-30 (Ley N.° 29733).
