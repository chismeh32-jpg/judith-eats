import { test } from "node:test";
import assert from "node:assert/strict";
import { DISH, R, ingredients, readPlan, search } from "./menu.mjs";
import { existsSync } from "node:fs";

test("cada plato y restaurante tiene foto y un identificador único", () => {
  const ids = R.flatMap((r) => [r.id, ...r.d.map((d) => d.id)]);
  assert.equal(ids.length, new Set(ids).size);
  for (const id of ids)
    assert.ok(existsSync(new URL("./img/" + id + ".jpg", import.meta.url)), id);
});
test("la búsqueda admite varias palabras, ingredientes y tildes", () => {
  assert.deepEqual(search("  JAMON pizza "), [DISH.pizza]);
  assert.deepEqual(search("pizza", "mexicano"), []);
  assert.deepEqual(search("seul"), search("", "asiatico"));
});
test("la lista agrupa ingredientes y excluye pedidos a domicilio", () => {
  const plan = ["pizza", "delivery", "pizza"].map((dish) => ({ dish }));
  const shopping = new Map(ingredients(plan));
  assert.equal(shopping.size, DISH.pizza.ing.length);
  assert.deepEqual(shopping.get("Mozzarella"), { c: 2, f: new Set(["Pizza"]) });
});
test("descarta filas inválidas y rechaza respuestas incompletas", () => {
  const row = { dish: "pizza", day: "Lunes", meal: "Cena", id: 10 };
  assert.deepEqual(
    readPlan({ plan: [row, null, { ...row, dish: "constructor" }], done: [7] }),
    { plan: [row], done: [] },
  );
  assert.throws(() => readPlan(null));
});
