# Agenda de estudio

Abre **Hoy → Agenda** o **Más → Agenda**. Se propone un plan con bloques para hoy o, si no hay, el próximo disponible. Puedes cambiar entre tus planes en **••• → Mis planes**. El horario muestra un solo día. Toca la fecha para abrir el mes, usa las flechas o «Ir a hoy» y selecciona cualquier fecha. Un punto señala los días con bloques del plan elegido. Puedes seleccionar un día libre para añadir un bloque directamente en él. Cambiar de fecha no cambia tus marcas.

Pulsa un círculo para completar un bloque o desmarcarlo. El total al pie cuenta todos los bloques del plan, incluidos los de academia. Las horas junto al día suman los bloques de estudio, repaso, psicotécnicos y otros; academia aparece aparte y el descanso no suma. Los solapamientos se permiten y se avisan al editar: el total sigue siendo la suma de las duraciones, no tiempo cronometrado.

Para programar algo, pulsa **Añadir bloque**, indica materia, fecha y horario. Puedes añadir un detalle opcional. Para moverlo o editarlo, toca su fila. Para poner una nota general o cambiar el nombre del plan, usa **••• → Editar título y nota**.

## Importar desde ChatGPT

En la pantalla inicial o en **•••** elige **Importar desde ChatGPT**. Copia las instrucciones en la conversación donde tienes tu plan. ChatGPT devolverá un único bloque de código etiquetado json, con una fecha AAAA-MM-DD por día. Usa su botón Copiar o pega el bloque con sus delimitadores. También puedes abrir el archivo JSON de siempre. Comprueba los días en la vista previa y pulsa **Guardar plan**. Solo se añade un plan al confirmar. Un plan idéntico ya importado se abre de nuevo con tus marcas y cambios. Un JSON con un plan diferente crea otro plan.

```json
{"titulo":"Ley 39/2015","nota":"Deja libre la tarde","dias":[{"fecha":"2026-12-02","bloques":[{"inicio":"09:00","fin":"09:45","titulo":"Actos administrativos","tipo":"estudio","detalle":"Lectura y tarjetas del título III"}]}]}
```

Fechas reales en AAAA-MM-DD; horas de 24 horas, con fin posterior al inicio dentro del mismo día. Tipos: estudio, repaso, academia, psicotecnicos, descanso u otro. Al omitir el tipo se usa estudio. El detalle y la nota son opcionales. Hasta 500 bloques por importación. El archivo de ejemplo recoge los cinco días cuyo contenido se ve en la grabación. El lunes aparece en el selector del vídeo, pero sus bloques no llegan a mostrarse.

## Datos e informes

La agenda usa el mecanismo existente de ajustes por cuenta, con registros separados por plan y bloque. Está incluida en las copias completas de OpoGC y usa la cola offline existente. No requiere migraciones ni cambia autenticación, permisos, FSRS, notas o sesiones. Desmarcar o eliminar un bloque no cambia el historial de estudio.

El informe para ChatGPT añade `agendaDelDia`, con el estado de los bloques del día seleccionado en el momento de exportar. Si eliges incluir contexto de planificación, añade también los planes y bloques desde esa fecha en `planningContext.agenda`. Una marca manual no se cuenta como repaso, acierto ni tiempo activo.
