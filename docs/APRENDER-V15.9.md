# Aprender con refuerzo espaciado

La media responde a «¿qué recordaba al volver a estudiar esta tarjeta?». La prioridad responde también a «¿la he olvidado en varios días diferentes?». Son dos cosas distintas. OpoGC conserva la media decimal y obtiene la segunda señal leyendo el historial existente. No añade columnas, no reemplaza registros y no modifica por adelantado ninguna fecha FSRS.

## Ejemplo con una selección de 69 tarjetas

Dos tarjetas tienen la misma media. Has suspendido la primera tres veces esta tarde; la segunda, una vez el lunes, otra el miércoles y otra el sábado. Al abrir una nueva sesión de Aprender, la segunda va antes entre esas dos. La selección sigue reservando turnos para las tarjetas sin nota.

Si marcas **Suspendida**, la primera repetición requiere responder a por lo menos otras **14 tarjetas distintas**; un segundo fallo eleva el mínimo a 18. Si marcas **Suficiente**, ya figura como aprobada y puede tener una única comprobación tras **28 tarjetas distintas**. Son mínimos: si coincide con un suspenso que ya puede volver, el suspenso tiene prioridad. Abrir la cola, pasar tarjetas sin contestar o dejar el iPad en reposo no acorta la espera.

En la comprobación, Suficiente, Notable o Sobresaliente terminan esa tarjeta. Si suspendes, vuelves al circuito normal de suspensos, con su separación y su límite de repeticiones automáticas. Si no quedan suficientes otras tarjetas para espaciar la comprobación, la sesión puede terminar con la tarjeta aprobada. Pasar explícitamente esa comprobación también conserva el aprobado. Las sesiones antiguas no reabren aprobados anteriores a la actualización.

## Qué se conserva

El primer intento de recuerdo cuenta para la media. Si fue 5,5, una comprobación posterior de 9,5 queda en el historial y en el informe como refuerzo: la aportación de esa sesión sigue siendo 5,5. Si la primera nota de la siguiente sesión es 7,5, la media de esas dos sesiones será 6,5. El refuerzo de comprobación no vuelve a programar FSRS. El estado pendiente o resuelto se guarda en la misma sesión reanudable que ya tenía OpoGC.

En Repasos pendientes se prioriza entre tarjetas ya vencidas antes de aplicar el límite diario; se conservan las reglas de admisión de nuevas y de aprendizaje. No se trae una tarjeta del futuro solo porque tenga fallos antiguos. Las sesiones por nota, Aleatorio, En orden y el flujo específico de Ortografía mantienen su política anterior.

## Cómo se obtiene la prioridad

- Se usan intentos con una nota válida, deduplicados por ID y ordenados cronológicamente. El día cambia a medianoche de Madrid. Un día con algún suspenso aporta 2 puntos internos; haya uno o treinta, los refuerzos adicionales aportan como máximo 0,5 más y los primeros suspensos de otras sesiones del mismo día, como máximo otros 0,5. La señal total tiene un límite de 10.
- En un día posterior sin fallos, recordar al primer intento reduce la prioridad acumulada: queda el 80 % con Suficiente y el 45 % con Notable o Sobresaliente. Un acierto de práctica no borra el fallo del día. La práctica guiada de una tarjeta recién derivada no aporta evidencia independiente. Las notas históricas ausentes no se inventan.
- En Aprender, la señal reduce la puntuación usada únicamente para ordenar las tarjetas calificadas. No se resta de la nota que se muestra, del informe ni de los filtros. La cola de suspensos conserva los criterios de v15.6 para los refuerzos ya espaciados.
- Al revisar una respuesta en Aprender o en Repasos pendientes, una tarjeta con fallos en al menos dos días y evidencia todavía activa puede ofrecer **Practicar solo la parte que olvido**. Abre el editor de tarjetas derivadas. El estudiante puede escribir una pregunta concreta, guardarla o cancelar y seguir con la original.

## Archivos de referencia

La señal se calcula en `lib/memory/recurrence.ts` y `grades.ts`; la selección de vencidas está en `performance.ts`. La distancia y la cola aparecen en `reinforcement.ts`, `session.ts` y `queuePreview.ts`. La integración con el historial y el editor de derivadas está en `app/OpoApp.tsx` y en los componentes de repaso y tablas. Las pruebas nuevas están en `tests/recurring-recall.test.ts` y `tests/ui/recurring-recall.spec.ts`.
