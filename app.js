import { installButton, install } from "./install.js";
import { recipes, stepsFor } from "./recipes.mjs";
import { listen } from "./live.js";
import {
  R,
  DAYS,
  DISH,
  search,
  ingredients,
  readPlan,
  orderDish,
  orderName,
  extras,
  variant,
} from "./menu.mjs";
import { rpc, ls } from "./api.js";
const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const todayName = () => DAYS[(new Date().getDay() + 6) % 7];
const toast = $("#toast");
let tt;
const say = (t) => {
  toast.textContent = t;
  toast.classList.add("show");
  clearTimeout(tt);
  tt = setTimeout(() => toast.classList.remove("show"), 4200);
};
const YAY = [
  "¡Mara-villoso!",
  "¡Coco-aprobado!",
  "¡Qué rico, Judith!",
  "¡Mara mueve la cola!",
  "¡Pedido recibido!",
];
const root = $("#root"),
  dlg = $("#dlg");
const icon = (name) =>
  `<svg aria-hidden="true"><use href="assets/icons.svg#${name}"/></svg>`;
const pic = (id) => `<img src="img/${id}.jpg" alt="" loading="lazy">`;
const empty = () => ({ plan: [], done: [] });
function localPlan() {
  try {
    return readPlan(JSON.parse(ls.get("je-local")));
  } catch {
    return empty();
  }
}
let pollTimer;
let S = localPlan(),
  code = null,
  busy = false,
  offline = false;
let view = "home",
  cur = null,
  q = "",
  slot = null;
