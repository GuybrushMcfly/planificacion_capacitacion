-- 006: módulo "Tableros" en la app planificacion
-- Fecha: 2026-12-13
-- Estado: APLICADO (2026-12-13, verificado en la base: 6 filas)
--
-- Qué hace:
--   * crea el módulo "Tableros" con las acciones "Mis tableros", "Gestionar tableros"
--     y "Análisis tableros" (las mismas que SICaP);
--   * lo asigna a PLANIFICACION_GESTION y PLANIFICACION_TABLEROS. El trigger
--     asignar_acciones_al_agregar_modulo les da las tres acciones.
--
-- Efecto: quien tenga PLANIFICACION_TABLEROS pasa a poder entrar a esta app (solo a Tableros).
-- No toca tablas, funciones, policies ni permisos de datos (rls_permisos ya los tiene).

begin;

-- apps_modulos.id no tiene valor por defecto: hay que darlo.
insert into public.apps_modulos (id, app_id, nombre, descripcion)
select gen_random_uuid(), 'planificacion', 'Tableros', 'Tableros de tareas (compartidos con SICaP)'
where not exists (
	select 1 from public.apps_modulos where app_id = 'planificacion' and nombre = 'Tableros'
);

insert into public.modulos_acciones (modulo_id, nombre, descripcion, nombre_menu, estado)
select m.id, a.nombre, a.descripcion, a.nombre, 'habilitada'
from public.apps_modulos m
cross join (
	values
		('Mis tableros', 'Ver los tableros propios, las tareas asignadas y la actividad'),
		('Gestionar tableros', 'Crear, abrir y administrar tableros'),
		('Análisis tableros', 'Ver las métricas de cada tablero')
) as a (nombre, descripcion)
where m.app_id = 'planificacion' and m.nombre = 'Tableros'
on conflict (modulo_id, nombre) do nothing;

insert into public.roles_modulos (rol_id, modulo_id)
select r.id, m.id
from public.roles r
cross join public.apps_modulos m
where r.codigo in ('PLANIFICACION_GESTION', 'PLANIFICACION_TABLEROS')
	and m.app_id = 'planificacion'
	and m.nombre = 'Tableros'
on conflict (rol_id, modulo_id) do nothing;

commit;

-- Verificación (tienen que salir 6 filas: 2 roles por 3 acciones)
-- select r.codigo, ma.nombre
-- from public.roles_acciones ra
-- join public.roles r on r.id = ra.rol_id
-- join public.modulos_acciones ma on ma.id = ra.accion_id
-- join public.apps_modulos m on m.id = ma.modulo_id
-- where m.app_id = 'planificacion' and m.nombre = 'Tableros'
-- order by 1, 2;
