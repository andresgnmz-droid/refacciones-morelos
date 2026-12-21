-- Acceso de invitado: solo consulta, con vencimiento. Aplicar antes de publicar erp.html.
alter table public.perfiles add column if not exists expira_at timestamptz;

insert into public.roles(rol, descripcion, orden) values ('invitado', 'Invitado (consulta temporal)', 7)
on conflict (rol) do nothing;

-- Mismas pestañas que Gerencia, todo en "ver"; sin histórico/respaldo, carta petición ni ajustes.
insert into public.permisos(rol, modulo, nivel)
select 'invitado', modulo,
       case when modulo in ('historial','carta_peticion','ajustes') or nivel = 'oculto' then 'oculto' else 'ver' end
from public.permisos where rol = 'gerencia'
on conflict (rol, modulo) do update set nivel = excluded.nivel;

-- Un invitado sin fecha o con fecha vencida se queda sin rol (la base no le entrega nada).
create or replace function public.mi_rol() returns text
language sql stable security definer set search_path to 'public' as $$
  select rol from public.perfiles
  where user_id = auth.uid() and activo
    and (rol <> 'invitado' or coalesce(expira_at > now(), false))
    and ( coalesce(auth.jwt()->>'aal','aal1') = 'aal2'
          or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified') )
$$;

-- Aunque alguien cambie la matriz de permisos, un invitado nunca edita.
create or replace function public.mi_nivel(p_modulo text) returns text
language sql stable security definer set search_path to 'public' as $$
  select coalesce((select case when rol = 'invitado' and nivel = 'editar' then 'ver' else nivel end
                   from public.permisos where rol = public.mi_rol() and modulo = p_modulo), 'oculto')
$$;

create or replace function public.mi_sesion() returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select case when p.user_id is null then null else jsonb_build_object(
    'usuario', p.usuario, 'nombre', p.nombre, 'rol', p.rol, 'cedis', to_jsonb(p.cedis), 'expira_at', p.expira_at,
    'permisos', (select coalesce(jsonb_object_agg(modulo, nivel), '{}'::jsonb) from public.permisos where rol = p.rol)
  ) end
  from (select 1) x left join public.perfiles p on p.user_id = auth.uid() and p.activo
    and (p.rol <> 'invitado' or coalesce(p.expira_at > now(), false))
    and ( coalesce(auth.jwt()->>'aal','aal1') = 'aal2'
          or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified') )
$$;

-- Solo el administrador fija la vigencia, y solo a cuentas de invitado.
create or replace function public.fijar_vigencia_invitado(p_usuario text, p_dias int) returns timestamptz
language plpgsql security definer set search_path to 'public' as $$
declare v timestamptz;
begin
  if public.mi_rol() is distinct from 'admin' then raise exception 'Solo el administrador' using errcode = '42501'; end if;
  if p_dias is null or p_dias < 1 or p_dias > 30 then raise exception 'La vigencia va de 1 a 30 días'; end if;
  update public.perfiles set expira_at = now() + make_interval(days => p_dias), updated_at = now()
   where usuario = p_usuario and rol = 'invitado' returning expira_at into v;
  if v is null then raise exception 'Invitado no encontrado'; end if;
  return v;
end $$;
revoke all on function public.fijar_vigencia_invitado(text, int) from public, anon;
grant execute on function public.fijar_vigencia_invitado(text, int) to authenticated;
