import { dishes } from "./catalog.mjs";
import { bowl, groups } from "./poke.mjs";
export const DAYS = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];
export const R = [
  {
    id: "italiano",
    n: "La Trattoria",
    t: "Italiano",
    c: "#2e9e5b",
    tm: "25-35 min",
    fee: "Envío: un beso",
    d: [
      {
        id: "pizza",
        n: "Pizza",
        ds: "Masa crujiente, tomate y mozzarella que se estira",
        ing: [
          "Masa de pizza",
          "Tomate frito",
          "Mozzarella",
          "Jamón york",
          "Champiñones",
          "Orégano",
        ],
      },
      {
        id: "bolonesa",
        n: "Macarrones boloñesa",
        ds: "Los de toda la vida, con mucho queso",
        ing: [
          "Macarrones",
          "Carne picada",
          "Tomate triturado",
          "Cebolla",
          "Ajo",
          "Queso rallado",
        ],
      },
      {
        id: "carbonara",
        n: "Tallarines carbonara",
        ds: "Bacon crujiente, huevo y parmesano",
        ing: [
          "Tallarines",
          "Bacon",
          "Huevos",
          "Queso parmesano",
          "Pimienta negra",
        ],
      },
    ],
  },
  {
    id: "mexicano",
    n: "El Cactus",
    t: "Mexicano",
    c: "#e07b1f",
    tm: "20-30 min",
    fee: "Envío: un abrazo",
    d: [
      {
        id: "fajitas",
        n: "Fajitas",
        ds: "Pollo y pimientos a la sartén con tortillas",
        ing: [
          "Tortillas de trigo",
          "Pechuga de pollo",
          "Pimiento rojo",
          "Pimiento verde",
          "Cebolla",
          "Especias fajitas",
          "Guacamole",
          "Queso rallado",
        ],
      },
      {
        id: "barquitos",
        n: "Barquitos",
        ds: "Carne picada, tomatito, aguacate y queso crema",
        ing: [
          "Barquitos de tortilla",
          "Carne picada",
          "Cebolla",
          "Tomate",
          "Aguacate",
          "Queso crema",
        ],
      },
    ],
  },
  {
    id: "americano",
    n: "Route 66 Diner",
    t: "Americano",
    c: "#c62828",
    tm: "15-25 min",
    fee: "Envío: gratis",
    d: [
      {
        id: "hamburguesa",
        n: "Hamburguesa",
        ds: "Doble de carne, cheddar fundido y bacon",
        ing: [
          "Pan de hamburguesa",
          "Carne de hamburguesa",
          "Queso cheddar",
          "Lechuga",
          "Tomate",
          "Cebolla",
          "Bacon",
          "Salsas",
        ],
      },
      {
        id: "bigmac",
        n: "Ensalada Big Mac",
        ds: "Todo el sabor de la burger en bol, sin pan",
        ing: [
          "Carne picada",
          "Lechuga",
          "Tomate",
          "Cebolla",
          "Pepinillos",
          "Queso cheddar",
          "Mayonesa",
          "Ketchup",
          "Mostaza",
          "Sésamo",
        ],
      },
    ],
  },
  {
    id: "asiatico",
    n: "Seúl & Tokio",
    t: "Asiático",
    c: "#8e3b8f",
    tm: "20-30 min",
    fee: "Envío: un mimo",
    d: [
      {
        id: "fideos",
        n: "Fideos chinos",
        ds: "Salteados al wok con col lombarda y pollo",
        ing: [
          "Fideos chinos",
          "Pechuga de pollo",
          "Col lombarda",
          "Zanahoria",
          "Salsa de soja",
          "Salsa de ostras",
          "Ajo",
          "Cebolleta",
        ],
      },
      {
        id: "bibimbap",
        n: "Bibimbap",
        ds: "Arroz, verduras de colores, huevo y gochujang",
        ing: [
          "Arroz",
          "Carne de ternera",
          "Huevos",
          "Espinacas",
          "Zanahoria",
          "Brotes de soja",
          "Gochujang",
          "Aceite de sésamo",
        ],
      },
      {
        id: "gimbap",
        n: "Gimbap",
        ds: "Rollitos coreanos de arroz y alga",
        ing: [
          "Arroz",
          "Alga nori",
          "Huevos",
          "Zanahoria",
          "Pepino",
          "Surimi",
          "Aceite de sésamo",
        ],
      },
      {
        id: "buldak",
        n: "Buldak",
        ds: "Picante nivel dragón, con queso",
        ing: ["Fideos Buldak", "Queso en lonchas", "Huevos", "Cebolleta"],
      },
    ],
  },
  {
    id: "turco",
    n: "Istanbul Kebab",
    t: "Turco",
    c: "#b07a0b",
    tm: "15-20 min",
    fee: "Envío: gratis",
    d: [
      {
        id: "kebab",
        n: "Kebab",
        ds: "Pan de pita, carne y salsa de yogur",
        ing: [
          "Pan de pita",
          "Carne de kebab",
          "Lechuga",
          "Tomate",
          "Cebolla",
          "Salsa de yogur",
          "Salsa picante",
        ],
      },
    ],
  },
  {
    id: "healthy",
    n: "Green Bowl",
    t: "Healthy",
    c: "#2f8f74",
    tm: "10-20 min",
    fee: "Envío: un paseo con Mara",
    d: [
      {
        id: "poke",
        n: "Poke bowl",
        ds: "Salmón, aguacate, mango y edamame",
        ing: [
          "Arroz",
          "Salmón",
          "Aguacate",
          "Edamame",
          "Pepino",
          "Mango",
          "Salsa de soja",
          "Sésamo",
        ],
      },
      {
        id: "lentejas",
        n: "Ensalada de lentejas",
        ds: "Fresquita y completa (Mara no aprueba)",
        ing: [
          "Lentejas cocidas",
          "Tomate",
          "Pimiento rojo",
          "Cebolla morada",
          "Pepino",
          "Atún",
          "Aceite de oliva",
          "Vinagre",
        ],
      },
    ],
  },
  {
    id: "domicilio",
    n: "Coco Express",
    t: "Pedir a domicilio",
    c: "#ff4b2b",
    tm: "Lo que tarde el rider",
    fee: "Repartidora: Mara",
    d: [
      {
        id: "delivery",
        n: "Hoy no se cocina",
        ds: "Sofá, manta y pedimos fuera",
        ing: [],
      },
    ],
  },
];
R.push(
  {
    id: "casa",
    n: "Casa Mara",
    t: "Casero",
    c: "#b35e24",
    tm: "30–60 min",
    fee: "un achuchón",
    d: [],
  },
  {
    id: "huerta",
    n: "La Huerta",
    t: "Mediterráneo",
    c: "#508445",
    tm: "15–30 min",
    fee: "un beso",
    d: [],
  },
  {
    id: "desayuno",
    n: "Desayunos",
    t: "Desayunos",
    c: "#b77828",
    tm: "10–30 min",
    fee: "un buen día",
    d: [],
  },
);
for (const entry of dishes) {
  const r = R.find((r) => r.id === entry.r);
  r.d.push({ ...entry, ing: Object.keys(entry.quantities) });
}
const treats = new Set([
  "pizza",
  "carbonara",
  "hamburguesa",
  "kebab",
  "buldak",
  "bravas",
]);
for (const r of R)
  for (const d of r.d) {
    d.slots ??= ["bigmac", "poke", "bibimbap", "lentejas"].includes(d.id)
      ? "LN"
      : "LC";
    d.type = treats.has(d.id) ? "Capricho" : "Sano";
    d.tags = [
      d.type,
      ...(d.slots.includes("D") ? ["Desayuno"] : []),
      ...(d.slots.includes("L") ? ["Comida"] : []),
      ...(d.slots.includes("N")
        ? ["Cena ligera"]
        : d.slots.includes("C")
          ? ["Cena"]
          : []),
    ];
  }
