-- Ejecutar tras publicar el cliente con je_access. No toca pedidos ni sesiones.
update judith.config set sessions_only=true where id=1;
create or replace function judith.allowed(secret text) returns boolean
language plpgsql set search_path='' as $$
begin
 if judith.session_id(secret) is null then
   raise sqlstate '28000' using message='Session required';
 end if;
 return true;
end $$;
revoke all on function judith.allowed(text) from public,anon,authenticated;
