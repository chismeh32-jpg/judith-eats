// Cada posición forma parte del formato p2. No reordenar opciones guardadas.
export const groups = [
  { title: "Tamaño", items: ["Mediano", "Grande"], min: 1, max: 1 },
  {
    title: "Base",
    items: ["Arroz de sushi", "Arroz integral", "Quinoa", "Fideos de arroz"],
    min: 1,
    max: 2,
    repeat: true,
  },
  {
    title: "Proteína",
    items: ["Pollo", "Atún", "Salmón", "Gambas", "Tofu crujiente"],
    min: 0,
    max: 2,
    repeat: true,
  },
  {
    title: "Salsas",
    items: [
      "Soja teriyaki",
      "Spicy mayo",
      "Mayo-pesto",
      "Soja y sésamo",
      "Ponzu",
    ],
    min: 1,
    max: 2,
  },
  {
    title: "Toppings",
    items: [
      "Guacamole",
      "Queso crema",
      "Pico de gallo",
      "Huevo cocido",
      "Cebolla roja",
      "Aceituna negra",
      "Dados de queso",
      "Edamame",
      "Pepino",
      "Mango",
      "Maíz",
      "Zanahoria",
      "Col lombarda",
    ],
    min: 0,
    max: 6,
  },
  {
    title: "Crujiente",
    items: [
      "Chips de plátano",
      "Crunchy nachos",
      "Nueces",
      "Semillas de sésamo",
      "Cebolla crujiente",
    ],
    min: 1,
    max: 2,
  },
];
export const favorites = {
  Judith: "poke_p2_0_0_00_0_01234_03",
  Josep: "poke_p2_1_0_0012_12_01356_12",
};
export function encodeBowl(selection) {
  return (
    "poke_p2_" +
    selection
      .map((group) =>
        [...group]
          .sort((a, b) => a - b)
          .map((i) => i.toString(16))
          .join(""),
      )
      .join("_")
  );
}
export function decodeBowl(key) {
  if (typeof key !== "string" || !/^poke_p2_[0-9a-c_]{6,23}$/.test(key))
    return null;
  const parts = key
    .slice(8)
    .split("_")
    .map((s) => Array.from(s, (c) => parseInt(c, 16)));
  if (parts.length !== 6 || encodeBowl(parts) !== key) return null;
  if (key === favorites.Josep) return parts;
  return parts.every((values, i) => {
    const g = groups[i];
    return (
      values.length >= g.min &&
      values.length <= g.max &&
      values.every((v) => v < g.items.length) &&
      (g.repeat || new Set(values).size === values.length)
    );
  })
    ? parts
    : null;
}
export function selectionNames(parts) {
  return parts.map((values, i) =>
    [...new Set(values)]
      .map(
        (v) =>
          groups[i].items[v] +
          (values.filter((x) => x === v).length === 2 ? " ×2" : ""),
      )
      .join(", "),
  );
}
export const riceCare =
  "Enfría el arroz en porciones pequeñas en una hora. En nevera, consúmelo en 24 h. Congela enseguida el resto.";
export const fishCare =
  "Usa atún o salmón crudos solo si están indicados para consumo en crudo, ultracongelados o preparados para sushi. Mantén la cadena de frío. En caso de duda, cocínalos.";