export const mealsFor = (d) => [
  ...(d.slots.includes("D") ? ["Desayuno"] : []),
  ...(d.slots.includes("L") ? ["Comida"] : []),
  ...(/[CN]/.test(d.slots) ? ["Cena"] : []),
];
export const serving = (d) =>
  d.parts
    ? d.serve
    : d.serve
      ? "Judith · " + d.serve.replace("|", "  /  Josep · ")
      : "Judith · ⅖ del plato  /  Josep · ⅗ del plato";
export const DISH = {};
R.forEach((r) => r.d.forEach((d) => (DISH[d.id] = { ...d, r })));
export const normalize = (value) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
export function search(query, restaurant) {
  const words = normalize(query).split(/\s+/);
  return Object.values(DISH).filter((d) => {
    const haystack = normalize(
      [
        d.n,
        d.ds,
        d.r.t,
        d.r.n,
        ...d.ing,
        ...d.tags,
        ...(d.id === "poke" ? groups.flatMap((g) => g.items) : []),
      ].join(" "),
    );
    return (
      (!restaurant || d.r.id === restaurant) &&
      words.every((word) => haystack.includes(word))
    );
  });
}
export function readPlan(data) {
  if (!Array.isArray(data?.plan) || !Array.isArray(data.done))
    throw new Error("Invalid menu");
  return {
    plan: data.plan
      .filter(
        (p) =>
          p &&
          orderDish(p.dish) &&
          DAYS.includes(p.day) &&
          ["Desayuno", "Comida", "Cena"].includes(p.meal) &&
          Number.isSafeInteger(Number(p.id)),
      )
      .map(({ note, ...p }) => ({
        ...p,
        id: Number(p.id),
        ...(p.dish === "delivery" &&
        typeof note === "string" &&
        note &&
        note.length <= 30
          ? { note }
          : {}),
      })),
    ...(data.review ? { review: data.review } : {}),
    done: data.done.filter((i) => typeof i === "string"),
  };
}
// Cantidad orientativa para 2 personas por plato: [cantidad, unidad].
// Unidad vacía = de despensa, al gusto.
export const QTY = {
  "Aceite de oliva": [0, ""],
  "Aceite de sésamo": [0, ""],
  Aceitunas: [50, "g"],
  Aguacate: [1, "ud"],
  Ajo: [2, "dientes"],
  "Alga nori": [4, "hojas"],
  Arroz: [200, "g"],
  Atún: [2, "latas"],
  Bacon: [100, "g"],
  "Barquitos de tortilla": [8, "ud"],
  "Brotes de soja": [100, "g"],
  "Carne de hamburguesa": [2, "ud"],
  "Carne de kebab": [300, "g"],
  "Carne de ternera": [250, "g"],
  "Carne picada": [300, "g"],
  Cebolla: [1, "ud"],
  "Cebolla crujiente": [20, "g"],
  "Cebolla morada": [0.5, "ud"],
  Cebolleta: [1, "ud"],
  Champiñones: [150, "g"],
  "Col lombarda": [150, "g"],
  Edamame: [100, "g"],
  "Especias fajitas": [1, "sobre"],
  Espinacas: [100, "g"],
  "Fideos Buldak": [2, "paquetes"],
  "Fideos chinos": [200, "g"],
  Gochujang: [0, ""],
  Guacamole: [150, "g"],
  Huevos: [2, "ud"],
  Jalapeños: [30, "g"],
  "Jamón york": [100, "g"],
  Ketchup: [0, ""],
  Lechuga: [0.5, "ud"],
  "Lentejas cocidas": [400, "g"],
  Macarrones: [200, "g"],
  Mango: [1, "ud"],
  "Masa de pizza": [1, "ud"],
  Mayonesa: [0, ""],
  Maíz: [1, "lata"],
  Mostaza: [0, ""],
  Mozzarella: [125, "g"],
  Orégano: [0, ""],
  "Pan de hamburguesa": [2, "ud"],
  "Pan de pita": [2, "ud"],
  "Pechuga de pollo": [300, "g"],
  Pepinillos: [4, "ud"],
  Pepino: [0.5, "ud"],
  Pepperoni: [60, "g"],
  "Pimienta negra": [0, ""],
  "Pimiento rojo": [1, "ud"],
  "Pimiento verde": [1, "ud"],
  Piña: [100, "g"],
  "Queso cheddar": [4, "lonchas"],
  "Queso crema": [100, "g"],
  "Queso de cabra": [80, "g"],
  "Queso en lonchas": [2, "lonchas"],
  "Queso parmesano": [50, "g"],
  "Queso rallado": [50, "g"],
  Salmón: [250, "g"],
  "Salsa de ostras": [0, ""],
  "Salsa de soja": [0, ""],
  "Salsa de yogur": [0, ""],
  "Salsa picante": [0, ""],
  Salsas: [0, ""],
  Surimi: [100, "g"],
  Sésamo: [0, ""],
  Tallarines: [200, "g"],
  Tomate: [2, "ud"],
  "Tomate frito": [150, "g"],
  "Tomate triturado": [400, "g"],
  "Tortillas de trigo": [6, "ud"],
  Vinagre: [0, ""],
  Zanahoria: [1, "ud"],
};
const QTY_DISH = {
  carbonara: { Huevos: [3, "ud"] },
  gimbap: { Arroz: [250, "g"] },
  barquitos: { "Carne picada": [250, "g"], Tomate: [1, "ud"] },
  bigmac: { Tomate: [1, "ud"], "Queso cheddar": [2, "lonchas"] },
  hamburguesa: { "Queso cheddar": [2, "lonchas"] },
};
export function quantityFor(d, name) {
  if (d.quantities) return d.quantities[name] || [0, ""];
  // El catálogo original medía dos raciones completas.
  const [n, u] = QTY_DISH[d.id]?.[name] || QTY[name] || [0, ""];
  return [(n * 5) / 6, u];
}
export const qtyOf = (dishId, name) =>
  quantityFor(orderDish(dishId) || { id: dishId }, name);
