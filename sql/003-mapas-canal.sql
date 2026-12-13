-- ============================================================
-- Canal en vivo de cada mapa. Aplicado en la base (verificado el 2026-12-13).
-- Canal privado "planificacion_mapa:<id del mapa>".
-- No crea tablas ni funciones: tres reglas sobre realtime.messages.
-- ============================================================
begin;

-- Recibir: solo miembros del mapa
create policy planificacion_mapas_canal_recibir on realtime.messages
  for select to authenticated
  using (
    extension in ('broadcast', 'presence')
    and (select case
          when realtime.topic() ~ '^planificacion_mapa:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          then public.planificacion_mapas_obtener_rol(split_part(realtime.topic(), ':', 2)::uuid)
        end) is not null
  );

-- Avisar que uno está en el mapa: cualquier miembro
create policy planificacion_mapas_canal_presencia on realtime.messages
  for insert to authenticated
  with check (
    extension = 'presence'
    and (select case
          when realtime.topic() ~ '^planificacion_mapa:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          then public.planificacion_mapas_obtener_rol(split_part(realtime.topic(), ':', 2)::uuid)
        end) is not null
  );

-- Mandar cambios: solo quien creó el mapa y los editores
create policy planificacion_mapas_canal_emitir on realtime.messages
  for insert to authenticated
  with check (
    extension = 'broadcast'
    and (select case
          when realtime.topic() ~ '^planificacion_mapa:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          then public.planificacion_mapas_obtener_rol(split_part(realtime.topic(), ':', 2)::uuid)
        end) in ('dueno', 'editor')
  );

commit;
