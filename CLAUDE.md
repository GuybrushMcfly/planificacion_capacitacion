# Planificación de Capacitación: contexto para IA

App de planificación (mapas mentales, tareas, calendario y más) para el equipo de capacitación. Es una app aparte de SICaP que usa **la misma base de Supabase**. Qué se quiere construir: [docs/INTENCION.md](docs/INTENCION.md). Leerlo antes de diseñar o programar.

## Regla máxima: no modificar Supabase sin pedirlo

La base es la de producción de SICaP y la comparten varias apps.

- **Nunca** crear, cambiar ni borrar tablas, funciones, policies, permisos, roles, datos, triggers ni buckets sin mostrar antes el SQL y recibir autorización explícita.
- Las consultas de solo lectura no requieren permiso.
- La base manda, la documentación no: verificar en Supabase antes de afirmar cómo funciona algo.

## Stack

- SvelteKit **3** (versión nueva: confirmar en la documentación oficial antes de usar una API; las otras apps están en la 2), Svelte 5 en modo runes, TypeScript.
- Tailwind CSS 4 (sin `tailwind.config`, configuración en `src/routes/layout.css`).
- Imports internos con `#lib/...`. La configuración de SvelteKit está en `vite.config.ts` (no hay `svelte.config.js`).
- Instalado: `mind-elixir` (mapas mentales), `@event-calendar/core`, `svelte-dnd-action` (arrastrar), `@supabase/ssr`, `@supabase/supabase-js`, `@lucide/svelte`, `@fontsource/inter`.
- Hosting sin decidir: está `adapter-auto`. Cambiar el adapter cuando se elija.

Comandos: `npm run dev`, `npm run check`, `npm run lint`, `npm run build`. Antes de dar algo por terminado, `check`, `lint` y `build` sin errores.

## Base de datos

- Toda tabla nueva se llama `planificacion_<nombre>`.
- Toda tabla nace con RLS y sus policies. **Ojo:** en este proyecto las tablas y funciones nuevas nacen con permisos para `anon` y `authenticated`: quitarlos a mano en el alta.
- **Estar logueado no alcanza:** en la base hay más de mil usuarios, incluidos los del portal Campus. Toda regla exige el rol de la app **y** ser dueño o miembro del elemento.
- Policies siempre con el envoltorio `(select ...)`: `(select auth.uid())`, `(select tiene_permiso(...))`.
- Funciones: `planificacion_<verbo>_<objeto>` (verbos: buscar, listar, obtener, guardar, eliminar), nombre aprobado antes de escribirlas, `SECURITY DEFINER`, `SET search_path TO 'public'`, control de permiso en la primera línea y `REVOKE EXECUTE ... FROM public, anon`.
- El usuario se toma de `auth.uid()`, nunca de un parámetro.

## Acceso y login

- Mismo CUIL y contraseña que SICaP. La app se da de alta en `apps` (`app_id` propuesto: `planificacion`) con su rol.
- Tomar como modelo `portal_consulta_sveltekit` (carpeta hermana): `src/hooks.server.ts`, `src/lib/{supabase,auth,loginIntentos,registroLogin,turnstile,requerirAccion}.ts`.
- `validar_login` se llama solo con la clave de servicio y sin cookies.
- El intento de login se reserva antes de probar la contraseña (`login_reservar_intento`).
- La sesión usa la tabla `sesiones_activas` (una por usuario): verificar qué pasa al estar en SICaP y en esta app a la vez antes de implementar.
- Toda pantalla valida el acceso en el servidor. Ocultar un botón no es proteger.
- La clave de servicio solo en código de servidor. No devolver errores de la base al navegador.
- Ningún secreto en el repositorio: van en `.env` (ver `.env.example`).

## Convenciones

- Textos en español rioplatense (vos). Sin emojis. Íconos de Lucide.
- Fechas en hora de Argentina. No usar `new Date('AAAA-MM-DD')` (resta un día).
- Fuente Inter.
- Commit y push solo cuando se pide.