const fmtN = (n) => String(Math.round(n * 100) / 100).replace(".", ",");
export function amount(sum) {
  const parts = Object.entries(sum)
    .filter(([u, n]) => u && n > 0)
    .map(([u, n]) =>
      u === "g" && n >= 1000
        ? String(Math.round(n) / 1000).replace(".", ",") + " kg"
        : u === "ud"
          ? fmtN(n) + (n === 1 ? " ud" : " uds")
          : fmtN(n) + " " + u,
    );
  return parts.join(" + ") || "al gusto";
}
export function ingredients(plan) {
  const m = {};
  const portions = {};
  plan.forEach((p) => {
    const d = orderDish(p.dish);
    if (!d) return;
    const batches = { crema: 2, muffins: 2, wraps: 2, frittata: 3 };
    const count = (portions[p.dish] = (portions[p.dish] || 0) + 1);
    if ((count - 1) % (batches[d.id] || 1)) return;
    d.ing.forEach((i) => {
      const o = (m[i] = m[i] || { c: 0, f: new Set(), sum: {} });
      o.c++;
      o.f.add(d.n);
      let [n, u] = quantityFor(d, i);
      if (
        u === "cdta" &&
        ["Aceite de oliva", "Miel", "Mostaza", "Aceite de sésamo"].includes(i)
      ) {
        n /= 3;
        u = "cda";
      }
      o.sum[u] = (o.sum[u] || 0) + n;
    });
  });
  for (const [name, o] of Object.entries(m)) {
    if (
      o.sum.ud &&
      [
        "Huevos",
        "Pan de hamburguesa",
        "Tortillas de trigo",
        "Pan de pita",
        "Masa de pizza",
        "Carne de hamburguesa",
        "Barquitos de tortilla",
      ].includes(name)
    )
      o.sum.ud = Math.ceil(o.sum.ud);
    for (const unit of ["g", "ml"])
      if (o.sum[unit]) o.sum[unit] = Math.round(o.sum[unit]);
    o.q = amount(o.sum);
  }
  return Object.entries(m).sort((a, b) => a[0].localeCompare(b[0], "es"));
}

