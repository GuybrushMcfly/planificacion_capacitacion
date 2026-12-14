# Contexto para seguir el trabajo

Estado al 2026-12-13. Complementa a `CLAUDE.md` (reglas) y `docs/INTENCION.md` (qué se quiere). Lo de la base se verificó el 2026-12-12 y 13; **volver a verificarlo antes de afirmarlo**.

## El proyecto

App de planificación del área de capacitación: mapas mentales parecidos a MindMeister, y después Kanban, calendario, Gantt, notas y el resto (todo lo de `INTENCION.md` está pedido, por etapas). App aparte de SICaP (`sicap-next`, Next.js), con **la misma base de Supabase**. Apps hermanas útiles como referencia: `tramos_dashboard` y `portal_consulta_sveltekit`.

## Supabase

Proyecto `ekgliqxuprkiugsuyfno`. Es la base de producción.

### Rol y acceso (ya creado)

La tabla es lo de Mapas mentales. Para Tableros, ver `sql/006` más abajo.

| Objeto                              | Valor                        |
| ----------------------------------- | ---------------------------- |
| `apps.id`                           | `planificacion`              |
| Módulo (`apps_modulos`)             | "Mapas mentales"             |
| Acciones (`modulos_acciones`)       | "Ver mapas" y "Agregar mapa" |
| Rol (`roles.codigo`)                | `PLANIFICACION_GESTION`      |
| Acciones del rol (`roles_acciones`) | las dos                      |
| Usuarios con el rol                 | 1 (el dueño del proyecto)    |
| Filas en `rls_permisos`             | ninguna                      |

El acceso se da asignando un rol con acciones de la app (`roles_usuarios`); SICaP lo puede hacer desde Gestionar permisos. Si se crea otro rol, mostrar el SQL antes. El rol se llamaba `USUARIO_PLANIFICACION` hasta el 2026-12-13 (`sql/004`): los scripts 001 y 002 muestran el nombre anterior.

**La app pregunta por acción, no por rol.** Entra quien tiene alguna acción de la app (`v_menu_usuario`, filtrada por `usuario_id` y `app_id`). "Ver mapas" da las pantallas y la API de mapas; "Agregar mapa", crear. Editar un mapa existente depende de ser dueño o editor. `validar_login` mira el módulo (`roles_modulos`), así que el ingreso controla además las acciones.

**Menú superior** (`lib/MenuSuperior.svelte`, `lib/menu.ts`): cada módulo es un menú y sus acciones los ítems, leídos de la base. Para una acción nueva, agregar su destino en `DESTINOS`; sin destino, o si no está `habilitada`, aparece deshabilitada.

**Novedades:** al ingresar se muestran los avisos sin leer de la app (`novedades_pendientes('planificacion')`, que ya existe en la base) y "Entendido" los marca como leídos (`api/novedades/leer` → `novedades_marcar_leidas`). El 2026-12-13 no había ninguna cargada para esta app.

### Aplicado en la base

Los seis archivos de `sql/` están **aplicados** y se verificó que coinciden con la base (RLS y policies activas, `authenticated` solo lee las tablas, `anon` sin acceso).

| Archivo                  | Para qué                                                     |
| ------------------------ | ------------------------------------------------------------ |
| `001-mapas.sql`          | tablas de mapas, sus policies y las funciones principales    |
| `002-mapas-miembros.sql` | funciones para compartir                                     |
| `003-mapas-canal.sql`    | canal privado en vivo por mapa (`realtime.messages`)         |
| `004-rol-gestion.sql`    | nombre nuevo del rol                                         |
| `005-mapas-acciones.sql` | módulo, 2 acciones y 4 funciones que preguntan por la acción |

El detalle de tablas y funciones está en [modulos/mapas-mentales.md](modulos/mapas-mentales.md).

`006-tableros-permisos.sql` (aplicado el 2026-12-13) creó el módulo "Tableros" y sus 3 acciones para `PLANIFICACION_GESTION` y `PLANIFICACION_TABLEROS`; ese día cada rol tenía un usuario.

**Tableros** usa las tablas y funciones `kanban_*` de SICaP: no hay `planificacion_*` para esto (pedido del dueño, 2026-12-13, para no duplicar tableros).

### Cómo organizar tablas y funciones

- Prefijo por herramienta: `planificacion_mapas_*`.
- Funciones `planificacion_<herramienta>_<verbo>[_<objeto>]`. Verbos: `buscar`, `listar`, `obtener`, `guardar`, `eliminar`. **El nombre se aprueba antes de escribirla**; no crear una "versión 2" al lado.
- Función: `SECURITY DEFINER`, `SET search_path TO 'public'`, control de permiso en la primera línea (nunca comentado), usuario desde `auth.uid()`, mensajes propios con prefijo `PLANIFICACION: ` (es lo único que el servidor muestra), `REVOKE EXECUTE ... FROM public, anon`.
- Tabla: RLS desde el alta. Leer por policies; escribir por funciones.
- Policies con `(select ...)` y exigiendo la acción de la app **y** ser miembro. Estar logueado no alcanza: hay más de mil usuarios.
- **Las tablas, funciones y secuencias nuevas en `public` nacen con todos los permisos para `anon` y `authenticated`** (verificado en los permisos por defecto). Quitarlos en el mismo script.
- `tiene_rol(codigo)` existe y la puede ejecutar `authenticated`. No tiene `search_path` fijo.
- Guardar cada SQL en `sql/NNN-nombre.sql`.

## Instalado

SvelteKit 3, Svelte 5, TypeScript, Tailwind 4, `mind-elixir`, `svelte-dnd-action`, `@event-calendar/core`, `@supabase/ssr`, `@supabase/supabase-js`, `@lucide/svelte`, fuentes Inter, Montserrat y Montserrat Alternates, ESLint y Prettier.