export function bowl(key) {
  const parts = decodeBowl(key);
  if (!parts) return null;
  const [size, bases, proteins, sauces, tops, crunch] = parts;
  const names = selectionNames(parts),
    large = !!size[0];
  const quantities = {},
    steps = [];
  function add(name, n = 0, u = "ud") {
    const old = quantities[name]?.[0] || 0;
    quantities[name] = [old + n, n ? u : ""];
  }
  const baseGrams = large ? 200 : 150;
  for (const i of new Set(bases)) {
    const grams =
      (baseGrams * bases.filter((x) => x === i).length) / bases.length;
    const name = groups[1].items[i];
    add(name, grams, "g");
    if (i === 0) {
      add("Vinagre de arroz", 1, "cda");
      add("Azúcar", 1, "cdta");
      add("Sal");
      steps.push(
        `Lava y cuece ${grams} g de arroz de sushi. Aliña con 1 cda de vinagre de arroz, 1 cdta de azúcar y una pizca de sal.`,
      );
    } else
      steps.push(
        `Prepara ${grams} g de ${name.toLowerCase()} según el envase y deja templar.`,
      );
  }
  if (proteins.some((i) => i === 1 || i === 2)) steps.unshift(fishCare);
  for (const i of new Set(proteins)) {
    const grams = proteins.filter((x) => x === i).length * (large ? 80 : 60);
    const name = [
      "Pechuga de pollo",
      "Atún para sushi",
      "Salmón para sushi",
      "Gambas",
      "Tofu",
    ][i];
    add(name, grams, "g");
    if (i === 0) {
      add("Salsa teriyaki", 2, "cda");
      steps.push(
        `Corta ${grams} g de pollo en dados. Hazlo a la plancha 6–8 min, hasta los 74 °C en el centro. Añade 2 cdas de teriyaki y cocina 1 min más.`,
      );
    } else if (i === 3)
      steps.push("Cocina las gambas hasta que estén opacas y firmes.");
    else if (i === 4)
      steps.push(
        "Seca y corta el tofu en dados. Dóralo en una sartén hasta que quede crujiente.",
      );
    else
      steps.push(
        `Corta ${grams} g de ${name.toLowerCase()} en dados con utensilios limpios y reserva en frío.`,
      );
  }
  for (const i of sauces) {
    if (i === 0) {
      if (!proteins.includes(0)) add("Salsa teriyaki", 2, "cda");
    }
    if (i === 1 || i === 2) {
      add("Mayonesa", 3, "cda");
      add(i === 1 ? "Sriracha" : "Pesto", 1, i === 1 ? "cdta" : "cda");
      steps.push(
        i === 1
          ? "Spicy mayo · Mezcla 3 cdas de mayonesa y 1 cdta de sriracha."
          : "Mayo-pesto · Mezcla 3 cdas de mayonesa y 1 cda de pesto.",
      );
    }
    if (i === 3) {
      add("Salsa de soja", 2, "cda");
      add("Sésamo", 1, "cdta");
    }
    if (i === 4) add("Ponzu", 2, "cda");
  }
  for (const i of tops) {
    if (i === 0 || i === 2) {
      add("Zumo de lima", 1, "cda");
      add("Sal");
      add("Cebolla", 0.25);
      if (i === 0) {
        add("Aguacate", 0.5);
        steps.push(
          "Guacamole · Machaca el aguacate con zumo de lima, sal y un poco de cebolla.",
        );
      } else {
        add("Tomate", 1);
        add("Cilantro");
        steps.push(
          "Pico de gallo · Pica tomate, cebolla y cilantro. Aliña con lima y sal.",
        );
      }
    } else if (i === 3) {
      add("Huevos", 1);
      steps.push("Cuece el huevo 10–12 minutos, enfría, pela y corta.");
    } else {
      const [name, n, u] = {
        4: ["Cebolla morada", 0.25],
        5: ["Aceitunas negras", 30, "g"],
        8: ["Pepino", 0.25],
        9: ["Mango", 0.25],
        10: ["Maíz", 0.5, "lata"],
        11: ["Zanahoria", 0.5],
      }[i] || [groups[4].items[i], 40, "g"];
      add(name, n, u);
      if (i === 7)
        steps.push("Cuece el edamame según el envase y retira las vainas.");
    }
  }
  for (const i of crunch)
    add(
      i === 3 ? "Sésamo" : groups[5].items[i],
      i === 3 ? 1 : 15,
      i === 3 ? "cdta" : "g",
    );
  steps.push(
    `Monta el bowl sobre la base. ${tops.length ? "Prepara y reparte " + names[4] + ". " : ""}Añade ${names[3]} y termina con ${names[5]} justo al servir.`,
  );
  const person = Object.keys(favorites).find((k) => favorites[k] === key);
  return {
    n: person ? "Poke de " + person : "Poke a tu gusto",
    note: names.filter(Boolean).join(" · "),
    parts,
    steps,
    quantities,
    ing: Object.keys(quantities),
    serve: large
      ? "Grande · 1 bowl para Josep"
      : "Mediano · 1 bowl para Judith",
  };
}
