-- ============================================================
-- El rol USUARIO_PLANIFICACION pasa a ser PLANIFICACION_GESTION.
-- Aplicado en la base (verificado el 2026-12-13).
-- La asignación a las personas no cambia (va por el id del rol).
-- ============================================================
begin;

update public.roles
set codigo = 'PLANIFICACION_GESTION',
    nombre = 'Planificación Gestión',
    descripcion = 'Gestión de la app de planificación: usa todas sus herramientas'
where codigo = 'USUARIO_PLANIFICACION';

-- Cambia el código del rol dentro de las 4 funciones, sin tocar el resto
do $$
declare
  f record;
begin
  for f in
    select p.oid from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.proname in ('planificacion_mapas_obtener_rol', 'planificacion_mapas_guardar',
                        'planificacion_mapas_listar_usuarios', 'planificacion_mapas_guardar_miembro')
  loop
    execute replace(pg_get_functiondef(f.oid), 'USUARIO_PLANIFICACION', 'PLANIFICACION_GESTION');
  end loop;
end $$;

commit;
