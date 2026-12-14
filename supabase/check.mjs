import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
const db = new PGlite();
const key = crypto.randomUUID().replaceAll("-", "");
await db.exec(`create role anon;create role authenticated;
create schema judith;
create table judith.config(id integer primary key,code_hash text not null);
create table judith.plan(id bigserial primary key,day text,meal text,dish text check(dish ~ '^[a-z]{2,24}$'));
create table judith.done(item text primary key);
create function judith.check_code(text) returns void language plpgsql as $$begin end$$;
insert into judith.config values(1,encode(sha256(convert_to('${key}','UTF8')),'hex'));
insert into judith.plan(day,meal,dish) values('Lunes','Cena','pizza');`);
await db.exec(fs.readFileSync("supabase/acceso.sql", "utf8"));
await db.exec("set role anon");
const rpc = async (action, credential, args = {}) =>
  (
    await db.query("select public.je_access($1,$2,$3) as data", [
      action,
      credential,
      JSON.stringify(args),
    ])
  ).rows[0].data;
import assert from "node:assert/strict";
const get = async (token) =>
  (await db.query("select public.je_get($1) as data", [token])).rows[0].data;
assert.equal((await get(key)).plan.length, 1);
await db.exec("reset role");
await db.exec(fs.readFileSync("supabase/activar.sql", "utf8"));
await db.exec("set role anon");
await assert.rejects(get(key));
const a = await rpc("login", key, { remember: true });
const b = await rpc("login", key);
assert.equal(a.token.length, 64);
await assert.rejects(get(key));
assert.equal((await get(a.token)).plan.length, 1);
const devices = await rpc("devices", a.token);
assert.equal(devices.length, 2);
assert.equal(
  (
    await rpc("revoke", a.token, {
      confirm: key,
      id: devices.find((x) => !x.current).id,
    })
  ).ok,
  true,
);
await assert.rejects(get(b.token));
await db.query("select public.je_add($1,'Lunes','Cena','pizza_v1_3')", [
  a.token,
]);
assert.equal((await get(a.token)).plan.length, 2);
const replacement = crypto.randomUUID().replaceAll("-", "");
assert.ok((await rpc("rotate", a.token, { replacement, confirm: key })).ok);
assert.ok((await rpc("login", replacement)).token);
for (let i = 0; i < 5; i++)
  assert.equal((await rpc("login", key)).error, "auth");
assert.equal((await rpc("login", replacement)).error, "limited");
assert.equal((await get(a.token)).plan.length, 2);
await rpc("logout", a.token);
await assert.rejects(get(a.token));
await assert.rejects(db.query("select * from judith.plan"));
console.log("SQL OK");
await db.close();
