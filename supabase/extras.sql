-- Ruleta compartida, historial de pedidos, nota en pedidos a domicilio y avisos push.
-- Ejecutar una vez, después de personal.sql.

alter table judith.plan add column note text
  check (note is null or (char_length(note) between 1 and 30 and dish='delivery'));

create table judith.wheel (
 id bigint generated always as identity primary key,
 label text not null unique check (char_length(label) between 1 and 30 and label !~ '[<>]')
);
insert into judith.wheel(label) values
 ('Sushi'),('Mexicano'),('Pizza'),('Burger'),('Kebab'),('Chino'),('Poke'),('Indio');

create table judith.history (
 id bigint generated always as identity primary key,
 dish text not null,
 day text not null,
 meal text not null,
 note text,
 member_id uuid references judith.members(id) on delete set null,
 at timestamptz not null default now()
);
create index on judith.history(at desc);

create table judith.push_subs (
 id bigint generated always as identity primary key,
 member_id uuid not null references judith.members(id) on delete cascade,
 device_id uuid references judith.devices(id) on delete cascade,
 endpoint text not null unique check (endpoint ~ '^https://' and char_length(endpoint)<=1000),
 p256dh text not null check (char_length(p256dh) between 20 and 200),
 auth text not null check (char_length(auth) between 10 and 100),
 created_at timestamptz not null default now()
);

alter table judith.wheel enable row level security;
alter table judith.history enable row level security;
alter table judith.push_subs enable row level security;
revoke all on judith.wheel, judith.history, judith.push_subs from public,anon,authenticated;

create function judith.device_of(secret text) returns judith.devices
language sql stable set search_path='' as $$
 select d.* from judith.devices d where token_hash=sha256(convert_to(secret,'UTF8')) and expires>now()
$$;
revoke all on function judith.device_of(text) from public,anon,authenticated;

create or replace function public.je_get(p_code text) returns json
language plpgsql security definer set search_path='' as $$
begin
 if not judith.allowed(p_code) then return null; end if;
 return json_build_object(
   'plan', coalesce((select json_agg(json_build_object('id',id,'day',day,'meal',meal,'dish',dish,'note',note) order by id) from judith.plan),'[]'),
   'done', coalesce((select json_agg(item) from judith.done),'[]'));
end $$;

drop function public.je_add(text,text,text,text);
create function public.je_add(p_code text,p_day text,p_meal text,p_dish text,p_note text default null) returns void
language plpgsql security definer set search_path='' as $$
declare n text := nullif(trim(p_note),'');
begin
 if not judith.allowed(p_code) then return; end if;
 if (select count(*) from judith.plan)>=100 then raise exception 'limit'; end if;
 insert into judith.plan(day,meal,dish,note) values(p_day,p_meal,p_dish,n);
 insert into judith.history(dish,day,meal,note,member_id)
 values(p_dish,p_day,p_meal,n,(judith.device_of(p_code)).member_id);
 delete from judith.history where at < now()-interval '1 year';
end $$;

create function public.je_wheel(p_code text, p_action text default 'list', p_label text default null, p_id bigint default null)
returns json language plpgsql security definer set search_path='' as $$
begin
 if not judith.allowed(p_code) then return null; end if;
 if p_action='add' then
   if (select count(*) from judith.wheel)>=30 then raise exception 'limit'; end if;
   insert into judith.wheel(label) values(trim(p_label)) on conflict (label) do nothing;
 elsif p_action='remove' then
   delete from judith.wheel where id=p_id;
 elsif p_action<>'list' then raise exception 'invalid';
 end if;
 return coalesce((select json_agg(json_build_object('id',id,'label',label) order by id) from judith.wheel),'[]');
end $$;

create function public.je_history(p_code text) returns json
language plpgsql security definer set search_path='' as $$
begin
 if not judith.allowed(p_code) then return null; end if;
 return json_build_object(
  'top', coalesce((select json_agg(t) from (
     select split_part(h.dish,'_v1_',1) as dish, h.note, count(*) as n
     from judith.history h group by 1,2 order by n desc, max(h.at) desc limit 8) t),'[]'),
  'recent', coalesce((select json_agg(r) from (
     select h.dish, h.day, h.meal, h.note, m.name as who, h.at
     from judith.history h left join judith.members m on m.id=h.member_id
     order by h.at desc limit 30) r),'[]'));
end $$;

create function public.je_push(p_code text, p_action text, p_sub jsonb default '{}')
returns json language plpgsql security definer set search_path='' as $$
declare d judith.devices;
begin
 d:=judith.device_of(p_code);
 if d.id is null then raise sqlstate '28000' using message='Session required'; end if;
 if p_action='subscribe' then
   insert into judith.push_subs(member_id,device_id,endpoint,p256dh,auth)
   values(d.member_id,d.id,p_sub->>'endpoint',p_sub->'keys'->>'p256dh',p_sub->'keys'->>'auth')
   on conflict (endpoint) do update set member_id=excluded.member_id, device_id=excluded.device_id,
     p256dh=excluded.p256dh, auth=excluded.auth;
 elsif p_action='unsubscribe' then
   delete from judith.push_subs where endpoint=p_sub->>'endpoint' and member_id=d.member_id;
 elsif p_action<>'status' then raise exception 'invalid';
 end if;
 return json_build_object('on', exists(select 1 from judith.push_subs where device_id=d.id));
end $$;

-- Solo para la función de avisos (service_role): a quién avisar y quién envía.
create function public.je_push_targets(p_code text) returns json
language plpgsql security definer set search_path='' as $$
declare d judith.devices;
begin
 d:=judith.device_of(p_code);
 if d.id is null then return null; end if;
 return json_build_object(
  'from', (select name from judith.members where id=d.member_id),
  'subs', coalesce((select json_agg(json_build_object('endpoint',endpoint,'keys',json_build_object('p256dh',p256dh,'auth',auth)))
           from judith.push_subs where member_id<>d.member_id),'[]'));
end $$;
create function public.je_push_gone(p_endpoint text) returns void
language sql security definer set search_path='' as $$
 delete from judith.push_subs where endpoint=p_endpoint
$$;

revoke all on function public.je_get(text), public.je_add(text,text,text,text,text), public.je_wheel(text,text,text,bigint),
 public.je_history(text), public.je_push(text,text,jsonb), public.je_push_targets(text), public.je_push_gone(text)
 from public,anon,authenticated;
grant execute on function public.je_get(text), public.je_add(text,text,text,text,text), public.je_wheel(text,text,text,bigint),
 public.je_history(text), public.je_push(text,text,jsonb) to anon,authenticated;
grant execute on function public.je_push_targets(text), public.je_push_gone(text) to service_role;
notify pgrst,'reload schema';
