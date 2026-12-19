import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
const db = new PGlite();
const key = crypto.randomUUID().replaceAll("-", "");
await db.exec(`create role anon;create role authenticated;create role service_role;
create schema judith;
create table judith.config(id integer primary key,code_hash text not null);
create table judith.plan(id bigserial primary key,day text,meal text constraint plan_meal_check check(meal in ('Comida','Cena')),dish text check(dish ~ '^[a-z]{2,24}$'));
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

// Códigos personales
await db.exec("reset role");
await db.exec(fs.readFileSync("supabase/personal.sql", "utf8"));
const hash = (c) => `encode(sha256(convert_to(lower('${c}'),'UTF8')),'hex')`;
const yo = "mara-abcd-efgh-jkmn", ju = "coco-pqrs-tuvw-xyz2";
await db.exec(`update judith.config set failures=0;
insert into judith.members(name,code_hash) values('Yo',${hash(yo)}),('Judith',${hash(ju)});`);
await db.exec("set role anon");
assert.equal((await rpc("login", replacement)).error, "auth");
const y = await rpc("login", "Mara-ABCD-efgh-jkmn", { remember: true });
const j = await rpc("login", ju, { remember: true, label: "iPhone" });
assert.equal(y.name, "Yo");
assert.equal(j.name, "Judith");
assert.equal(y.channel, j.channel);
await db.query("select public.je_add($1,'Martes','Comida','kebab')", [j.token]);
assert.equal((await get(y.token)).plan.length, 3);
const list = await rpc("devices", y.token);
assert.equal(list.length, 2);
assert.equal(list.find((d) => !d.current).label, "Judith · iPhone");
assert.equal(list[0].expires, null);
assert.equal((await rpc("rotate", y.token, { replacement: crypto.randomUUID().replaceAll("-", ""), confirm: ju })).error, "confirm");
const nuevo = crypto.randomUUID().replaceAll("-", "");
const y2 = await rpc("login", yo);
assert.ok((await rpc("rotate", y.token, { replacement: nuevo, confirm: yo })).ok);
await assert.rejects(get(y2.token));
assert.equal((await get(j.token)).plan.length, 3);
assert.equal((await rpc("login", yo)).error, "auth");
assert.ok((await rpc("login", nuevo)).token);
assert.ok((await rpc("login", ju)).token);
await assert.rejects(db.query("select * from judith.members"));
console.log("PERSONAL OK");

// Ruleta, historial, nota a domicilio y avisos
await db.exec("reset role");
await db.exec(fs.readFileSync("supabase/extras.sql", "utf8"));
await db.exec("set role anon");
const q1 = async (sql, args) => (await db.query(sql, args)).rows[0].r;
await db.query("select public.je_add($1,'Viernes','Cena','delivery','Sushi')", [j.token]);
await assert.rejects(db.query("select public.je_add($1,'Viernes','Cena','pizza','Sushi')", [j.token]));
await db.query("select public.je_add($1,'Lunes','Comida','pizza_v1_3')", [j.token]);
const g = await get(j.token);
assert.equal(g.plan.find((p) => p.dish === "delivery").note, "Sushi");
const h = await q1("select public.je_history($1) r", [j.token]);
assert.equal(h.recent[0].who, "Judith");
assert.equal(h.recent.length, 2);
assert.ok(h.top.some((t) => t.dish === "pizza"));
await assert.rejects(q1("select public.je_history($1) r", ["x".repeat(64)]));
let w = await q1("select public.je_wheel($1) r", [j.token]);
assert.equal(w.length, 8);
w = await q1("select public.je_wheel($1,'add','Ramen') r", [j.token]);
assert.ok(w.some((x) => x.label === "Ramen"));
await assert.rejects(q1("select public.je_wheel($1,'add','<b>') r", [j.token]));
w = await q1("select public.je_wheel($1,'remove',null,$2) r", [j.token, w[0].id]);
assert.equal(w.length, 8);
const sub = { endpoint: "https://push.example.com/abc", keys: { p256dh: "B".repeat(87), auth: "A".repeat(22) } };
assert.equal((await q1("select public.je_push($1,'subscribe',$2) r", [j.token, JSON.stringify(sub)])).on, true);
await assert.rejects(db.query("select public.je_push_targets($1)", [y.token]));
const yt = (await rpc("login", nuevo)).token;
await db.exec("reset role; set role service_role");
const tg = await q1("select public.je_push_targets($1) r", [yt]);
assert.equal(tg.from, "Yo");
assert.equal(tg.subs.length, 1);
await db.exec("reset role; set role anon");
assert.equal((await q1("select public.je_push($1,'unsubscribe',$2) r", [j.token, JSON.stringify(sub)])).on, false);
await assert.rejects(db.query("select * from judith.history"));
console.log("EXTRAS OK");
await db.exec('reset role')
await db.exec(fs.readFileSync('supabase/semana.sql','utf8'))
await db.exec('set role anon')
const change=(action,value,id=null,dish=null,token=yt)=>db.query('select public.je_review($1,$2,$3,$4,$5)',[token,action,value,id,dish])
await db.query("select public.je_add($1,'Lunes','Desayuno','tostada')",[yt])
const breakfast=(await get(j.token)).plan.at(-1)
await change('wish','Algo con aguacate',breakfast.id,'tostada',j.token)
assert.equal((await get(yt)).plan.at(-1).craving,'Algo con aguacate')
await change('swap','wraps',breakfast.id,'tostada')
await assert.rejects(change('swap','frittata',breakfast.id,'tostada'))
await change('rate','1',breakfast.id,'wraps',j.token)
await change('wildcard','Jueves')
await change('done','wraps:1')
const plan=await get(yt)
assert.equal(plan.plan.at(-1).craving,null)
assert.equal(plan.review.wildcard,'Jueves')
assert.equal(plan.review.ratings.wraps,1)
assert.deepEqual(plan.review.prep,['wraps:1'])
await assert.rejects(change('wildcard','Martes',null,null,'invalid'))
await db.query("select public.je_add($1,'Lunes','Cena','poke_p2_1_0_0012_12_01356_12')",[yt])
assert.equal((await get(j.token)).plan.at(-1).dish,'poke_p2_1_0_0012_12_01356_12')
await db.query("select public.je_clear($1)",[yt])
assert.equal((await get(yt)).review.wildcard,null)
assert.equal((await get(j.token)).review.ratings.wraps,1)
console.log("SEMANA OK")
await db.close()
