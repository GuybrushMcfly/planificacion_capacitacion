-- ============================================================
-- El modulo pasa a ser la herramienta ("Mapas mentales") con dos
-- acciones, y las funciones preguntan por la accion, no por el rol.
-- Aplicado el 2026-12-13.
-- ============================================================
begin;

-- Se renombra el modulo existente: conserva su asignacion al rol
update public.apps_modulos
set nombre = 'Mapas mentales',
    descripcion = 'Armar y compartir mapas mentales'
where app_id = 'planificacion' and nombre = 'Planificación';

-- El trigger asigna cada accion a los roles que tienen el modulo
insert into public.modulos_acciones (modulo_id, nombre, nombre_menu, descripcion, estado)
select am.id, v.nombre, v.nombre, v.descripcion, 'habilitada'
from public.apps_modulos am
cross join (values
  ('Ver mapas', 'Entrar a Mapas mentales y abrir los mapas propios y compartidos'),
  ('Agregar mapa', 'Crear mapas nuevos')
) as v(nombre, descripcion)
where am.app_id = 'planificacion' and am.nombre = 'Mapas mentales';

create or replace function public.planificacion_mapas_obtener_rol(p_mapa_id uuid)
returns text
language sql stable security definer
set search_path to 'public'
as $$
  select m.rol
  from planificacion_mapas_miembros m
  where m.mapa_id = p_mapa_id
    and m.usuario_id = auth.uid()
    and tiene_accion('Mapas mentales', 'Ver mapas')
$$;

create or replace function public.planificacion_mapas_guardar(
  p_mapa_id uuid,
  p_titulo text,
  p_nodos jsonb,
  p_flechas jsonb default '[]',
  p_resumenes jsonb default '[]',
  p_modificado_en timestamptz default null,
  p_tema text default 'lila'
)
returns table (mapa_id uuid, modificado_en timestamptz)
language plpgsql security definer
set search_path to 'public'
as $$
#variable_conflict use_column
declare
  v_id uuid := p_mapa_id;
  v_ahora timestamptz := clock_timestamp();
  v_anterior timestamptz;
begin
  if not tiene_accion('Mapas mentales', 'Ver mapas') then
    raise exception 'PLANIFICACION: No autorizado';
  end if;
  if jsonb_typeof(p_nodos) is distinct from 'array'
     or jsonb_array_length(p_nodos) not between 1 and 2000 then
    raise exception 'PLANIFICACION: El mapa tiene que tener entre 1 y 2000 cajas';
  end if;

  if v_id is null then
    if not tiene_accion('Mapas mentales', 'Agregar mapa') then
      raise exception 'PLANIFICACION: No autorizado';
    end if;
    insert into planificacion_mapas (titulo, tema, creado_por, modificado_por, modificado_en)
    values (p_titulo, p_tema, auth.uid(), auth.uid(), v_ahora)
    returning id into v_id;
    insert into planificacion_mapas_miembros (mapa_id, usuario_id, rol)
    values (v_id, auth.uid(), 'dueno');
  else
    if coalesce(planificacion_mapas_obtener_rol(v_id), '') not in ('dueno', 'editor') then
      raise exception 'PLANIFICACION: No autorizado';
    end if;
    select m.modificado_en into v_anterior
    from planificacion_mapas m where m.id = v_id and not m.archivado
    for update;
    if not found then
      raise exception 'PLANIFICACION: El mapa no existe';
    end if;
    if v_anterior is distinct from p_modificado_en then
      raise exception 'PLANIFICACION: Otra persona guardó este mapa. Recargá antes de guardar';
    end if;
  end if;

  insert into planificacion_mapas_nodos
    (mapa_id, id, padre_id, texto, orden, lado, plegado, estilo, color_rama, iconos, etiquetas, enlace, nota)
  select v_id, n.id, n.padre_id, n.texto, coalesce(n.orden, 0), n.lado,
         coalesce(n.plegado, false), n.estilo, n.color_rama, n.iconos, n.etiquetas, n.enlace, n.nota
  from jsonb_to_recordset(p_nodos) as n(
    id text, padre_id text, texto text, orden int, lado smallint, plegado boolean,
    estilo jsonb, color_rama text, iconos text[], etiquetas jsonb, enlace text, nota text)
  on conflict (mapa_id, id) do update set
    padre_id = excluded.padre_id, texto = excluded.texto, orden = excluded.orden,
    lado = excluded.lado, plegado = excluded.plegado, estilo = excluded.estilo,
    color_rama = excluded.color_rama, iconos = excluded.iconos,
    etiquetas = excluded.etiquetas, enlace = excluded.enlace, nota = excluded.nota;

  delete from planificacion_mapas_nodos d
  where d.mapa_id = v_id
    and d.id not in (select e ->> 'id' from jsonb_array_elements(p_nodos) e);

  update planificacion_mapas m
  set titulo = p_titulo, tema = p_tema, flechas = p_flechas, resumenes = p_resumenes,
      modificado_por = auth.uid(), modificado_en = v_ahora
  where m.id = v_id;

  return query select v_id, v_ahora;
end $$;

create or replace function public.planificacion_mapas_listar_usuarios(p_mapa_id uuid)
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
    from usuarios u
    join agentes a on a.cuil = u.cuil
    where u.activo is not false
      and u.id <> auth.uid()
      and exists (
      select 1
      from roles_usuarios ru
      join roles_acciones ra on ra.rol_id = ru.rol_id
      join modulos_acciones ma on ma.id = ra.accion_id
      join apps_modulos am on am.id = ma.modulo_id
      where ru.usuario_id = u.id
        and am.app_id = 'planificacion'
        and am.nombre = 'Mapas mentales'
        and ma.nombre = 'Ver mapas'
    )
    order by 2;
end $$;

create or replace function public.planificacion_mapas_guardar_miembro(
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
    from usuarios u
    where u.id = p_usuario_id
      and u.activo is not false
      and exists (
      select 1
      from roles_usuarios ru
      join roles_acciones ra on ra.rol_id = ru.rol_id
      join modulos_acciones ma on ma.id = ra.accion_id
      join apps_modulos am on am.id = ma.modulo_id
      where ru.usuario_id = u.id
        and am.app_id = 'planificacion'
        and am.nombre = 'Mapas mentales'
        and ma.nombre = 'Ver mapas'
    )
  ) then
    raise exception 'PLANIFICACION: Esa persona no tiene acceso a Planificación';
  end if;

  insert into planificacion_mapas_miembros (mapa_id, usuario_id, rol)
  values (p_mapa_id, p_usuario_id, p_rol)
  on conflict (mapa_id, usuario_id) do update set rol = excluded.rol;
end $$;

commit;
