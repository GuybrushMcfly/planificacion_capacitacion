# Planificación de Capacitación: contexto para IA

App de planificación (mapas mentales, tareas, calendario y más) para el equipo de capacitación. Es una app aparte de SICaP que usa **la misma base de Supabase**. Qué se quiere construir: [docs/INTENCION.md](docs/INTENCION.md). Leerlo antes de diseñar o programar. Estado actual, base de datos y cómo nombrar tablas y funciones: [docs/CONTEXTO.md](docs/CONTEXTO.md).

## Repo maestro: sicap-next

Esta app usa la misma base Supabase que SICaP. `sicap-next` (carpeta hermana `../sicap-next`) es el **repo maestro**: ante cualquier duda sobre la base, el login, la sesión, los permisos, Turnstile o la seguridad, revisar ahí **antes** de responder o cambiar algo.

- `../sicap-next/CLAUDE.md`: reglas generales, login y sesión.
- `../sicap-next/.claude/raw/seguridad.md`: modelo de seguridad, hallazgos abiertos y el CAPTCHA pendiente de Supabase Auth (sección 9).
- **Plan futuro, CAPTCHA en Supabase Auth (sin activar):** esta app va a tener que mandar el código de Turnstile a Supabase (`signInWithPassword` con `options: { captchaToken }`), resolver la doble verificación y pasar al widget único. Si se activa sin eso, nadie puede ingresar. Plan completo en la sección 9 de `seguridad.md`.
- La documentación son pistas: lo de la base se confirma en Supabase, y no se modifica nada ahí sin autorización.

## Regla máxima: no modificar Supabase sin pedirlo

La base es la de producción de SICaP y la comparten varias apps.

- **Nunca** crear, cambiar ni borrar tablas, funciones, policies, permisos, roles, datos, triggers ni buckets sin mostrar antes el SQL y recibir autorización explícita.
- Las consultas de solo lectura no requieren permiso.
- La base manda, la documentación no: verificar en Supabase antes de afirmar cómo funciona algo.

## Regla: anotar todos los cambios, siempre

Ningún cambio queda sin registrar. La documentación se actualiza **en la misma tarea**, no después, aunque no se pida.

| Qué cambió                                                                       | Dónde se anota                                                                                                            |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Regla, convención, componente reutilizable o forma de trabajar                   | este `CLAUDE.md`                                                                                                          |
| Estado general, base de datos, qué está hecho, qué se probó y qué falta          | `docs/CONTEXTO.md`                                                                                                        |
| Algo de una herramienta (pantallas, acciones, roles, reglas, errores corregidos) | `docs/modulos/<herramienta>.md`                                                                                           |
| Cualquier SQL                                                                    | `sql/NNN-nombre.sql`, con fecha y si está aplicado o pendiente                                                            |
| Algo para más adelante (error, mejora, idea, deuda)                              | `docs/backlog.md`                                                                                                         |
| Rol, módulo, acción o permiso                                                    | además, avisar para actualizar `sicap-next` (`.claude/raw/rbac.md`, `modulos-acciones.md` y `npm run verificar-permisos`) |

- Anotar con fecha y con el porqué de las decisiones, no solo el qué.
- Distinguir lo verificado de lo que no se probó.
- Si un documento quedó viejo, corregirlo; no agregar una nota que lo contradiga.
- Nunca nombres, CUIL ni mails de personas.

## Ficha por módulo (`docs/modulos/<módulo>.md`)

Cada módulo tiene su inventario vivo. Se lee antes de trabajar en él y se actualiza cada vez que algo cambia. Refleja lo que existe hoy, verificado en el código y en la base, no lo planeado. Se crea con el módulo.

Secciones, en este orden:

1. **Pantallas:** ruta, archivos, acción que exige y si está hecha o pendiente.
2. **Permisos:** qué rol tiene qué acción (mirado en `roles_acciones`) y qué depende de ser dueño o miembro.
3. **Datos:** tablas, funciones (qué hacen y qué permiso piden), policies y archivos de `sql/`.
4. **Reglas y estados:** reglas de negocio, estados posibles y dónde se bloquea o habilita cada cosa (archivo y función).
5. **Errores ya corregidos,** con fecha y causa, para no reintroducirlos.
6. **Inconsistencias y pendientes,** aunque no se corrijan en el momento.
7. **Checklist** de lo que hay que revisar al tocar el módulo.