Sin instalar (al llegar su etapa): `@svar-ui/svelte-gantt`, `@svar-ui/svelte-grid` o `@tanstack/table-core`, `@tiptap/core`, `@xyflow/svelte`, `svelte-konva`, `vis-timeline`, `layerchart`, `shadcn-svelte`. SVAR hoy no se usa: el mapa es `mind-elixir`.

## Hecho (sin commit; el único commit es el inicial)

**Base de la app**

- Ingreso con CUIL y contraseña de SICaP (`routes/login`, `routes/logout`, `hooks.server.ts`, `lib/server/`), cierre por inactividad y logo "capacitación y carrera".
- `.gitignore`: `.env.local` quedaba afuera de lo ignorado y podía subirse; corregido. No llegó a ningún commit.
- Menú superior armado con las acciones de la persona, y acceso por acción.
- (2026-12-13) Subtítulo del ingreso: "Organización y seguimiento de tareas", elegido por el dueño. El anterior nombraba las herramientas.
- (2026-12-13) Turnstile: si Cloudflare rechaza la verificación, el motivo queda en el registro del servidor (`[turnstile] rechazado:`), como en las apps hermanas. Sin probar todavía con un rechazo real.

- Modales propios en `lib/ui/` y novedades al ingresar (2026-12-13).

## Modales

Desde el 2026-12-13 no se usa `confirm()` ni `alert()` del navegador. Los componentes de `lib/ui/` copian los de SICaP (`components/ui/`), sobre un `<dialog>` nativo (`Dialogo.svelte`: foco en el elemento con `data-foco`).

| Componente               | Para qué                                                            | Se usa hoy en                          |
| ------------------------ | ------------------------------------------------------------------- | -------------------------------------- |
| `FeedbackModal`          | aviso de éxito, error, información o advertencia; un botón          | todavía en ningún lado                 |
| `ConfirmFeedbackModal`   | toda confirmación; en rojo y con foco en Cancelar si se pierde algo | eliminar mapa, quitar acceso, recargar |
| `ConfirmDialog`          | la versión de SICaP con más detalle; el dueño prefiere la anterior  | en ningún lado                         |
| `DialogoSalirSinGuardar` | salir de una pantalla con cambios sin guardar                       | editor de mapas                        |
| `NovedadesModal`         | avisos al ingresar                                                  | layout                                 |

Desde el 2026-12-14, por pedido del dueño, el nombre de lo afectado va dentro de la frase y en mayúsculas (antes iba abajo, en un recuadro). Cambiado en todas las confirmaciones con nombre; no se probó en el navegador.

Las confirmaciones van con `ConfirmFeedbackModal` porque el dueño lo prefirió al ver el `ConfirmDialog`, en eliminar y en salir sin guardar (2026-12-13). Desde el 2026-12-13, por pedido del dueño, todo aviso nuevo usa ese mismo aspecto (`FeedbackModal` o `ConfirmFeedbackModal`); la regla está en `CLAUDE.md`. Al cerrar o recargar la pestaña, y al cerrar sesión o crear un mapa desde el menú con cambios sin guardar, aparece el aviso propio del navegador: no se puede reemplazar.

**Mapas mentales:** crear, editar, compartir y ver quién más está. Inventario en [modulos/mapas-mentales.md](modulos/mapas-mentales.md).

**Tableros (2026-12-13):** "Mis tableros", "Gestionar tableros" (lista y tablero) y "Análisis tableros". El tablero tiene vistas Tablero, Lista y Calendario. Probado solo con ingreso y base simulados. Inventario y pruebas en [modulos/tableros.md](modulos/tableros.md).

## Qué se probó

- `check`, `lint` y `build` sin errores (2026-12-13).
- Menú superior y acceso por acción: probados en el navegador con ingreso y menú simulados (2026-12-13). Falta verlos con el ingreso real.
- Lo probado de cada herramienta está en su documento de `modulos/`.

- Modales, novedades e ingreso: probados en el navegador con ingreso y datos simulados (2026-12-13).

**Error corregido (2026-12-13):** después de ingresar, el menú quedaba vacío hasta recargar, porque se navegaba al inicio sin volver a leer el layout. El ingreso usa `goto(..., { invalidateAll: true })`.

## Detalles que ya costaron

- SvelteKit 3: variables en `src/env.ts`; se importan de `$app/env/public` o `private`; imports `#lib/...` con extensión; `Handle` de `@sveltejs/kit/hooks`.
- `.env.local` usa `PUBLIC_...` (no `NEXT_PUBLIC_...`). En local, las dos claves de Turnstile van comentadas: las de SICaP están atadas a su dominio.
- `sesiones_activas` admite una sesión por usuario entre todas las apps: entrar acá cierra SICaP.
- "Allow public access" de Realtime no se desactivó: es un ajuste global de la base compartida.
- Editar `.env.local`, `node_modules` o la base desde pruebas: no. Para probar sin ingreso se usó una copia en la carpeta temporal, con `hooks.server.ts` reemplazado.

## Falta

En [backlog.md](backlog.md).

## Cómo trabaja el dueño

Español rioplatense, respuestas cortas y claras. Nada en Supabase sin mostrar el SQL y recibir OK. Commit y push solo si los pide. No escribir nombres ni CUIL de personas en los documentos.

## Estilo (2026-12-14)

Por pedido del dueño se tomó el de `cursos_campus`: encabezado azul con línea naranja, logo para fondo oscuro, nombre del usuario (`get_mis_datos_inicio`, decorativo) y "Cerrar sesión" amarillo; el azul `#3b556e` pasó a `#1f4f66`. Quedaron igual el ingreso y el color "Azul oscuro" de las cajas de los mapas. Sin probar en el navegador.
