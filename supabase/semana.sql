-- Ampliación compatible con pedidos existentes, sin cambiar las credenciales.
alter table judith.plan drop constraint if exists plan_meal_check,
 add constraint plan_meal_check check (meal in ('Desayuno','Comida','Cena')),
 drop constraint plan_dish_check,
 add constraint plan_dish_check check (
   dish ~ '^[a-z]{2,24}$' or
   dish ~ '^(pizza|bolonesa|carbonara|fajitas|barquitos|hamburguesa|bigmac|fideos|bibimbap|gimbap|buldak|kebab|poke|lentejas)_v1_[1-9a-z][0-9a-z]{0,4}$' or
   dish ~ '^poke_p2_[01]_[0-3]{1,2}_[0-4]{0,2}_[0-4]{1,2}_[0-9abc]{0,6}_[0-4]{1,2}$' or
   dish='poke_p2_1_0_0012_12_01356_12'
 ),
 add column craving text check (length(craving) between 1 and 250),
 add column vote smallint check (vote in (-1,1));
alter table judith.config
 add column wildcard text check (wildcard in ('Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo')),
 add column prep text[] not null default '{}',
 add column preferences jsonb not null default '{}';

create or replace function public.je_get(p_code text) returns json
language plpgsql security definer set search_path='' as $$
begin
 if not judith.allowed(p_code) then return null; end if;
 return json_build_object(
   'plan', coalesce((select json_agg(json_build_object('id',id,'day',day,'meal',meal,'dish',dish,'note',note,'craving',craving,'vote',vote) order by id) from judith.plan),'[]'),
   'done', coalesce((select json_agg(item) from judith.done),'[]'),
   'review',(select json_build_object('wildcard',wildcard,'prep',prep,'ratings',preferences) from judith.config where id=1));
end $$;

create function public.je_review(p_code text,p_action text,p_value text,p_id bigint default null,p_expected text default null)
returns void language plpgsql security definer set search_path='' as $$
declare row_item judith.plan%rowtype;
 dish_key text;
begin
 if not judith.allowed(p_code) then return; end if;
 if p_value is null or length(p_value)>250 then raise exception 'invalid'; end if;
 perform 1 from judith.config where id=1 for update;
 if p_action='wildcard' then
   update judith.config set wildcard=nullif(p_value,'') where id=1;
 elsif p_action in ('done','undo') and p_value ~ '^[a-z]+:[0-9]+$' then
   update judith.config set prep=case when p_action='undo' then array_remove(prep,p_value)
     when p_value=any(prep) or cardinality(prep)>=200 then prep else array_append(prep,p_value) end where id=1;
 else
   select * into strict row_item from judith.plan where id=p_id for update;
   if row_item.dish is distinct from p_expected then raise exception 'order changed'; end if;
   if p_action='swap' then
     update judith.plan set dish=p_value,note=null,craving=null,vote=null where id=p_id;
     insert into judith.history(dish,day,meal,member_id) values(p_value,row_item.day,row_item.meal,(judith.device_of(p_code)).member_id);
     update judith.config set prep='{}' where id=1;
   elsif p_action='wish' then
     update judith.plan set craving=nullif(trim(p_value),'') where id=p_id;
   elsif p_action='rate' and p_value in ('1','-1','0') then
     dish_key:=split_part(row_item.dish,'_',1);
     update judith.plan set vote=nullif(p_value::smallint,0) where id=p_id;
     update judith.config set preferences=case when p_value='0' then preferences-dish_key
       else jsonb_set(preferences,array[dish_key],to_jsonb(p_value::smallint)) end where id=1;
   else raise exception 'invalid'; end if;
 end if;
end $$;
revoke all on function public.je_review(text,text,text,bigint,text) from public,anon,authenticated;
grant execute on function public.je_review(text,text,text,bigint,text) to anon,authenticated;
create or replace function public.je_clear(p_code text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not judith.allowed(p_code) then return; end if;
 update judith.config set wildcard=null,prep='{}' where id=1;
 delete from judith.plan where true;
 delete from judith.done where true;
end $$;
notify pgrst,'reload schema';
