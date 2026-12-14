-- Claves VAPID: las genera la función de avisos dentro de Supabase y se guardan en Vault.
create function public.je_vapid_get() returns json
language sql security definer set search_path='' as $$
 select decrypted_secret::json from vault.decrypted_secrets where name='judith_vapid' limit 1
$$;
create function public.je_vapid_set(p_keys json) returns void
language plpgsql security definer set search_path='' as $$
begin
 if p_keys->>'publicKey' !~ '^[A-Za-z0-9_-]{80,90}$' or p_keys->>'privateKey' !~ '^[A-Za-z0-9_-]{40,50}$' then
   raise exception 'invalid';
 end if;
 if not exists (select 1 from vault.secrets where name='judith_vapid') then
   perform vault.create_secret(p_keys::text, 'judith_vapid', 'Claves VAPID de JudEat');
 end if;
end $$;
revoke all on function public.je_vapid_get(), public.je_vapid_set(json) from public,anon,authenticated;
grant execute on function public.je_vapid_get(), public.je_vapid_set(json) to service_role;
notify pgrst,'reload schema';