## Cómo armamos cada herramienta

Mismo esquema que SICaP:

- **Un módulo por herramienta** (no uno por app), con acciones `Ver <algo>` y `Agregar <algo>`. Editar y borrar no son acciones: dependen de ser dueño o editor del elemento.
- **Roles** `PLANIFICACION_<...>`, que se suman. El código pregunta por **acción**, nunca por rol.
- Al crear una acción, un trigger la asigna a todos los roles que ya tienen el módulo: revisar y recortar.
- El menú superior sale de `v_menu_usuario`. Cada acción nueva necesita su destino en `DESTINOS` (`src/lib/menu.ts`) y estar `habilitada`.
- Cada pantalla y endpoint controla el permiso en el servidor.
- Base: leer por policies, escribir por funciones.

Orden para una herramienta nueva:

1. Acordar el nombre del módulo y sus acciones.
2. Mostrar el SQL (tablas, funciones con nombre aprobado, permisos) y esperar el OK.
3. Verificar en la base que quedó aplicado.
4. Tipos, código de servidor, componentes, pantalla y destino en el menú.
5. `check`, `lint` y `build`.
6. Anotar todo según la tabla de arriba.

## Stack

- SvelteKit **3** (versión nueva: confirmar en la documentación oficial antes de usar una API; las otras apps están en la 2), Svelte 5 en modo runes, TypeScript.
- Tailwind CSS 4 (sin `tailwind.config`, configuración en `src/routes/layout.css`).
- El tipo `Handle` se importa de `@sveltejs/kit/hooks`.
- Variables de entorno: se declaran en `src/env.ts` (`defineEnvVars`) y se importan de `$app/env/public` o `$app/env/private`.
- Imports internos con `#lib/...`, con la extensión (`#lib/cuil.ts`). La configuración de SvelteKit está en `vite.config.ts` (no hay `svelte.config.js`).
- Instalado: `mind-elixir` (mapas mentales), `@event-calendar/core`, `svelte-dnd-action` (arrastrar), `@supabase/ssr`, `@supabase/supabase-js`, `@lucide/svelte`, `@fontsource/inter`, `@fontsource/montserrat` y `montserrat-alternates` (pantalla de ingreso).
- Hosting sin decidir: está `adapter-auto`. Cambiar el adapter cuando se elija.

Comandos: `npm run dev`, `npm run check`, `npm run lint`, `npm run build`. Antes de dar algo por terminado, `check`, `lint` y `build` sin errores.

## Base de datos

- Toda tabla nueva se llama `planificacion_<nombre>`.
- **Excepción, Tableros** (2026-12-13, pedido del dueño): usan las tablas y funciones `kanban_*` de SICaP para no duplicar tableros. No crear `planificacion_*` para eso. Un cambio en ellas afecta a SICaP.
- Las tablas de una misma herramienta llevan su nombre como prefijo. Mapas: `planificacion_mapas`, `planificacion_mapas_miembros`, `planificacion_mapas_nodos`. Las tareas son comunes a varias vistas y van aparte: `planificacion_tareas`.
- Toda tabla nace con RLS y sus policies. **Ojo:** en este proyecto las tablas y funciones nuevas nacen con permisos para `anon` y `authenticated`: quitarlos a mano en el alta.
- **Estar logueado no alcanza:** en la base hay más de mil usuarios, incluidos los del portal Campus. Toda regla exige la acción de la app (`tiene_accion`) **y** ser dueño o miembro del elemento.
- Policies siempre con el envoltorio `(select ...)`: `(select auth.uid())`, `(select tiene_permiso(...))`.
- Funciones: `planificacion_<verbo>_<objeto>` (verbos: buscar, listar, obtener, guardar, eliminar), nombre aprobado antes de escribirlas, `SECURITY DEFINER`, `SET search_path TO 'public'`, control de permiso en la primera línea y `REVOKE EXECUTE ... FROM public, anon`.
- El usuario se toma de `auth.uid()`, nunca de un parámetro.

