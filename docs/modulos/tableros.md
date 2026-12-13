# Módulo Tableros

Tableros Kanban. **Son los mismos que los de SICaP:** se usan las tablas y funciones `kanban_*`, así que un tablero se ve desde las dos apps.

Es una excepción a la regla de nombres (`planificacion_...`) y a `planificacion_tareas`: lo pidió el dueño (2026-12-13) para no duplicar tableros. En pantalla se dice "tablero", nunca "proyecto", aunque en la base los nombres digan `proyecto`.

## 1. Pantallas

| Ruta                     | Pantalla                                                                                                                       | Acción que exige   |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------ | ------------------ |
| `/tableros`              | Gestionar tableros: lista, crear, editar, archivar                                                                             | Gestionar tableros |
| `/tableros/[id]`         | El tablero en tres vistas (Tablero, Lista, Calendario), tarjetas, miembros, etiquetas, filtros. `?tarjeta=<id>` abre esa tarea | Gestionar tableros |
| `/tableros/mis-tableros` | Indicadores, mis tableros, tareas asignadas, actividad                                                                         | Mis tableros       |
| `/tableros/analisis`     | Métricas de un tablero (`?tablero=<id>`)                                                                                       | Análisis tableros  |

Archivos: `src/routes/tableros/`, `src/routes/api/tableros/`, `src/lib/tableros/`, `src/lib/server/tableros.ts`.

El acceso se controla en `src/hooks.server.ts` (`REGLAS`) por id de ruta, y los ítems del menú están en `DESTINOS` (`src/lib/menu.ts`).

## 2. Permisos

**Acciones de la app** (`sql/006-tableros-permisos.sql`, aplicado y verificado el 2026-12-13): módulo "Tableros" de la app `planificacion`, con las mismas tres acciones que SICaP, para los roles `PLANIFICACION_GESTION` y `PLANIFICACION_TABLEROS`. `PLANIFICACION_TABLEROS` entra a esta app solo a Tableros.

Permisos de datos (`rls_permisos`, ya aplicados desde SICaP, verificados 2026-12-13): los dos roles tienen lectura y escritura sobre las `kanban_*`.

Rol dentro de cada tablero (`kanban_proyecto_miembros.rol`):

| Qué                                            | admin | editor | viewer (Lector) |
| ---------------------------------------------- | ----- | ------ | --------------- |
| Ver el tablero, las tareas y el historial      | sí    | sí     | sí              |
| Columnas, tareas, checklist, etiquetas         | sí    | sí     | no              |
| Editar o archivar el tablero, manejar miembros | sí    | no     | no              |

Al lector no se le muestra ningún botón de edición, y el servidor además rechaza sus escrituras.

Para ser miembro hay que estar en `kanban_usuarios` (activo y habilitado). No hay pantalla para eso.

## 3. Datos

Tablas: `kanban_proyectos`, `kanban_proyecto_miembros`, `kanban_columnas`, `kanban_tarjetas`, `kanban_tarjeta_asignados`, `kanban_checklist_items`, `kanban_etiquetas`, `kanban_tarjeta_etiquetas`, `kanban_historial_actividad`, `kanban_usuarios`. Se leen por policies (solo tableros donde sos miembro) y **no aceptan escrituras directas**: todo va por funciones.

Las funciones reciben el id de usuario y lo comparan con `auth.uid()`. El servidor lo pasa desde la sesión, nunca desde el navegador. Todas piden además `tiene_permiso` sobre la tabla.

| Función                                                                          | Qué hace                      | Rol que exige en el tablero |
| -------------------------------------------------------------------------------- | ----------------------------- | --------------------------- |
| `kanban_listar_proyectos`                                                        | Mis tableros activos y mi rol | miembro                     |
| `kanban_ver_proyecto`                                                            | Columnas y tarjetas           | miembro                     |
| `kanban_dashboard_proyecto`                                                      | Métricas                      | miembro                     |
| `kanban_mis_tarjetas_asignadas`                                                  | Tareas asignadas a mí         | (asignado)                  |
| `kanban_feed_actividad`, `kanban_historial_tarjeta`                              | Actividad                     | miembro                     |
| `kanban_listar_usuarios_habilitados`                                             | Quiénes pueden ser miembros   | (permiso de datos)          |
| `kanban_crear_proyecto` (con `p_clave`)                                          | Crea y te deja como admin     | (permiso de datos)          |
| `kanban_editar_proyecto` (con `p_clave`), `kanban_archivar_proyecto`             | Editar y archivar             | admin                       |
| `kanban_agregar_miembro`, `_editar_miembro`, `_eliminar_miembro`                 | Miembros                      | admin                       |
| `kanban_crear_columna`, `_editar_columna`, `_mover_columna`, `_eliminar_columna` | Columnas                      | admin o editor              |
| `kanban_crear_tarjeta`, `_editar_tarjeta`, `_mover_tarjeta`, `_asignar_tarjeta`  | Tarjetas                      | admin o editor              |
| `kanban_crear_checklist_item`, `_toggle_`, `_eliminar_`                          | Checklist                     | admin o editor              |
| `kanban_crear_etiqueta`, `kanban_eliminar_etiqueta`                              | Etiquetas del tablero         | admin o editor (ver §6)     |
| `kanban_asignar_etiqueta_tarjeta`, `kanban_quitar_etiqueta_tarjeta`              | Etiquetas de una tarea        | admin o editor              |

El control de rol en tarjetas, checklist, asignados y etiquetas de tarjeta lo hace además el trigger `kanban_exigir_editor`.

El SQL de estas tablas y funciones está en `sicap-next` (`.claude/raw/`). Acá solo hay `sql/006` (acciones de la app).

