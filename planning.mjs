import { DISH, orderDish, mealsFor, DAYS } from "./menu.mjs?v=8";
import { riceCare } from "./poke.mjs";
const all = Object.values(DISH);
export function eligible(d, meal, day) {
  return (
    mealsFor(d).includes(meal) &&
    !(d.id === "aplastadas" && meal === "Desayuno" && DAYS.indexOf(day) < 5)
  );
}
export function alternatives(row, ratings = {}) {
  const original = orderDish(row.dish);
  return all
    .filter(
      (d) =>
        d.id !== original.id &&
        d.id !== "delivery" &&
        d.type === original.type &&
        eligible(d, row.meal, row.day) &&
        (row.meal !== "Cena" ||
          !original.slots.includes("N") ||
          d.slots.includes("N")),
    )
    .sort((a, b) => (ratings[b.id] || 0) - (ratings[a.id] || 0))
    .slice(0, 3);
}
export function suggestion(day, meal, ratings = {}) {
  const choices = all.filter(
    (d) =>
      d.type === "Sano" &&
      d.id !== "delivery" &&
      eligible(d, meal, day) &&
      (meal !== "Cena" || d.slots.includes("N")),
  );
  const index = DAYS.indexOf(day) % choices.length;
  return [...choices.slice(index), ...choices.slice(0, index)].sort(
    (a, b) => (ratings[b.id] || 0) - (ratings[a.id] || 0),
  )[0];
}
export function surprise(list, ratings = {}, random = Math.random) {
  const priorities = list.map((d) =>
    ratings[d.id] === 1 ? 6 : ratings[d.id] === -1 ? 0.25 : 1,
  );
  let n = random() * priorities.reduce((a, b) => a + b, 0);
  return list.find((_, i) => (n -= priorities[i]) < 0) || list.at(-1);
}
export function prepTasks(plan) {
  const tasks = new Map();
  const add = (id, order, min, title, detail, source) => {
    if (!tasks.has(id))
      tasks.set(id, { id, order, min, title, detail, sources: new Set() });
    tasks.get(id).sources.add(source);
  };
  for (const p of plan) {
    const d = orderDish(p.dish),
      source = p.id;
    const has = (...names) => names.some((i) => d.ing.includes(i));
    const task = (...args) => add(...args, source);
    const batch = {
      pastel: [
        55,
        "Hornear el pastel de patata y carne",
        "Guarda porciones hasta 3 días en frío.",
      ],
      muffins: [
        25,
        "Hornear los muffins de huevo y bacon",
        "180 °C · 12 unidades. Hasta 4 días en frío o 2 meses congelados.",
      ],
      wraps: [
        20,
        "Preparar los wraps de desayuno",
        "Congela los 5 wraps por separado. Retira el film al recalentar.",
      ],
      frittata: [
        30,
        "Hornear la frittata",
        "180 °C · 8 porciones. Hasta 4 días en frío.",
      ],
      crema: [
        35,
        "Hacer la crema de calabaza",
        "Reserva la mitad para otra noche. Hasta 3 días en frío o congela.",
      ],
      mediterranea: [
        15,
        "Montar la ensalada de lentejas",
        "Deja el aliño aparte. Conserva 2–3 días en frío.",
      ],
    }[d.id];
    if (batch) {
      task(d.id, 1, ...batch);
      continue;
    }
    if (has("Arroz", "Arroz de sushi", "Arroz integral"))
      task("arroz", 2, 25, "Cocer y enfriar el arroz", riceCare);
    if (["tostada", "templada"].includes(d.id) || d.parts?.[4].includes(3))
      task(
        "huevos",
        2,
        12,
        "Cocer los huevos",
        "Enfría y conserva con cáscara hasta 5 días en la nevera.",
      );
    if (d.id === "tostada")
      task(
        "tomate",
        3,
        5,
        "Rallar el tomate",
        "Guarda 2–3 días en frío. Corta el aguacate al momento.",
      );
    if (
      has(
        "Zanahoria",
        "Pepino",
        "Pimiento rojo",
        "Col lombarda",
        "Lechuga",
        "Lechuga romana",
      )
    )
      task(
        "verduras",
        3,
        12,
        "Lavar y cortar verduras",
        "Guárdalas secas y separadas. Monta los rollitos y aliña las ensaladas el mismo día.",
      );
    if (d.parts) {
      for (const i of d.parts[3]) {
        const sauce = [
          "soja teriyaki",
          "spicy mayo",
          "mayo-pesto",
          "soja y sésamo",
          "ponzu",
        ][i];
        task(
          ["teriyaki", "spicy", "pesto", "sesamo", "ponzu"][i],
          4,
          4,
          "Preparar " + sauce,
          d.steps.find((s) => s.toLowerCase().startsWith(sauce)) ||
            "Separa la salsa en un tarro cerrado y conserva en frío.",
        );
      }
      if (d.parts[2].includes(0))
        task(
          "pollo",
          5,
          10,
          "Cocinar el pollo teriyaki",
          d.steps.find((s) => s.startsWith("Corta") && s.includes("pollo")),
        );
    } else if (has("Pechuga de pollo") && d.id !== "mostaza")
      task(
        "plancha",
        5,
        12,
        "Cocinar el pollo a la plancha",
        "Cocina hasta 74 °C en el centro y separa en porciones.",
      );
    if (
      !Array.from(tasks.values()).some((t) => t.sources.has(source)) &&
      d.id !== "delivery"
    )
      task(
        d.id,
        4,
        5,
        "Organizar · " + d.n,
        "Separa los ingredientes y reserva la cocción para el mismo día.",
      );
  }
  return [...tasks.values()]
    .sort((a, b) => a.order - b.order)
    .map((t) => ({ ...t, key: t.id + ":" + Math.max(...t.sources) }));
}
