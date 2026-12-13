# Intención de la app

Documento vivo. **Se quiere todo lo que figura acá:** todas las herramientas, sus librerías y las ideas centrales (pedido confirmado el 2026-12-12). Se arma por etapas; lo marcado como **propuesto** es la forma o el orden, que se puede discutir.

## La idea (pedido)

Una app de planificación donde las personas con un rol propio puedan armar y compartir mapas mentales, planificar, ver calendarios y sumar otras herramientas.

- Los mapas mentales, con un funcionamiento muy parecido al de MindMeister: zoom, abrir y cerrar ramas. Con diseño y nombre propios.
- Proyecto aparte de SICaP, hecho en Svelte y con código limpio.
- Misma base de Supabase que SICaP, con tablas `planificacion_*`.
- Un rol nuevo de planificación que dé la entrada.
- Posibilidad de sacar Kanban y Gantt de SICaP y traerlos acá.

## Herramientas (pedido: todas)

Todas las librerías tienen licencia MIT (consultado en npm; `vis-timeline` es Apache 2.0 o MIT). SVAR tiene una edición PRO y Tiptap complementos pagos: no se planea usarlos. Las que figuran como no instaladas se instalan al llegar su etapa.

| Herramienta        | Para qué                    | Librería                                        | Instalada |
| ------------------ | --------------------------- | ----------------------------------------------- | --------- |
| Mapa mental        | ordenar ideas               | `mind-elixir`                                   | sí        |
| Kanban             | tareas por columnas         | `svelte-dnd-action`                             | sí        |
| Calendario         | fechas y reuniones          | `@event-calendar/core`                          | sí        |
| Gantt              | cronograma con dependencias | `@svar-ui/svelte-gantt`                         | no        |
| Lista y tabla      | tareas con filtros          | `@svar-ui/svelte-grid` o `@tanstack/table-core` | no        |
| Notas y documentos | actas y minutas             | `@tiptap/core`                                  | no        |
| Diagramas de flujo | procesos y circuitos        | `@xyflow/svelte`                                | no        |
| Pizarra libre      | dibujo y notas adhesivas    | `svelte-konva`                                  | no        |
| Línea de tiempo    | hitos del año               | `vis-timeline`                                  | no        |
| Panel              | avance y vencimientos       | `layerchart`                                    | no        |

Aspecto: `shadcn-svelte`. Edición entre varios: Supabase Realtime.

## Ideas centrales (pedido)

1. **Una tarea, varias vistas:** Kanban, Calendario, Gantt y Lista muestran las mismas tareas.
2. **Del mapa a la tarea:** una rama de un mapa se puede convertir en tarea.
3. **Compartir por elemento:** el rol da la entrada; cada mapa o tablero tiene miembros que pueden editar o solo ver. Cada uno ve lo propio y lo compartido.

## Orden sugerido (propuesto, sin confirmar)

1. Base: login de SICaP, menú y rol.
2. Mapa mental: crear, guardar, "mis mapas".
3. Tareas con Kanban y Calendario.
4. Compartir y miembros; después edición en simultáneo.
5. Gantt, notas y el resto.

El mapa puede probarse antes del login, guardando en el navegador.

## Sobre Kanban y Gantt de SICaP

- Los datos del Kanban (tablas `kanban_*`) ya están en la misma base.
- Las pantallas de SICaP son de React: se rehacen, no se copian.
- El Gantt de SICaP maneja un solo proyecto y sus funciones no controlan quién las llama: rehacerlo con proyectos y permisos.
- Se sacan de SICaP recién cuando acá funcionen.
- **Decidido (2026-12-13):** los tableros usan las mismas tablas y funciones `kanban_*` que SICaP, así no se duplican. Detalle en `docs/modulos/tableros.md`.

## Por decidir

- Nombre de la app.
- Qué entra en la primera versión.
- Si hará falta un segundo rol de administración. Ya creado (2026-12-12): rol `PLANIFICACION_GESTION` (nació como `USUARIO_PLANIFICACION`), app `planificacion`, módulo "Mapas mentales".
- Quiénes la van a usar.
- Cómo comparten tareas los tableros (`kanban_*`, decidido el 2026-12-13) con el calendario, el Gantt y el mapa.
- Dónde se publica y en qué dirección.
- Versión para celular.

## Estado al 2026-12-13

Detalle en `docs/CONTEXTO.md`. Todo sin commit.

- Hecho: ingreso, "Mis mapas", editor de mapas mentales, compartir y el aviso de quién más está en el mapa.
- En la base: `sql/001` a `005` aplicados.
- Menú superior con un menú por módulo y acceso por acción.
- Tableros programados y probados con datos simulados; `sql/006` aplicado; falta probar con datos reales.
- Falta en los mapas: cambios en vivo (etapa 2), fechas en las cajas y cajas sueltas.