## 4. Reglas y estados

- **Estados de tarea:** `activa`, `completada`, `vencida`, `archivada`. Archivar es `kanban_editar_tarjeta` con estado `archivada`; no se puede deshacer desde la app.
- **Prioridad:** `baja`, `media`, `alta`, `urgente`.
- **Columna y estado son independientes:** mover una tarea a "Finalizado" no la completa. Al revés sí: marcarla completada la pasa a la última columna (igual que SICaP), en `operar` (`src/lib/server/tableros.ts`).
- **Un tablero nuevo** nace con "Pendiente", "En proceso" y "Finalizado" (`crearTablero`).
- **Una tarea nueva no se crea hasta tocar Crear.** SICaP la crea apenas se toca "Agregar tarea"; acá no, por lo mismo que con los mapas (pedido del dueño).
- **Salir con cambios sin guardar** en una tarea avisa antes (`DetalleTarea.svelte`).
- **Límite de tarjetas** de una columna: al llegar, no deja agregar. Arrastrar hacia ella sí se puede.
- **Arrastrar** se desactiva con filtros puestos, porque las posiciones no serían las reales.
- **Etiquetas:** hasta 20 por tablero (lo corta la base).
- **Administrador:** siempre tiene que quedar uno (lo corta la base).
- **Errores de la base** no se muestran: `mensajeDe` los traduce.
- **Sin notificaciones** (pedido: no construirlas).
- Las fechas se muestran en hora de Argentina (`src/lib/tableros/formato.ts`). "Vencida" y "días para vencer" se calculan acá con el día de Argentina.
- **Calendario** (`Calendario.svelte`, `@event-calendar/core`, 2026-12-13): vista mensual dentro del tablero; no es una acción ni un módulo aparte. Cada tarea con vencimiento aparece en su día con el color de su prioridad (`PRIORIDADES`); las vencidas con borde e ícono, las completadas atenuadas y tachadas. No aparecen las archivadas ni las sin fecha (se avisa cuántas son). Respeta los filtros. Tocar una tarea la abre. No se cambian fechas arrastrando. La semana empieza el lunes, y "hoy" es el de Argentina.

## 5. Errores ya corregidos

- (2026-12-13) En pantallas chicas el encabezado del tablero quedaba desordenado. Ahora va en dos zonas: título y vistas arriba; filtros a la izquierda y acciones a la derecha. En angosto los botones quedan solo con ícono. En "Gestionar" y "Análisis", el buscador y el selector van al lado del título, no en la otra punta. En el menú superior, "Cerrar sesión" queda solo con ícono en angosto (desbordaba a 390 px).
- (2026-12-13) No se usaba todo el ancho: las pantallas tenían `max-w-6xl` y las columnas ancho fijo. Ahora las columnas se reparten el ancho, con un mínimo de 288 px; si no entran, se desplaza en horizontal.

## 6. Inconsistencias y pendientes

Verificado en la base el 2026-12-13. Las de la base se corrigen en SICaP, no desde acá.

- **`kanban_crear_etiqueta` y `kanban_eliminar_etiqueta` dejan pasar a quien no es miembro** (`v_rol NOT IN (...)` con rol nulo no corta). Acá el servidor lo controla antes; desde otro cliente sigue abierto.
- El límite de etiquetas es 20 en la base y SICaP muestra 25.
- El límite de una columna se puede cambiar pero no quitar (`kanban_editar_columna` ignora el valor vacío).
- Los órdenes de tarjetas pueden quedar repetidos (al eliminar una columna, todas las movidas reciben el mismo), así que el arrastre puede no caer exacto.
- `kanban_dashboard_proyecto` calcula "vencidas" con la fecha UTC: después de las 21 h puede adelantarse un día. Además solo lista miembros que estén en `kanban_usuarios`.
- `kanban_mis_tarjetas_asignadas` sigue mostrando tareas de un tablero del que te quitaron.
- Un miembro que ya no esté habilitado aparece como "Sin nombre".
- No hay forma de desarchivar un tablero ni una tarea.
- El texto libre `etiqueta` de tarjetas viejas se muestra, pero no se edita.
- No se edita el texto de un ítem del checklist (SICaP tampoco).
- SICaP todavía le muestra al lector los botones de edición.

### Qué se probó (2026-12-13)

- `check`, `lint` y `build` sin errores.
- En el navegador, sobre una copia con ingreso y base simulados: crear, editar y archivar tableros; tareas (crear, salir con cambios, checklist, etiquetas, completar); arrastrar tarjetas y columnas; límite de columna; eliminar columna; filtros; vista lista; miembros; etiquetas; lector sin botones y rechazado por la API; Mis tableros; Análisis; acceso con una sola acción.
- Calendario (2026-12-13), con el equipo de prueba en otro huso horario: días correctos, "hoy" de Argentina, vencida y completada, aviso sin fecha, filtros, abrir una tarea y cambiarle la fecha, el mes mostrado no se pierde al guardar, lector, pantalla angosta (los títulos se cortan mucho).
- **Sin probar:** contra la base real y con el ingreso real. La base simulada no reproduce las policies ni el control de las funciones `kanban_*`.

## 7. Checklist al tocar el módulo

- Pantalla nueva: agregar su regla en `REGLAS` (`hooks.server.ts`) y su destino en `DESTINOS`.
- Escritura nueva: agregarla en `operar` con el rol que corresponde y ocultar el botón al lector.
- Antes de usar una función, mirar su definición en la base: hay sobrecargas y la documentación puede estar vieja.
- Un cambio en las `kanban_*` afecta a SICaP: mostrar el SQL, pedir el OK y avisar a `sicap-next`.
