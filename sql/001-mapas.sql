-- ============================================================
-- Mapas mentales. Aplicado en la base (verificado el 2026-12-12).
-- Lectura por RLS según miembros. Se escribe solo por funciones:
-- las tablas no dan INSERT/UPDATE/DELETE a nadie.
-- ============================================================
begin;

create table public.planificacion_mapas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (length(titulo) between 1 and 200),
  tema text not null default 'lila' check (tema in ('lila', 'burbujas', 'oceano', 'atardecer')),
  flechas jsonb not null default '[]',
  resumenes jsonb not null default '[]',
  creado_por uuid not null references public.usuarios(id),
  creado_en timestamptz not null default now(),
  modificado_por uuid references public.usuarios(id),
  modificado_en timestamptz not null default now(),
  archivado boolean not null default false
);

create table public.planificacion_mapas_miembros (
  mapa_id uuid not null references public.planificacion_mapas(id) on delete cascade,
  usuario_id uuid not null references public.usuarios(id),
  rol text not null check (rol in ('dueno', 'editor', 'lector')),
  agregado_en timestamptz not null default now(),
  primary key (mapa_id, usuario_id)
);

create table public.planificacion_mapas_nodos (
  mapa_id uuid not null references public.planificacion_mapas(id) on delete cascade,
  id text not null check (length(id) between 1 and 64),
  padre_id text,
  texto text not null check (length(texto) <= 2000),
  orden int not null default 0,
  lado smallint check (lado in (0, 1)),
  plegado boolean not null default false,
  estilo jsonb,
  color_rama text,
  iconos text[],
  etiquetas jsonb,
  enlace text check (enlace ~* '^https?://'),
  nota text check (length(nota) <= 5000),
  primary key (mapa_id, id),
  foreign key (mapa_id, padre_id)
    references public.planificacion_mapas_nodos (mapa_id, id)
    deferrable initially deferred
);

alter table public.planificacion_mapas enable row level security;
alter table public.planificacion_mapas_miembros enable row level security;
alter table public.planificacion_mapas_nodos enable row level security;

revoke all on public.planificacion_mapas,
  public.planificacion_mapas_miembros,
  public.planificacion_mapas_nodos from anon, authenticated;
grant select on public.planificacion_mapas,
  public.planificacion_mapas_miembros,
  public.planificacion_mapas_nodos to authenticated;

-- Rol de quien consulta en un mapa: null si no tiene el rol de la app o no es miembro
create function public.planificacion_mapas_obtener_rol(p_mapa_id uuid)
returns text
language sql stable security definer
set search_path to 'public'
as $$
  select m.rol
  from planificacion_mapas_miembros m
  where m.mapa_id = p_mapa_id
    and m.usuario_id = auth.uid()
    and tiene_rol('USUARIO_PLANIFICACION')
$$;

-- Crea (p_mapa_id null) o guarda un mapa completo en una sola transacción
create function public.planificacion_mapas_guardar(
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
  if not tiene_rol('USUARIO_PLANIFICACION') then
    raise exception 'PLANIFICACION: No autorizado';
  end if;
  if jsonb_typeof(p_nodos) is distinct from 'array'
     or jsonb_array_length(p_nodos) not between 1 and 2000 then
    raise exception 'PLANIFICACION: El mapa tiene que tener entre 1 y 2000 cajas';
  end if;

  if v_id is null then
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

-- Eliminar es archivar; solo quien creó el mapa
create function public.planificacion_mapas_eliminar(p_mapa_id uuid)
returns void
language plpgsql security definer
set search_path to 'public'
as $$
begin
  if coalesce(planificacion_mapas_obtener_rol(p_mapa_id), '') <> 'dueno' then
    raise exception 'PLANIFICACION: No autorizado';
  end if;
  update planificacion_mapas
  set archivado = true, modificado_por = auth.uid(), modificado_en = now()
  where id = p_mapa_id;
end $$;

revoke execute on function
  public.planificacion_mapas_obtener_rol(uuid),
  public.planificacion_mapas_guardar(uuid, text, jsonb, jsonb, jsonb, timestamptz, text),
  public.planificacion_mapas_eliminar(uuid)
  from public, anon;
grant execute on function
  public.planificacion_mapas_obtener_rol(uuid),
  public.planificacion_mapas_guardar(uuid, text, jsonb, jsonb, jsonb, timestamptz, text),
  public.planificacion_mapas_eliminar(uuid)
  to authenticated;

create policy planificacion_mapas_select on public.planificacion_mapas
  for select to authenticated
  using ((select planificacion_mapas_obtener_rol(id)) is not null);
create policy planificacion_mapas_miembros_select on public.planificacion_mapas_miembros
  for select to authenticated
  using ((select planificacion_mapas_obtener_rol(mapa_id)) is not null);
create policy planificacion_mapas_nodos_select on public.planificacion_mapas_nodos
  for select to authenticated
  using ((select planificacion_mapas_obtener_rol(mapa_id)) is not null);

commit;
