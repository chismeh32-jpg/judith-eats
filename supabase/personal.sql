-- Códigos personales sin caducidad: uno por persona, mismo menú compartido.
-- Sustituye al código de casa. Ejecutar una vez, después de acceso.sql y activar.sql.
-- Los códigos se insertan aparte (nunca en el repo):
--   insert into judith.members(name,code_hash) values ('Judith', encode(sha256(convert_to(lower('<CODIGO>'),'UTF8')),'hex'));
create table judith.members (
 id uuid primary key default gen_random_uuid(),
 name text not null unique check (char_length(name) between 1 and 40),
 code_hash text not null unique check (code_hash ~ '^[0-9a-f]{64}$')
);
alter table judith.members enable row level security;
revoke all on judith.members from public,anon,authenticated;

alter table judith.devices add column member_id uuid references judith.members(id) on delete cascade;
delete from judith.devices where member_id is null;
alter table judith.devices alter column member_id set not null;

-- El código de casa deja de valer.
alter table judith.config alter column code_hash drop not null;
update judith.config set code_hash=null where id=1;

-- Comprueba un código personal con el mismo límite global de intentos.
-- Sin distinguir mayúsculas: el móvil puede capitalizar la primera letra.
create function judith.verify_member(secret text, out status text, out member uuid)
language plpgsql set search_path='' as $$
declare h judith.config%rowtype;
begin
 select * into strict h from judith.config where id=1 for update;
 if h.window_start <= now()-interval '15 minutes' then
   update judith.config set failures=0, window_start=now() where id=1;
   h.failures:=0;
 end if;
 if h.failures>=5 then status:='limited'; return; end if;
 if secret is not null and length(secret) between 10 and 64 then
   select m.id into member from judith.members m
    where m.code_hash=encode(sha256(convert_to(lower(secret),'UTF8')),'hex');
 end if;
 if member is null then
   update judith.config set failures=failures+1 where id=1;
   status:='auth'; return;
 end if;
 update judith.config set failures=0, window_start=now() where id=1;
 status:='ok';
end $$;

create or replace function public.je_access(action text, credential text, args jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 cur judith.devices%rowtype;
 v record;
 token text;
 channel uuid;
 who text;
begin
 if credential is null or length(credential)>64 or action is null or args is null
    or jsonb_typeof(args)<>'object' or pg_column_size(args)>4096 then return '{"error":"auth"}'; end if;
 select channel_key into strict channel from judith.config where id=1 for update;
 if action='login' then
   v:=judith.verify_member(credential);
   if v.status<>'ok' then return jsonb_build_object('error',v.status); end if;
   delete from judith.devices where expires<=now();
   select name into who from judith.members where id=v.member;
   token:=encode(sha256(convert_to(gen_random_uuid()::text||gen_random_uuid()::text,'UTF8')),'hex');
   insert into judith.devices(token_hash,label,expires,member_id)
   values(sha256(convert_to(token,'UTF8')),
          coalesce(nullif(left(trim(args->>'label'),40),''),'Dispositivo'),
          case when args->'remember'='true'::jsonb then 'infinity'::timestamptz else now()+interval '12 hours' end,
          v.member);
   return jsonb_build_object('token',token,'channel',channel,'name',who);
 end if;
 select * into cur from judith.devices where token_hash=sha256(convert_to(credential,'UTF8')) and expires>now();
 if cur.id is null then return '{"error":"auth"}'; end if;
 select name into who from judith.members where id=cur.member_id;
 case action
 when 'resume' then return jsonb_build_object('channel',channel,'name',who);
 when 'devices' then
   return (select jsonb_agg(jsonb_build_object('id',d.id,'label',m.name||' · '||d.label,'current',d.id=cur.id,
     'issued',d.issued,'expires',case when d.expires='infinity' then null else d.expires end) order by d.issued desc)
     from judith.devices d join judith.members m on m.id=d.member_id where d.expires>now());
 when 'logout' then delete from judith.devices where id=cur.id;
 when 'revoke','rotate' then
   -- Confirmar siempre con el código personal de quien hace la acción.
   v:=judith.verify_member(args->>'confirm');
   if v.status<>'ok' then return jsonb_build_object('error',case when v.status='auth' then 'confirm' else v.status end); end if;
   if v.member<>cur.member_id then return '{"error":"confirm"}'; end if;
   if action='revoke' then
     delete from judith.devices where id::text=args->>'id' and id<>cur.id;
   else
     if coalesce(args->>'replacement','') !~ '^[0-9a-f]{32}$' then return '{"error":"invalid"}'; end if;
     update judith.members set code_hash=encode(sha256(convert_to(args->>'replacement','UTF8')),'hex') where id=cur.member_id;
     delete from judith.devices where member_id=cur.member_id and id<>cur.id;
   end if;
 else return '{"error":"invalid"}';
 end case;
 return jsonb_build_object('ok',true,'channel',channel);
end $$;

revoke all on function judith.verify_member(text) from public,anon,authenticated;
revoke all on function public.je_access(text,text,jsonb) from public;
grant execute on function public.je_access(text,text,jsonb) to anon,authenticated;
notify pgrst,'reload schema';
