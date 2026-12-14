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
    const haystack = normalize([d.n, d.ds, d.r.t, d.r.n, ...d.ing].join(" "));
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
          ["Comida", "Cena"].includes(p.meal) &&
          Number.isSafeInteger(Number(p.id)),
      )
      .map((p) => ({ ...p, id: Number(p.id) })),
    done: data.done.filter((i) => typeof i === "string"),
  };
}
export function ingredients(plan) {
  const m = {};
  plan.forEach((p) => {
    const d = orderDish(p.dish);
    (d?.ing || []).forEach((i) => {
      (m[i] = m[i] || { c: 0, f: new Set() }).c++;
      m[i].f.add(d.n);
    });
  });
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