## Acceso y login

- Mismo CUIL y contraseña que SICaP. En la base ya existen la app `planificacion`, el módulo "Mapas mentales" (acciones "Ver mapas" y "Agregar mapa") y el rol `PLANIFICACION_GESTION`; también el módulo "Tableros" (acciones "Mis tableros", "Gestionar tableros" y "Análisis tableros"), para ese rol y para `PLANIFICACION_TABLEROS`, que solo entra a Tableros.
- Tomar como modelo `portal_consulta_sveltekit` (carpeta hermana): `src/hooks.server.ts`, `src/lib/{supabase,auth,loginIntentos,registroLogin,turnstile,requerirAccion}.ts`.
- `validar_login` se llama solo con la clave de servicio y sin cookies.
- El intento de login se reserva antes de probar la contraseña (`login_reservar_intento`).
- La sesión usa la tabla `sesiones_activas`: admite una por usuario entre todas las apps, así que entrar acá cierra la de SICaP.
- Toda pantalla valida el acceso en el servidor. Ocultar un botón no es proteger.
- La clave de servicio solo en código de servidor. No devolver errores de la base al navegador.
- Ningún secreto en el repositorio: van en `.env.local` (ver `.env.example`), con nombres `PUBLIC_...`, no `NEXT_PUBLIC_...`. En local, las dos claves de Turnstile van comentadas.

## Modales

Nunca `confirm()` ni `alert()` del navegador. Usar los de `src/lib/ui/`.

**Todo aviso o confirmación usa el mismo modal** (encabezado de color con ícono grande en un círculo, texto centrado): `FeedbackModal` si es un aviso con un solo botón, `ConfirmFeedbackModal` si hay que elegir. Lo pidió el dueño (2026-12-13). La excepción son las novedades al ingresar (`NovedadesModal`).

- Toda confirmación (eliminar, quitar acceso, descartar cambios): `ConfirmFeedbackModal`. Si se pierde algo, en rojo (`variante="error"`) y con `focoInicial="cancelar"`; el mensaje dice qué se pierde.
- El nombre de lo afectado va **dentro de la frase**, no en un recuadro aparte: en `ConfirmFeedbackModal` se escribe `%s` en `mensaje` y se pasa `destacado`. Se ve en mayúsculas, en negrita y rojo (solo a la vista: el dato no cambia). Lo pidió el dueño (2026-12-14).
- `ConfirmDialog` (copia del de SICaP) no se usa: el dueño prefiere el anterior. No sumarlo sin preguntarle.
- Formularios y paneles (no avisos): `Ventana`, con encabezado azul `#1f4f66`, el color principal de la app junto con los grises `slate` (2026-12-14).
- Salir con cambios sin guardar: `DialogoSalirSinGuardar`.
- Resultado de una acción (éxito, error, información, advertencia): `FeedbackModal`.

La única excepción es el aviso al cerrar o recargar la pestaña, que lo pone el navegador.

## Convenciones

- Textos en español rioplatense (vos). Sin emojis. Íconos de Lucide.
- Fechas en hora de Argentina. No usar `new Date('AAAA-MM-DD')` (resta un día).
- Fuente Inter.
- Paleta y encabezado: los de `cursos_campus` (su `CLAUDE.md`, secciones 10 y 12), pedido del dueño (2026-12-14). Azul `#1f4f66` (encabezado, modales `Ventana`, botones principales), oscuro `#173d50`, línea naranja `#f3722c` bajo el encabezado, amarillo `#f9c74f` (ícono de usuario y "Cerrar sesión", con letra `#173d50`). Sin letra blanca sobre naranja ni amarillo.
- Las pantallas usan todo el ancho (sin `max-w-*` en `main`) y se adaptan al tamaño de la ventana (pedido del dueño para Tableros, 2026-12-13). "Mis mapas" todavía tiene ancho máximo.
- Commit y push solo cuando se pide.
