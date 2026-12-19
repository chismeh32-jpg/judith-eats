import test from "node:test";
import assert from "node:assert/strict";
import {
  DISH,
  DAYS,
  ingredients,
  mealsFor,
  orderDish,
  serving,
} from "./menu.mjs?v=8";
import { dishes } from "./catalog.mjs";
import { favorites, decodeBowl, encodeBowl, fishCare } from "./poke.mjs";
import {
  alternatives,
  eligible,
  prepTasks,
  suggestion,
  surprise,
} from "./planning.mjs";
test("Las 18 recetas nuevas tienen compra, reparto y pasos", () => {
  assert.equal(dishes.length, 18);
  for (const { id } of dishes) {
    const d = DISH[id];
    assert.ok(d.ing.length && d.steps.length, id);
    assert.match(serving(d), /Judith.*Josep/);
    assert.equal(ingredients([{ dish: id }]).length, d.ing.length);
  }
  assert.deepEqual(
    Object.values(DISH)
      .filter((d) => d.type === "Capricho")
      .map((d) => d.id)
      .sort(),
    ["bravas", "buldak", "carbonara", "hamburguesa", "kebab", "pizza"],
  );
});
test("Toda franja tiene sugerencia sana y tres alternativas compatibles", () => {
  for (const day of DAYS)
    for (const meal of ["Desayuno", "Comida", "Cena"]) {
      const pick = suggestion(day, meal);
      assert.ok(pick.type === "Sano" && eligible(pick, meal, day));
      if (meal === "Cena") assert.ok(pick.tags.includes("Cena ligera"));
      for (const d of Object.values(DISH)) {
        if (!eligible(d, meal, day)) continue;
        const list = alternatives({ day, meal, dish: d.id });
        assert.equal(new Set(list.map((x) => x.id)).size, 3, d.id);
        for (const x of list)
          assert.ok(
            x.id !== d.id &&
              x.type === d.type &&
              mealsFor(x).includes(meal) &&
              eligible(x, meal, day),
          );
      }
    }
});
test("Las valoraciones influyen en cambiar y sorprender", () => {
  const ratings = { kebab: 1, carbonara: -1 };
  assert.equal(
    alternatives({ day: "Martes", meal: "Cena", dish: "pizza" }, ratings)[0].id,
    "kebab",
  );
  assert.equal(
    surprise([DISH.carbonara, DISH.kebab], ratings, () => 0.1).id,
    "kebab",
  );
});
test("Compra de los dos pokes y preparación compartida", () => {
  const plan = Object.values(favorites).map((dish, id) => ({ dish, id }));
  const rows = Object.fromEntries(ingredients(plan));
  assert.equal(rows["Arroz de sushi"].q, "350 g");
  assert.equal(rows["Pechuga de pollo"].q, "280 g");
  assert.equal(rows.Mayonesa.q, "6 cda");
  assert.equal(rows.Huevos.q, "2 uds");
  assert.ok(orderDish(favorites.Josep).steps.includes(fishCare));
  assert.ok(!orderDish(favorites.Judith).steps.includes(fishCare));
  const tasks = prepTasks(plan);
  assert.equal(tasks.filter((t) => t.id === "arroz").length, 1);
  for (const id of ["pollo", "spicy", "pesto", "huevos"])
    assert.ok(tasks.find((t) => t.id === id)?.detail);
});
test("Límites del poke, bases mixtas, proteína repetida y excepción exacta de Josep", () => {
  const valid = [[0], [0, 2], [4, 4], [1, 2], [0, 1, 2, 10, 11, 12], [0, 1]];
  const key = encodeBowl(valid);
  assert.deepEqual(decodeBowl(key), valid);
  assert.deepEqual(orderDish(key).quantities.Quinoa, [75, "g"]);
  for (const [index, bad] of [
    [0, [2]],
    [1, []],
    [2, [1, 1, 1]],
    [3, [2, 2]],
    [4, [0, 1, 2, 3, 4, 5, 6]],
    [5, []],
  ]) {
    const parts = structuredClone(valid);
    parts[index] = bad;
    assert.equal(orderDish(encodeBowl(parts)), null);
  }
  assert.equal(orderDish(favorites.Josep.replace("0012", "0013")), null);
  assert.equal(orderDish(favorites.Josep).parts[2].length, 4);
});
