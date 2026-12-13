-- ============================================================
-- Compartir mapas. Aplicado en la base (verificado el 2026-12-12).
-- No crea ni cambia tablas. No devuelve CUIL ni mail.
-- ============================================================
begin;

-- Personas con el rol de la app, para elegir a quién agregar (solo quien creó el mapa)
create function public.planificacion_mapas_listar_usuarios(p_mapa_id uuid)
returns table (usuario_id uuid, nombre text)
language plpgsql stable security definer
set search_path to 'public'
as $$
begin
  if planificacion_mapas_obtener_rol(p_mapa_id) is distinct from 'dueno' then
    raise exception 'PLANIFICACION: No autorizado';
  end if;
  return query
    select u.id,
           coalesce(a.apellido_nombre, concat_ws(', ', a.apellido, a.nombre))
    from roles_usuarios ru
    join roles r on r.id = ru.rol_id and r.codigo = 'USUARIO_PLANIFICACION'
    join usuarios u on u.id = ru.usuario_id and u.activo is not false
    join agentes a on a.cuil = u.cuil
    where u.id <> auth.uid()
    order by 2;
end $$;

-- Quiénes tienen acceso a un mapa (cualquier miembro)
create function public.planificacion_mapas_listar_miembros(p_mapa_id uuid)
returns table (usuario_id uuid, nombre text, rol text)
language plpgsql stable security definer
set search_path to 'public'
as $$
begin
  if planificacion_mapas_obtener_rol(p_mapa_id) is null then
    raise exception 'PLANIFICACION: No autorizado';
  end if;
  return query
    select m.usuario_id,
           coalesce(a.apellido_nombre, concat_ws(', ', a.apellido, a.nombre)),
           m.rol
    from planificacion_mapas_miembros m
    join usuarios u on u.id = m.usuario_id
    join agentes a on a.cuil = u.cuil
    where m.mapa_id = p_mapa_id
    order by (m.rol <> 'dueno'), 2;
end $$;

-- Agregar a alguien o cambiarle el permiso (solo quien creó el mapa)
create function public.planificacion_mapas_guardar_miembro(
  p_mapa_id uuid,
  p_usuario_id uuid,
  p_rol text
)
returns void
language plpgsql security definer
set search_path to 'public'
as $$
begin
  if planificacion_mapas_obtener_rol(p_mapa_id) is distinct from 'dueno' then
    raise exception 'PLANIFICACION: No autorizado';
  end if;
  if p_rol is null or p_rol not in ('editor', 'lector') then
    raise exception 'PLANIFICACION: Permiso inválido';
  end if;
  if p_usuario_id = auth.uid() then
    raise exception 'PLANIFICACION: No se puede cambiar el permiso de quien creó el mapa';
  end if;
  if not exists (
    select 1
    from roles_usuarios ru
    join roles r on r.id = ru.rol_id and r.codigo = 'USUARIO_PLANIFICACION'
    join usuarios u on u.id = ru.usuario_id and u.activo is not false
    where ru.usuario_id = p_usuario_id
  ) then
    raise exception 'PLANIFICACION: Esa persona no tiene acceso a Planificación';
  end if;

  insert into planificacion_mapas_miembros (mapa_id, usuario_id, rol)
  values (p_mapa_id, p_usuario_id, p_rol)
  on conflict (mapa_id, usuario_id) do update set rol = excluded.rol;
end $$;

-- Quitar el acceso (solo quien creó el mapa, y nunca a sí mismo)
create function public.planificacion_mapas_eliminar_miembro(p_mapa_id uuid, p_usuario_id uuid)
returns void
language plpgsql security definer
set search_path to 'public'
as $$
begin
  if planificacion_mapas_obtener_rol(p_mapa_id) is distinct from 'dueno' then
    raise exception 'PLANIFICACION: No autorizado';
  end if;
  delete from planificacion_mapas_miembros m
  where m.mapa_id = p_mapa_id
    and m.usuario_id = p_usuario_id
    and m.rol <> 'dueno';
end $$;

revoke execute on function
  public.planificacion_mapas_listar_usuarios(uuid),
  public.planificacion_mapas_listar_miembros(uuid),
  public.planificacion_mapas_guardar_miembro(uuid, uuid, text),
  public.planificacion_mapas_eliminar_miembro(uuid, uuid)
  from public, anon;
grant execute on function
  public.planificacion_mapas_listar_usuarios(uuid),
  public.planificacion_mapas_listar_miembros(uuid),
  public.planificacion_mapas_guardar_miembro(uuid, uuid, text),
  public.planificacion_mapas_eliminar_miembro(uuid, uuid)
  to authenticated;

commit;
