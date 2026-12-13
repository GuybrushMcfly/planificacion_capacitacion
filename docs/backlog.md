# Pendientes

Lo que queda para más adelante. Al resolver algo, sacarlo de acá y anotarlo donde corresponda.

## Probar con datos reales

- (2026-12-13) Menú superior y acceso por acción con el ingreso real.
- (2026-12-13) Guardar, recargar y eliminar un mapa.
- (2026-12-13) Compartir con otra persona: primero hay que darle un rol con "Ver mapas" (hoy lo tiene una sola).
- (2026-12-13) Dos personas con el mismo mapa abierto: que se vean y que llegue el aviso al guardar.
- (2026-12-13) Que un oyente sin sesión en un canal **público** con el mismo nombre no reciba nada.

- (2026-12-13) Novedades: ver una publicada para la app, con el ingreso real.

- (2026-12-13) Tableros: probar con la base y el ingreso reales, con los tres roles de tablero.

## Tableros, más adelante

- (2026-12-13) Pestaña en "Mis tableros" con las tareas propias de todos los tableros (pedida para después).
- (2026-12-13) Calendario: cambiar fechas arrastrando.
- (2026-12-13) Calendario en pantalla angosta: los títulos casi no se leen.

## Programar

- (2026-12-12) Mapas en vivo, **etapa 2**: cambios al instante con Yjs y guardado automático. Usa las mismas policies. Pedida; se hace cuando la etapa 1 esté probada.
- (2026-12-12) Mapas: fechas en las cajas y cajas sueltas.
- (2026-12-12) El resto de `INTENCION.md` (calendario, Gantt, etc.). Desde el 2026-12-13 los tableros usan las `kanban_*` de SICaP: falta decidir cómo se conectan con ellas el calendario, el Gantt y "rama del mapa a tarea" (antes se preveía `planificacion_tareas`).
- (2026-12-12) Un rol de usuario con acceso limitado a los mapas (para tableros ya está `PLANIFICACION_TABLEROS`).

## Inconsistencias detectadas

- (2026-12-13) Mapas mentales: ver la sección 6 de [su ficha](modulos/mapas-mentales.md).
- (2026-12-13) **Seguridad, en la base (afecta a SICaP):** `kanban_crear_etiqueta` y `kanban_eliminar_etiqueta` no frenan a quien no es miembro del tablero. Corregirlo requiere mostrar el SQL y recibir OK.
- (2026-12-13) Tableros: el resto, en la sección 6 de [su ficha](modulos/tableros.md).

## Publicación

- (2026-12-12) Elegir hosting y cambiar `adapter-auto`.
- (2026-12-13) Commit: está todo sin subir.