let favorites = new Set(
  R.filter((r) => ls.get("fav-" + r.id)).map((r) => r.id),
);
const shop = () => ingredients(S.plan);
const tabs = {
  home: ["utensils", "Explorar"],
  week: ["calendar-days", "Mi semana"],
  shop: ["shopping-basket", "Compra"],
  fav: ["heart", "Favoritos"],
  kitchen: ["house", "Cocina"],
};
function status() {
  $("#account").innerHTML =
    icon("house") +
    (busy
      ? "Guardando…"
      : offline
        ? "Sin conexión"
        : code
          ? "En casa"
          : "Mi casa") +
    icon("chevron-down");
  $("#account").disabled = busy;
  document.body.classList.toggle("busy", busy);
}
function render() {
  status();
  $("nav").innerHTML = Object.entries(tabs)
    .map(
      ([v, [i, label]]) =>
        `<button data-v="${v}" ${view === v ? 'aria-current="page"' : ""}>${icon(i)}${label}${v === "week" && S.plan.length ? `<small>${S.plan.length}</small>` : ""}</button>`,
    )
    .join("");
  if (
    cooking &&
    !S.plan.some((item) => item.id === cooking.id && item.dish === cooking.dish)
  )
    cooking = null;
  root.innerHTML =
    view === "kitchen"
      ? kitchen()
      : view === "week"
        ? vWeek()
        : view === "shop"
          ? vShop()
          : view === "fav"
            ? `<h1>Favoritos</h1>${restaurants(R.filter((r) => favorites.has(r.id))) || '<div class="empty">Pulsa el corazón de un restaurante para guardarlo aquí.<button class="pri" data-v="home">Explorar restaurantes</button></div>'}`
            : home();
}
function go(v) {
  if (v !== "kitchen") {
    stopAwake();
    cooking = null;
    selectedDay = null;
  }
  view = v;
  cur = null;
  q = "";
  slot = null;
  render();
  poll();
  scrollTo(0, 0);
}
const emoji = ["🍕", "🌮", "🍔", "🍜", "🥙", "🥗", "🛵"];
function home() {
  const today = S.plan.filter((p) => p.day === todayName());
  return `<section class="hero">
 <div class="note">¡Mara al reparto!<svg viewBox="0 0 90 45"><path d="M4 3 Q18 53 84 19 M68 15 L85 19 75 33"/></svg></div>
 <div class="intro"><h1>¿Qué te apetece<br> hoy, <em>Judith?</em></h1>
 <p>Tú eliges, él cocina y Mara supervisa.</p>
 <label class="search">${icon("search")}<input type="search" aria-label="Buscar platos, restaurantes o ingredientes" placeholder="Busca platos o ingredientes…" id="q" value="${esc(q)}"></label></div></section>
 ${slot ? `<button class="today" data-v="week">${icon("arrow-left")} Eligiendo para el ${slot.day.toLowerCase()} · ${slot.meal}</button>` : today.length ? `<button class="today" data-v="week">Hoy toca ${today.map((p) => esc(orderName(p.dish))).join(" + ")} ${icon("arrow-right")}</button>` : ""}
 <div class="chips"><button data-filter="" aria-pressed="${!cur}">${icon("grid-2x2")}Todos</button>${R.map((r, i) => `<button data-filter="${r.id}" aria-pressed="${cur === r.id}"><span>${emoji[i]}</span>${i === 6 ? "A domicilio" : r.t}</button>`).join("")}</div>
 <section id="results">${results()}</section>`;
}
function results() {
  const r = R.find((r) => r.id === cur),
    list = search(q, cur);
  return `<div class="heading"><h2>${q.trim() ? "Resultados" : r ? esc(r.n) : "Restaurantes"}</h2>${list.length ? `<button id="random">${icon("dices")}Sorpréndeme</button>` : ""}</div>
 ${r || q.trim() ? (list.length ? `<div class="grid">${list.map((d) => `<button class="card" data-d="${d.id}"><div class="cover">${pic(d.id)}<span class="pill">${esc(d.r.n)}</span></div><div class="b"><h3>${esc(d.n)}${icon("plus")}</h3>${esc(d.ds)}</div></button>`).join("")}</div>` : '<div class="empty">Ni Mara lo encuentra. Prueba con otro ingrediente.<button class="pri" data-filter="">Ver todos</button></div>') : restaurants(R)}`;
}
function restaurants(list) {
  if (!list.length) return "";
  return `<div class="grid">${list
    .map((r) => {
      const n = S.plan.filter((p) => orderDish(p.dish).r.id === r.id).length;
      return `<article><button class="card" data-filter="${r.id}"><div class="cover">${pic(r.id)}<span class="pill">${esc(r.t)}</span>${n ? `<span class="count">${n} esta semana</span>` : ""}</div>
 <div class="b"><h3>${esc(r.n)}<small>★ <b>5.0</b></small></h3><div class="meta">${icon("clock")}${esc(r.tm)} · ${esc(r.fee.replace("Envío: ", ""))}</div></div></button>
 <button class="fav" data-fav="${r.id}" aria-label="Favorito · ${esc(r.n)}" aria-pressed="${favorites.has(r.id)}">${icon("heart")}</button></article>`;
    })
    .join("")}</div>`;
}
function vWeek() {
  const tn = todayName();
  return `<div><h2 class="sec" >Mi semana</h2><div class="week">${DAYS.map(
    (dy) =>
      `<div class="day ${dy === tn ? "now" : ""}"><h3>${dy}${dy === tn ? "<small>Hoy</small>" : ""}</h3>${[
        "Comida",
        "Cena",
      ]
        .map((m) => {
          const L = S.plan.filter((p) => p.day === dy && p.meal === m);
          return `<div class="slot"><div class="lbl">${m}</div>${L.length ? `<div style="flex:1;display:grid;gap:6px">${L.map((p) => `<div class="item"><div class="th" style="background:${orderDish(p.dish).r.c}">${pic(orderDish(p.dish).id)}</div><span>${esc(orderDish(p.dish).n)}${note(orderDish(p.dish))}</span><button class="x" aria-label="Quitar" data-rm="${Number(p.id)}">×</button></div>`).join("")}</div>` : `<button class="add" data-slot="${dy}" data-meal="${m}">+ Elegir plato</button>`}</div>`;
        })
        .join("")}</div>`,
  ).join("")}</div>
 <div class="row"><a class="pri"  target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text())}">Enviar por WhatsApp</a><button class="ghost" id="copy">Copiar</button><button class="ghost" id="clr">Vaciar semana</button></div></div>`;
}
function vShop() {
  const L = shop(),
    done = new Set(S.done),
    k = L.filter(([i]) => done.has(i)).length;
  return `<div><h2 class="sec" >La Coco-ina de Mara</h2><p >Lista de la compra de la semana · ${k}/${L.length} en el carrito</p>
 ${
   L.length
     ? `<div class="shopbox"><div class="prog"><i style="width:${L.length ? (k / L.length) * 100 : 0}%"></i></div><ul class="shop">${L.map(([i, o]) => `<li><label><input type="checkbox" data-k="${esc(i)}" ${done.has(i) ? "checked" : ""}><span>${esc(i)}<span class="for">${esc([...o.f].join(", "))}</span></span><span class="q">${o.c > 1 ? "×" + o.c : ""}</span></label></li>`).join("")}</ul></div>
 <div class="row"><a class="pri"  target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text())}">Enviar por WhatsApp</a><button class="ghost" id="copy">Copiar</button></div>`
     : `<div class="empty"><b>Nevera tranquila</b>Cuando Judith elija platos, aquí saldrán los ingredientes.</div>`
 }</div>`;
}
function text() {
  let t = "*Judith Eats — menú de la semana*\n";
  DAYS.forEach((dy) =>
    S.plan
      .filter((p) => p.day === dy)
      .forEach((p) => (t += `• ${dy} (${p.meal}): ${orderName(p.dish)}\n`)),
  );
  const L = shop();
  if (L.length) {
    t += "\n*Lista de la compra*\n";
    L.forEach(([i, o]) => (t += `- ${i}${o.c > 1 ? " ×" + o.c : ""}\n`));
  }
  return t;
}

function modal(html) {
  dlg.innerHTML =
    `<button class="close" aria-label="Cerrar">${icon("x")}</button>` + html;
  dlg.showModal();
  dlg.scrollTop = 0;
}
function note(d) {
  return d.note ? `<small class="changes">${esc(d.note)}</small>` : "";
}
function customize(d) {
  if (!d.ing.length) return "";
  const chips = (names, on) =>
    names
      .map(
        (name) =>
          `<button type="button" class="ingredient" data-name="${esc(name)}" aria-pressed="${on}">${icon(on ? "check" : "plus")}${esc(name)}</button>`,
      )
      .join("");
  return `<section class="custom">
 <div class="customHead"><h3>A tu gusto</h3><button type="button" id="resetDish">Restablecer</button></div>
 <div class="options" role="group" aria-label="Ingredientes de la receta">${chips(d.ing, true)}</div>
 <details><summary>¿Algún extra? <span id="extraCount"></span></summary>
 <div class="options" role="group" aria-label="Extras">${chips(extras[d.id], false)}</div></details>
 <div id="selection" role="status"></div>
 </section>`;
}
function dish(id, draft) {
  const d = DISH[id],
    pick =
      draft?.pick ??
      (slot
        ? { ...slot }
        : {
            day: todayName(),
            meal: new Date().getHours() < 17 ? "Comida" : "Cena",
          });
  modal(`<div class="cover">${pic(id)}</div><div class="pad"><h2 id="title">${esc(d.n)}</h2><p>${esc(d.ds)}</p>
 ${customize(d)}
 <h3>¿Qué día?</h3><div class="seg">${DAYS.map((x) => `<button data-day="${x}" aria-label="${x}">${x.slice(0, 2)}</button>`).join("")}</div>
 <div class="seg"><button data-meal="Comida">Comida</button><button data-meal="Cena">Cena</button></div>
 <button class="pri full" id="add"></button>
 ${!code ? '<button id="link" class="full">Entrar en mi casa para enviar a Cocina</button>' : ""}</div>`);
  let key = id;
  const choices = [...dlg.querySelectorAll(".ingredient")];
  function select(button, on) {
    button.setAttribute("aria-pressed", on);
    button.querySelector("svg").outerHTML = icon(on ? "check" : "plus");
  }
  if (draft) {
    choices.forEach((button) =>
      select(button, draft.names.includes(button.dataset.name)),
    );
    if (choices.length)
      $(".custom details").open = draft.names.some((name) =>
        extras[id].includes(name),
      );
  }
  for (const button of choices)
    button.onclick = () => {
      select(button, button.getAttribute("aria-pressed") !== "true");
      update();
    };
  if (choices.length)
    $("#resetDish").onclick = () => {
      choices.forEach((button) =>
        select(button, d.ing.includes(button.dataset.name)),
      );
      update();
    };
  function update() {
    if (choices.length) {
      const selected = choices
        .filter((b) => b.getAttribute("aria-pressed") === "true")
        .map((b) => b.dataset.name);
      key = selected.length ? variant(id, selected) : null;
      const count = selected.filter((name) => extras[id].includes(name)).length;
      $("#extraCount").textContent = count ? "+" + count : "";
      $("#selection").textContent = key
        ? orderDish(key).note ||
          "Receta original · Toca un ingrediente para quitarlo"
        : "Elige al menos un ingrediente";
      $("#add").disabled = !key;
      $("#resetDish").disabled = key === id;
    }
    for (const b of dlg.querySelectorAll(".seg button"))
      b.setAttribute(
        "aria-pressed",
        b.dataset.day === pick.day || b.dataset.meal === pick.meal,
      );
    $("#add").textContent =
      `${code ? "Pedir para el" : "Guardar aquí ·"} ${pick.day.toLowerCase()} · ${pick.meal}`;
  }
  update();
  for (const b of dlg.querySelectorAll(".seg button"))
    b.onclick = () => {
      Object.assign(pick, b.dataset);
      update();
    };
  if (!code)
    $("#link").onclick = () => {
      const names = choices
        .filter((b) => b.getAttribute("aria-pressed") === "true")
        .map((b) => b.dataset.name);
      dlg.close();
      account("", () => dish(id, { names, pick }));
    };
  $("#add").onclick = () => {
    dlg.close();
    save(
      "je_add",
      { p_day: pick.day, p_meal: pick.meal, p_dish: key },
      (s) => s.plan.push({ ...pick, dish: key, id: Date.now() }),
      YAY[Math.floor(Math.random() * YAY.length)],
    );
  };
}
function account(error = "", resume) {
  modal(`<div class="pad"><h2 id="title">Mi casa</h2>
 ${
   code
     ? `<p>${offline ? "No se ha podido actualizar la semana." : "Menú compartido con tu casa."}</p><button class="pri" id="refresh">Actualizar</button> <button class="ghost" id="leave">Salir de casa</button>`
     : `<p>Tu menú se guarda en este dispositivo. Para ver la semana compartida, introduce el código de casa. Los dos menús se mantienen separados.</p>
 <form><input type="password" aria-label="Código de casa" placeholder="Código de casa" required pattern="[A-Za-z0-9]{10,64}" maxlength="64" autocomplete="off"><p role="alert">${error}</p><button class="pri">Entrar en casa</button></form>`
 }
 <section class="preferences">
 <label for="start">Al abrir Judith Eats</label>
 <select id="start">${Object.entries(tabs)
   .map(
     ([v, [, label]]) =>
       `<option value="${v}" ${v === (ls.get("je-start") || "home") ? "selected" : ""}>${label}</option>`,
   )
   .join("")}</select>
 ${installButton()}</section></div>`);
  $("#start").onchange = (e) => ls.set("je-start", e.target.value);
  if ($("#install"))
    $("#install").onclick = () => {
      dlg.close();
      install(modal);
    };
  if (code) {
    $("#refresh").onclick = () => {
      dlg.close();
      refresh();
    };
    $("#leave").onclick = () => {
      dlg.close();
      leave();
    };
  } else
    $("form").onsubmit = (e) => {
      e.preventDefault();
      const key = $("form input").value;
      dlg.close();
      connect(key, resume);
    };
}
function leave() {
  live?.close();
  live = null;
  connected = false;
  revision++;
  code = null;
  offline = false;
  ls.del("je-code");
  S = localPlan();
  go("home");
}
async function connect(key, resume) {
  busy = true;
  status();
  try {
    S = readPlan(await rpc(key, "je_get"));
    code = key;
    ls.set("je-code", key);
    ls.del("je-cache");
    go(view);
    live = listen(key, schedule, (value) => {
      connected = value;
      poll();
      if (view === "kitchen") render();
    });
  } catch (e) {
    if (e.message === "auth") {
      if (ls.get("je-code") === key) ls.del("je-code");
      account("Código no válido.", resume);
    } else account("No se pudo conectar. Vuelve a intentarlo.", resume);
  } finally {
    busy = false;
    status();
  }
  if (code) resume?.();
}
let lastDay = todayName();
let live = null,
  connected = false,
  reading = false,
  pending = false,
  revision = 0,
  audio = null;
let selectedDay = null;
let cooking = null;
let wakeLock = null;
let wantAwake = false;
async function keepAwake() {
  if (!wantAwake || document.hidden || wakeLock || view !== "kitchen") return;
  try {
    const lock = await navigator.wakeLock.request("screen");
    if (view !== "kitchen" || !wantAwake || wakeLock) {
      await lock.release();
      return;
    }
    wakeLock = lock;
    lock.addEventListener("release", () => {
      if (wakeLock === lock) {
        wakeLock = null;
        showWakeStatus();
      }
    });
  } catch {
    wantAwake = false;
    say("El dispositivo no permite mantener la pantalla encendida");
  }
  showWakeStatus();
}
function showWakeStatus() {
  const button = $("#awake");
  if (button) {
    button.textContent = wakeLock
      ? "Pantalla activa"
      : "Mantener pantalla encendida";
    button.setAttribute("aria-pressed", !!wakeLock);
  }
}
function stopAwake() {
  wantAwake = false;
  wakeLock?.release();
  wakeLock = null;
  showWakeStatus();
}
document.addEventListener("visibilitychange", keepAwake);
function recipePanel() {
  const d = orderDish(cooking.dish),
    steps = stepsFor(d),
    index = cooking.step;
  return `<section class="guide" id="guide" aria-label="Receta paso a paso">
 <div class="guidePhoto">${pic(d.id)}<button class="close" data-action="exit" aria-label="Cerrar receta">${icon("x")}</button></div>
 <div class="steps"><h2>${esc(d.n)}</h2>${note(d)}
 <details><summary>Ingredientes · ${d.ing.length}</summary>${esc(d.ing.join(" · "))}</details>
 <div class="track">${steps.map((_, i) => `<i class="${i <= index ? "passed" : ""}"></i>`).join("")}</div>
 <div aria-live="polite"><b>Paso ${index + 1} de ${steps.length}</b><p>${esc(steps[index])}</p></div>
 <div class="actions"><button data-action="prev" class="ghost" ${index === 0 ? "disabled" : ""}>${icon("arrow-left")}Anterior</button>
 <button data-action="next" class="pri">${index + 1 === steps.length ? "¡Listo!" : "Siguiente"}${icon(index + 1 === steps.length ? "check" : "arrow-right")}</button></div></div></section>`;
}
function kitchen() {
  const today = todayName(),
    day = selectedDay || today;
  const orders = S.plan.filter((p) => p.day === day);
  const liveLabel = !code
    ? "En este dispositivo"
    : offline
      ? "Sin conexión"
      : connected
        ? "En directo"
        : "Actualización automática";
  return `<section class="chef">
 <div><span class="signal" role="status"><i class="${code && !offline ? "online" : ""}"></i>${liveLabel}</span>
 <h1>Cocina</h1>
 <p>${!code ? "Usa el mismo código que Judith para recibir sus pedidos." : offline ? "Último menú recibido. Intentando reconectar…" : "Mara te avisa si cambia el pedido. Deja la app abierta."}</p>
 <div class="actions">${!code ? '<button class="pri" id="join">Entrar en mi casa</button>' : ""}<button class="ghost" id="sound" aria-pressed="${!!audio}">${audio ? "Silenciar" : "Activar sonido"}</button>
 ${navigator.wakeLock ? `<button class="ghost" id="awake" aria-pressed="${!!wakeLock}">${wakeLock ? "Pantalla activa" : "Mantener pantalla encendida"}</button>` : ""}</div></div>
 </section>
 ${cooking ? recipePanel() : ""}
 <div class="days">${DAYS.map((x) => {
   const count = S.plan.filter((p) => p.day === x).length;
   return `<button data-kday="${x}" aria-label="${x}, ${count} pedidos" aria-pressed="${x === day}">${x === today ? "Hoy" : x.slice(0, 3)}<small>${count || "–"}</small></button>`;
 }).join("")}</div>
 <div class="meals">${["Cena", "Comida"]
   .map((meal) => {
     const list = orders.filter((p) => p.meal === meal);
     return `<section class="course"><h2>${meal} ${day === today ? "de hoy" : "del " + day.toLowerCase()}</h2>
 ${
   list
     .map(({ dish, id }) => {
       const d = orderDish(dish);
       return `<article class="ticket">${pic(d.id)}<div><h3>${esc(d.n)}</h3>${note(d)}<p>${esc(d.ing.join(" · ") || d.ds)}</p>
 ${recipes[d.id] ? `<button class="pri" data-cook="${id}">${cooking?.id === id ? "Continuar" : "Cocinar paso a paso"} ${icon("arrow-right")}</button>` : ""}</div></article>`;
     })
     .join("") || '<p class="vacant">Aún no hay pedidos.</p>'
 }
 <button class="add full" data-slot="${day}" data-meal="${meal}">${icon("plus")}Elegir plato</button></section>`;
   })
   .join("")}</div>`;
}
function chime() {
  if (!audio) return;
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime;
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.frequency.value = 660;
  osc.frequency.setValueAtTime(880, now + 0.14);
  gain.gain.value = 0.15;
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
  osc.start();
  osc.stop(now + 0.7);
}
function schedule() {
  pending = true;
  if (!busy && !reading && !document.hidden && !dlg.open) refresh();
}
dlg.addEventListener("close", () => {
  if (pending) schedule();
});
async function refresh() {
  if (!code && lastDay !== todayName() && !dlg.open) {
    lastDay = todayName();
    render();
  }
  if (busy || reading || !code || dlg.open || document.hidden) return;
  reading = true;
  pending = false;
  const version = revision;
  try {
    const next = readPlan(await rpc(code, "je_get"));
    if (version !== revision) return;
    const changed = JSON.stringify(S) !== JSON.stringify(next);
    const recovered = offline;
    offline = false;
    if (changed) {
      const added = next.plan.filter(
        (p) => !S.plan.some((old) => old.id === p.id),
      );
      const removed = S.plan.some(
        (p) => !next.plan.some((item) => item.id === p.id),
      );
      if (added.length || removed) {
        say(
          added.length
            ? added
                .map((p) => `${p.day} · ${p.meal}: ${orderName(p.dish)}`)
                .join(" / ")
            : "Pedido retirado del menú",
        );
        chime();
      }
      S = next;
    }
    if (changed || recovered || lastDay !== todayName()) {
      lastDay = todayName();
      const input = $("#q"),
        focus = input && input === document.activeElement,
        pos = input?.selectionStart;
      render();
      if (focus) {
        $("#q").focus({ preventScroll: true });
        $("#q").setSelectionRange(pos, pos);
      }
    }
  } catch (e) {
    if (version !== revision) return;
    if (e.message === "auth") {
      leave();
      if (!dlg.open) account("Código no válido.");
    } else {
      offline = true;
      poll();
      if (view === "kitchen") render();
    }
  } finally {
    reading = false;
    status();
    if (pending) schedule();
  }
}
function unconfirmed(args) {
  const summary = `${args.p_day} · ${args.p_meal} — ${orderName(args.p_dish)}`;
  modal(`<div class="pad"><h2 id="title">Pedido sin confirmar</h2>
 <p>Comprueba Mi semana antes de volver a pedir. También puedes compartir tu elección directamente.</p>
 <p class="changes">${esc(summary)}</p>
 <a class="pri full" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(summary)}">Compartir por WhatsApp</a>
 <button class="full" id="checkOrder">Ver mi semana</button></div>`);
  $("#checkOrder").onclick = () => {
    dlg.close();
    go("week");
    schedule();
  };
}
async function save(fn, args, change, message = "Guardado") {
  if (busy) {
    say("Actualizando, vuelve a intentarlo");
    render();
    return;
  }
  busy = true;
  revision++;
  status();
  try {
    if (code) {
      const previous = new Set(S.plan.map((p) => p.id));
      await rpc(code, fn, args);
      live?.notify();
      S = readPlan(await rpc(code, "je_get"));
      offline = false;
      if (
        fn === "je_add" &&
        !S.plan.some(
          (p) =>
            !previous.has(p.id) &&
            p.day === args.p_day &&
            p.meal === args.p_meal &&
            p.dish === args.p_dish,
        )
      ) {
        unconfirmed(args);
        return;
      }
    } else {
      const next = structuredClone(S);
      change(next);
      localStorage.setItem("je-local", JSON.stringify(next));
      S = next;
    }
    if (fn === "je_add" && slot) go("week");
    say(
      fn === "je_add" && !code ? "Guardado solo en este dispositivo" : message,
    );
  } catch (e) {
    if (e.message === "auth") {
      leave();
      account("Código no válido.");
    } else {
      offline = !!code;
      poll();
      if (code && fn === "je_add") return unconfirmed(args);
      say(
        code
          ? "No se pudo confirmar. Actualiza Mi casa antes de repetir."
          : "No se pudo guardar en el dispositivo.",
      );
    }
  } finally {
    busy = false;
    render();
    if (pending) schedule();
  }
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (e.target === dlg || b?.classList.contains("close")) {
    dlg.close();
    return;
  }
  if (!b || dlg.contains(b)) return;
  if (busy) {
    say("Espera a que termine el guardado");
    return;
  }
  const { v, filter, fav, d, rm, meal } = b.dataset;
  if (b.id === "awake") {
    if (wakeLock) stopAwake();
    else {
      wantAwake = true;
      await keepAwake();
    }
    return;
  }
  if (b.dataset.kday) {
    selectedDay = b.dataset.kday === todayName() ? null : b.dataset.kday;
    render();
    return;
  }
  if (b.dataset.cook || b.dataset.action) {
    const { cook, action } = b.dataset;
    if (cook && Number(cook) !== cooking?.id) {
      const order = S.plan.find((row) => row.id === Number(cook));
      if (!order) return;
      cooking = { id: order.id, dish: order.dish, step: 0 };
    }
    if (action === "prev") cooking.step = Math.max(0, cooking.step - 1);
    if (
      action === "next" &&
      ++cooking.step >= stepsFor(orderDish(cooking.dish)).length
    ) {
      cooking = null;
      say("¡A la mesa, Judith!");
    }
    if (action === "exit") cooking = null;
    render();
    if (cooking) {
      $("#guide").scrollIntoView({ block: "nearest" });
      $("#guide [data-action=next]").focus({ preventScroll: true });
    }
    return;
  }
  if (v) {
    go(v);
    if (v === "kitchen") schedule();
  } else if (b.id === "account" || b.id === "join") account();
  else if (b.id === "sound") {
    if (audio) {
      audio.close();
      audio = null;
    } else if (window.AudioContext) {
      audio = new AudioContext();
      await audio.resume();
      chime();
    } else say("Audio no disponible");
    render();
  } else if (fav) {
    if (favorites.has(fav)) {
      favorites.delete(fav);
      ls.del("fav-" + fav);
    } else {
      favorites.add(fav);
      ls.set("fav-" + fav, "1");
    }
    if (view === "fav") render();
    else b.setAttribute("aria-pressed", favorites.has(fav));
  } else if (filter !== undefined) {
    if (view === "fav") go("home");
    cur = filter || null;
    q = "";
    $("#q").value = "";
    for (const chip of document.querySelectorAll(".chips button"))
      chip.setAttribute("aria-pressed", chip.dataset.filter === filter);
    $("#results").innerHTML = results();
    if (b.classList.contains("card"))
      $(".chips").scrollIntoView({ block: "start" });
  } else if (d) dish(d);
  else if (b.id === "random") {
    const list = search(q, cur);
    dish(list[Math.floor(Math.random() * list.length)].id);
  } else if (meal) {
    slot = { day: b.dataset.slot, meal };
    view = "home";
    render();
    scrollTo(0, 0);
  } else if (rm)
    save(
      "je_remove",
      { p_id: +rm },
      (s) => (s.plan = s.plan.filter((p) => p.id !== +rm)),
      "Plato eliminado",
    );
  else if (b.id === "clr") {
    modal(
      '<div class="pad"><h2 id="title">¿Vaciar semana?</h2><p>Se borrarán el menú y la lista de la compra.</p><button class="pri" id="confirm">Sí, vaciar</button></div>',
    );
    $("#confirm").onclick = () => {
      dlg.close();
      save("je_clear", {}, (s) => Object.assign(s, empty()), "Semana vacía");
    };
  } else if (b.id === "copy") {
    try {
      await navigator.clipboard.writeText(text());
      say("Copiado");
    } catch {
      say("No se pudo copiar");
    }
  }
});
root.oninput = (e) => {
  if (e.target.id === "q") {
    q = e.target.value;
    $("#results").innerHTML = results();
  }
};
root.onchange = (e) => {
  const k = e.target.dataset.k,
    v = e.target.checked;
  if (k)
    save(
      "je_toggle",
      { p_item: k, p_done: v },
      (s) => {
        s.done = s.done.filter((x) => x !== k);
        if (v) s.done.push(k);
      },
      v ? "Al carrito" : "Pendiente",
    );
};
const url = new URL(location.href),
  invite = url.searchParams.get("k");
if (url.searchParams.has("k")) {
  url.searchParams.delete("k");
  history.replaceState(null, "", url);
}

function takeShortcut() {
  const target = location.hash.slice(1);
  if (!Object.hasOwn(tabs, target)) return null;
  const clean = new URL(location.href);
  clean.hash = "";
  history.replaceState(null, "", clean);
  return target;
}
const preferred = ls.get("je-start");
view = takeShortcut() ?? (Object.hasOwn(tabs, preferred) ? preferred : "home");
window.addEventListener("hashchange", () => {
  const target = takeShortcut();
  if (target) {
    if (dlg.open) dlg.close();
    go(target);
    schedule();
  }
});
const key = invite ?? ls.get("je-code");
if (key && /^[A-Za-z0-9]{10,64}$/.test(key)) {
  root.textContent = "Abriendo la cocina…";
  await connect(key);
  if (!code) render();
} else render();
function poll() {
  clearTimeout(pollTimer);
  pollTimer = setTimeout(
    () => {
      refresh();
      poll();
    },
    connected && !offline ? 30000 : view === "kitchen" ? 3000 : 8000,
  );
}
poll();
document.addEventListener("visibilitychange", refresh);
window.addEventListener("online", refresh);