// V1 stores a mask over the original ingredients followed by these extras.
// Keep both lists in order. Change the version if any positions move.
export const extras = {
  pizza: [
    "Bacon",
    "Cebolla",
    "Aceitunas",
    "Piña",
    "Atún",
    "Pimiento rojo",
    "Queso cheddar",
    "Pepperoni",
  ],
  hamburguesa: [
    "Huevos",
    "Aguacate",
    "Pepinillos",
    "Jalapeños",
    "Champiñones",
    "Cebolla crujiente",
    "Queso de cabra",
  ],
  bigmac: ["Bacon", "Aguacate", "Cebolla crujiente", "Jalapeños"],
  bolonesa: ["Champiñones", "Zanahoria", "Orégano"],
  carbonara: ["Champiñones", "Cebolla", "Queso de cabra"],
  fajitas: ["Jalapeños", "Tomate", "Maíz"],
  barquitos: ["Maíz", "Jalapeños", "Queso rallado"],
  fideos: ["Huevos", "Champiñones", "Sésamo"],
  bibimbap: ["Pepino", "Champiñones", "Sésamo"],
  gimbap: ["Aguacate", "Atún", "Queso crema"],
  buldak: ["Sésamo", "Maíz", "Champiñones"],
  kebab: ["Queso de cabra", "Pepino", "Jalapeños"],
  poke: ["Cebolla crujiente", "Zanahoria", "Queso crema"],
  lentejas: ["Maíz", "Aguacate", "Aceitunas"],
  delivery: [],
};
for (const d of dishes) extras[d.id] = [];
export function options(id) {
  return [...DISH[id].ing, ...extras[id]];
}
export function variant(id, selected) {
  const all = options(id);
  const mask = all.reduce(
    (bits, name, i) => (selected.includes(name) ? bits | (1 << i) : bits),
    0,
  );
  if (mask === (1 << DISH[id].ing.length) - 1) return id;
  if (!mask) throw new Error("Elige al menos un ingrediente");
  return id + "_v1_" + mask.toString(36);
}
export function orderDish(key) {
  if (typeof key !== "string") return null;
  if (Object.hasOwn(DISH, key)) return DISH[key];
  if (key.startsWith("poke_p2_")) {
    const built = bowl(key);
    return built ? { ...DISH.poke, ...built } : null;
  }
  const match = /^([a-z]+)_v1_([a-z0-9]{1,5})$/.exec(key);
  if (!match || !Object.hasOwn(DISH, match[1])) return null;
  const [, id, raw] = match,
    d = DISH[id],
    all = options(id),
    mask = parseInt(raw, 36);
  if (!mask || mask >= 2 ** all.length || mask.toString(36) !== raw)
    return null;
  const ing = all.filter((_, i) => mask & (1 << i));
  const removed = d.ing.filter((name) => !ing.includes(name));
  const added = extras[id].filter((name) => ing.includes(name));
  const note = [
    removed.length ? "Sin " + removed.join(", ") : "",
    added.length ? "Extra de " + added.join(", ") : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return { ...d, ing, note };
}
export function orderName(key) {
  const d = orderDish(key);
  return d.note ? d.n + " (" + d.note + ")" : d.n;
}

// Nombre visible de un pedido del menú (con la nota de «pedir fuera»).
export function rowName(p) {
  if (p.dish === "delivery" && p.note) return "Pedimos " + p.note;
  return orderDish(p.dish) ? orderName(p.dish) : p.dish;
}
