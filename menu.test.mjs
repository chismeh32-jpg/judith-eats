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
  assert.deepEqual(shopping.get("Mozzarella"), { c: 2, f: new Set(["Pizza"]), sum: { g: 208 }, q: "208 g" });
});
test("descarta filas inválidas y rechaza respuestas incompletas", () => {
  const row = { dish: "pizza", day: "Lunes", meal: "Cena", id: 10 };
  assert.deepEqual(
    readPlan({ plan: [row, null, { ...row, dish: "constructor" }], done: [7] }),
    { plan: [row], done: [] },
  );
  assert.throws(() => readPlan(null));
});
import { recipes } from "./recipes.mjs";
import { readFileSync } from "node:fs";
test("cada plato casero incluye una receta", () => {
  for (const dish of Object.values(DISH)) {
    if (dish.ing.length) assert.ok(recipes[dish.id]?.length >= 3, dish.n);
  }
});
test("iconos PNG con las dimensiones declaradas y rutas relativas para Pages", () => {
  const manifest = JSON.parse(
    readFileSync(new URL("./manifest.webmanifest", import.meta.url)),
  );
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "./");
  assert.ok(manifest.icons.some((i) => i.purpose === "maskable"));
  for (const { src, sizes } of [
    ...manifest.icons,
    { src: "assets/mara-180.png", sizes: "180x180" },
  ]) {
    const png = readFileSync(new URL(src, import.meta.url));
    assert.equal(png.toString("ascii", 1, 4), "PNG");
    assert.equal(png.readUInt32BE(16) + "x" + png.readUInt32BE(20), sizes);
  }
});
import { options, variant, orderDish, orderName } from "./menu.mjs";
import { stepsFor } from "./recipes.mjs";
test("las variantes conservan sus ingredientes al guardar y leer el menú", () => {
  for (const d of Object.values(DISH)) {
    assert.equal(variant(d.id, d.ing), d.id);
    const all = options(d.id);
    assert.equal(all.length, new Set(all).size);
    assert.ok(all.length < 26);
    for (const name of all) {
      const selected = all.filter((i) => i !== name);
      const key = variant(d.id, selected);
      const { plan } = readPlan({
        plan: [{ day: "Domingo", meal: "Cena", dish: key, id: 8 }],
        done: [],
      });
      assert.deepEqual(orderDish(plan[0].dish).ing, selected);
      assert.ok(stepsFor(orderDish(key)).length);
    }
  }
  assert.throws(() => variant("pizza", []));
  for (const key of [
    "pizza_v1_0",
    "pizza_v1_zzzzz",
    "__proto__",
    "delivery_v1_1",
    "pizza_v1_01",
    "pizza_v2_1",
  ])
    assert.equal(orderDish(key), null);
});
test("dos pizzas en una cena tienen su propia receta y suman solo lo elegido", () => {
  const first = variant("pizza", [
    ...DISH.pizza.ing.filter((i) => i !== "Champiñones"),
    "Piña",
  ]);
  const second = variant(
    "pizza",
    DISH.pizza.ing.filter((i) => i !== "Jamón york"),
  );
  const shopping = new Map(ingredients([{ dish: first }, { dish: second }]));
  assert.equal(shopping.get("Champiñones").c, 1);
  assert.equal(shopping.get("Mozzarella").c, 2);
  assert.equal(shopping.get("Piña").c, 1);
  assert.equal(shopping.get("Jamón york").c, 1);
  assert.match(orderName(first), /Sin Champiñones · Extra de Piña/);
  assert.doesNotMatch(stepsFor(orderDish(first)).join(" "), /champiñones/i);
  assert.doesNotMatch(stepsFor(orderDish(second)).join(" "), /jamón/i);
});
test("hamburguesa sin cebolla con huevo", () => {
  const key = variant("hamburguesa", [
    ...DISH.hamburguesa.ing.filter((i) => i !== "Cebolla"),
    "Huevos",
  ]);
  const steps = stepsFor(orderDish(key)).join(" ");
  assert.match(steps, /huevo/i);
  assert.doesNotMatch(steps, /cebolla/i);
});

test("compra en gramos suma por unidad", async () => {
  const { ingredients, QTY, DISH, extras } = await import("./menu.mjs");
  for (const d of Object.values(DISH))
    for (const i of [...d.ing, ...(extras[d.id] || [])]) assert.ok(d.quantities?.[i] || QTY[i], i);
  const L = Object.fromEntries(
    ingredients([
      { dish: "bolonesa" },
      { dish: "barquitos" },
      { dish: "carbonara" },
      { dish: "bibimbap" },
    ]),
  );
  assert.equal(L["Carne picada"].q, "458 g");
  assert.equal(L.Huevos.q, "5 uds");
  assert.equal(L["Aceite de sésamo"].q, "al gusto");
  assert.equal(
    Object.fromEntries(ingredients([{ dish: "lentejas" }, { dish: "lentejas" }, { dish: "lentejas" }]))["Lentejas cocidas"].q,
    "1 kg",
  );
});
