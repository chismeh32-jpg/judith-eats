-- Migración para la única casa de Judith Eats. No cambia el código ni la semana.
alter table judith.config
  add column sessions_only boolean not null default false,
  add column failures integer not null default 0,
  add column window_start timestamptz not null default now(),
  add column channel_key uuid not null default gen_random_uuid();

create table judith.devices (
 id uuid primary key default gen_random_uuid(),
 token_hash bytea not null unique,
 label text not null,
 issued timestamptz not null default now(),
 expires timestamptz not null
);
alter table judith.devices enable row level security;
revoke all on schema judith from public,anon,authenticated;
revoke all on judith.devices,judith.plan,judith.done,judith.config from public,anon,authenticated;

-- Conservar los identificadores antiguos y admitir ingredientes personalizados.
alter table judith.plan drop constraint plan_dish_check,
 add constraint plan_dish_check check (
   dish ~ '^[a-z]{2,24}$' or
   dish ~ '^(pizza|bolonesa|carbonara|fajitas|barquitos|hamburguesa|fideos|bibimbap|gimbap|buldak|kebab|poke|lentejas)_v1_[1-9a-z][0-9a-z]{0,4}$'
 );

-- Un único contador para esta casa. Un fallo devuelve un valor, sin excepción
-- que revierta el contador. Las sesiones vigentes no consumen intentos.
create function judith.verify_login(secret text) returns text
language plpgsql set search_path='' as $$
declare h judith.config%rowtype;
begin
 select * into strict h from judith.config where id=1 for update;
 if h.window_start <= now()-interval '15 minutes' then
   update judith.config set failures=0, window_start=now() where id=1;
   h.failures:=0;
 end if;
 if h.failures>=5 then return 'limited'; end if;
 if secret is null or length(secret) not between 10 and 64 or h.code_hash is null
    or h.code_hash is distinct from encode(sha256(convert_to(secret,'UTF8')),'hex') then
   update judith.config set failures=failures+1 where id=1;
   return 'auth';
 end if;
 update judith.config set failures=0, window_start=now() where id=1;
 return 'ok';
end $$;

create function judith.session_id(secret text) returns uuid
language sql stable set search_path='' as $$
 select id from judith.devices where token_hash=sha256(convert_to(secret,'UTF8')) and expires>now()
$$;

-- Puente de actualización. El primer inicio de sesión nuevo cierra el acceso
-- con código directo para las cinco RPC antiguas, incluso en clientes en caché.
create function judith.allowed(secret text) returns boolean
language plpgsql set search_path='' as $$
declare locked boolean;
begin
 if judith.session_id(secret) is not null then return true; end if;
 select sessions_only into strict locked from judith.config where id=1 for update;
 if locked then raise sqlstate '28000' using message='Session required'; end if;
 if judith.verify_login(secret)='ok' then return true; end if;
 perform set_config('response.status','401',true);
 return false;
end $$;

create or replace function public.je_get(p_code text) returns json
language plpgsql security definer set search_path='' as $$
begin
 if not judith.allowed(p_code) then return null; end if;
 return json_build_object(
   'plan', coalesce((select json_agg(json_build_object('id',id,'day',day,'meal',meal,'dish',dish) order by id) from judith.plan),'[]'),
   'done', coalesce((select json_agg(item) from judith.done),'[]'));
end $$;

create or replace function public.je_add(p_code text,p_day text,p_meal text,p_dish text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not judith.allowed(p_code) then return; end if;
 if (select count(*) from judith.plan)>=100 then raise exception 'limit'; end if;
 insert into judith.plan(day,meal,dish) values(p_day,p_meal,p_dish);
end $$;

create or replace function public.je_clear(p_code text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not judith.allowed(p_code) then return; end if;
 delete from judith.plan where true;
 delete from judith.done where true;
end $$;

create or replace function public.je_remove(p_code text,p_id bigint) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not judith.allowed(p_code) then return; end if;
 delete from judith.plan where id=p_id;
end $$;

create or replace function public.je_toggle(p_code text,p_item text,p_done boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not judith.allowed(p_code) then return; end if;
 if p_done then insert into judith.done(item) values(p_item) on conflict do nothing;
 else delete from judith.done where item=p_item; end if;
end $$;

create function public.je_access(action text, credential text, args jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 current_id uuid;
 token text;
 result text;
 channel uuid;
begin
 if credential is null or length(credential)>64 or action is null or args is null
    or jsonb_typeof(args)<>'object' or pg_column_size(args)>4096 then return '{"error":"auth"}'; end if;
 select channel_key into strict channel from judith.config where id=1 for update;
 if action='login' then
   result:=judith.verify_login(credential);
   if result<>'ok' then return jsonb_build_object('error',result); end if;
   update judith.config set sessions_only=true where id=1;
   delete from judith.devices where expires<=now();
   token:=encode(sha256(convert_to(gen_random_uuid()::text||gen_random_uuid()::text,'UTF8')),'hex');
   insert into judith.devices(token_hash,label,expires)
   values(sha256(convert_to(token,'UTF8')),coalesce(nullif(left(trim(args->>'label'),40),''),'Dispositivo'),
          now()+case when args->'remember'='true'::jsonb then interval '90 days' else interval '12 hours' end);
   return jsonb_build_object('token',token,'channel',channel);
 end if;
 current_id:=judith.session_id(credential);
 if current_id is null then return '{"error":"auth"}'; end if;
 case action
 when 'resume' then return jsonb_build_object('channel',channel);
 when 'devices' then
   return (select jsonb_agg(jsonb_build_object('id',id,'label',label,'current',id=current_id,
     'issued',issued,'expires',expires) order by issued desc) from judith.devices where expires>now());
 when 'logout' then delete from judith.devices where id=current_id;
 when 'revoke','rotate' then
   result:=judith.verify_login(args->>'confirm');
   if result<>'ok' then return jsonb_build_object('error',case when result='auth' then 'confirm' else result end); end if;
   if action='revoke' then
     delete from judith.devices where id::text=args->>'id' and id<>current_id;
   else
     if coalesce(args->>'replacement','') !~ '^[0-9a-f]{32}$' then return '{"error":"invalid"}'; end if;
     update judith.config set code_hash=encode(sha256(convert_to(args->>'replacement','UTF8')),'hex'),
       channel_key=gen_random_uuid() where id=1 returning channel_key into channel;
     delete from judith.devices where id<>current_id;
   end if;
 else return '{"error":"invalid"}';
 end case;
 return jsonb_build_object('ok',true,'channel',channel);
end $$;

revoke all on function judith.check_code(text),judith.verify_login(text),judith.session_id(text),judith.allowed(text)
 from public,anon,authenticated;
revoke all on function public.je_access(text,text,jsonb) from public;
grant execute on function public.je_access(text,text,jsonb) to anon,authenticated;
notify pgrst,'reload schema';
