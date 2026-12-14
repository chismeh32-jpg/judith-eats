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
  rowName,
} from "./menu.mjs?v=3";
import { access, rpc, ls, notify } from "./api.js?v=3";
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
let pollTimer;
let S = empty(),
  code = null,
  me = "",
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
  if (!code) return;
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
  if (!code) return;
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
 ${slot ? `<button class="today" data-v="week">${icon("arrow-left")} Eligiendo para el ${slot.day.toLowerCase()} · ${slot.meal}</button>` : today.length ? `<button class="today" data-v="week">Hoy toca ${today.map((p) => esc(rowName(p))).join(" + ")} ${icon("arrow-right")}</button>` : ""}
 <div class="chips"><button data-filter="" aria-pressed="${!cur}">${icon("grid-2x2")}Todos</button>${R.map((r, i) => `<button data-filter="${r.id}" aria-pressed="${cur === r.id}"><span>${emoji[i]}</span>${i === 6 ? "A domicilio" : r.t}</button>`).join("")}</div>
 <section id="results">${results()}</section>`;
}
function results() {
  const r = R.find((r) => r.id === cur),
    list = search(q, cur);
  return `<div class="heading"><h2>${q.trim() ? "Resultados" : r ? esc(r.n) : "Restaurantes"}</h2><span class="hbtns"><button id="wheel">${icon("dices")}Ruleta</button>${list.length ? `<button id="random">${icon("dices")}Sorpréndeme</button>` : ""}</span></div>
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
          return `<div class="slot"><div class="lbl">${m}</div>${L.length ? `<div style="flex:1;display:grid;gap:6px">${L.map((p) => `<div class="item"><div class="th" style="background:${orderDish(p.dish).r.c}">${pic(orderDish(p.dish).id)}</div><span>${esc(p.note ? rowName(p) : orderDish(p.dish).n)}${note(orderDish(p.dish))}</span><button class="x" aria-label="Quitar" data-rm="${Number(p.id)}">×</button></div>`).join("")}</div>` : `<button class="add" data-slot="${dy}" data-meal="${m}">+ Elegir plato</button>`}</div>`;
        })
        .join("")}</div>`,
  ).join("")}</div>
 <div class="row"><a class="pri"  target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text())}">Enviar por WhatsApp</a><button class="ghost" id="copy">Copiar</button><button class="ghost" id="history">${icon("clock")}Historial</button><button class="ghost" id="clr">Vaciar semana</button></div></div>`;
}
function vShop() {
  const L = shop(),
    done = new Set(S.done),
    k = L.filter(([i]) => done.has(i)).length;
  return `<div><h2 class="sec" >La Coco-ina de Mara</h2><p >Cantidades para 2 personas por plato · ${k}/${L.length} en el carrito</p>
 ${
   L.length
     ? `<div class="shopbox"><div class="prog"><i style="width:${L.length ? (k / L.length) * 100 : 0}%"></i></div><ul class="shop">${L.map(([i, o]) => `<li><label><input type="checkbox" data-k="${esc(i)}" ${done.has(i) ? "checked" : ""}><span>${esc(i)}<span class="for">${esc([...o.f].join(", "))}</span></span><span class="q">${esc(o.q)}</span></label></li>`).join("")}</ul></div>
 <div class="row"><a class="pri"  target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text())}">Enviar por WhatsApp</a><button class="ghost" id="copy">Copiar</button></div>`
     : `<div class="empty"><b>Nevera tranquila</b>Cuando Judith elija platos, aquí saldrán los ingredientes.</div>`
 }</div>`;
}
function text() {
  let t = "*JudEat — menú de la semana*\n";
  DAYS.forEach((dy) =>
    S.plan
      .filter((p) => p.day === dy)
      .forEach((p) => (t += `• ${dy} (${p.meal}): ${rowName(p)}\n`)),
  );
  const L = shop();
  if (L.length) {
    t += "\n*Lista de la compra*\n";
    L.forEach(([i, o]) => (t += `- ${i}: ${o.q}\n`));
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
function dish(id) {
  const d = DISH[id],
    pick = slot
      ? { ...slot }
      : {
          day: todayName(),
          meal: new Date().getHours() < 17 ? "Comida" : "Cena",
        };
  modal(`<div class="cover">${pic(id)}</div><div class="pad"><h2 id="title">${esc(d.n)}</h2><p>${esc(d.ds)}</p>
 ${customize(d)}
 <h3>¿Qué día?</h3><div class="seg">${DAYS.map((x) => `<button data-day="${x}" aria-label="${x}">${x.slice(0, 2)}</button>`).join("")}</div>
 <div class="seg"><button data-meal="Comida">Comida</button><button data-meal="Cena">Cena</button></div>
 <button class="pri full" id="add"></button>
 </div>`);
  let key = id;
  const choices = [...dlg.querySelectorAll(".ingredient")];
  function select(button, on) {
    button.setAttribute("aria-pressed", on);
    button.querySelector("svg").outerHTML = icon(on ? "check" : "plus");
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
      `Pedir para el ${pick.day.toLowerCase()} · ${pick.meal}`;
  }
  update();
  for (const b of dlg.querySelectorAll(".seg button"))
    b.onclick = () => {
      Object.assign(pick, b.dataset);
      update();
    };
  $("#add").onclick = () => {
    dlg.close();
    save(
      "je_add",
      { p_day: pick.day, p_meal: pick.meal, p_dish: key },

      YAY[Math.floor(Math.random() * YAY.length)],
    );
  };
}
const SESSION = "je-session-v1";
function problem(e) {
  return (
    {
      auth: "Código incorrecto o sesión caducada.",
      confirm: "Revisa tu código actual (el tuyo, no el de la otra persona).",
      limited: "Demasiados intentos. Espera 15 minutos para volver a entrar.",
    }[e.message] ||
    "No se pudo conectar. Comprueba tu conexión e inténtalo de nuevo."
  );
}
function gate(message = "") {
  document.body.classList.add("locked");
  root.innerHTML = `<section class="gate"><img src="assets/mara-180.png" alt="Mara">
 <h1>Jud<em>Eat</em></h1><p>El menú de casa, solo para vosotros.</p>
 <form><label>Tu código personal<input type="password" id="secret" autocomplete="current-password" maxlength="64" required minlength="10" autocapitalize="off" spellcheck="false"></label>
 <label class="remember"><input id="remember" type="checkbox" checked>Recordar este dispositivo (no caduca)</label>
 <label id="nickname">Nombre del dispositivo<input id="device" maxlength="40" placeholder="Mi móvil" autocomplete="off"></label>
 <p class="notice" role="alert">${esc(message)}</p>
 <button class="pri full">Entrar en casa ${icon("arrow-right")}</button></form></section>`;
  const form = root.querySelector("form");
  $("#remember").onchange = (e) => ($("#nickname").hidden = !e.target.checked);
  form.onsubmit = (e) => {
    e.preventDefault();
    if (busy) return;
    const secret = $("#secret").value.trim();
    $("#secret").value = "";
    connect(secret, {
      remember: $("#remember").checked,
      label:
        $("#device").value.trim() ||
        (/Mobile|Android/i.test(navigator.userAgent) ? "Móvil" : "Ordenador"),
    });
  };
}
function leave(message = "Sesión cerrada.") {
  if (ls.get(SESSION) === code) ls.del(SESSION);
  clearTimeout(pollTimer);
  live?.close();
  live = null;
  connected = false;
  pending = false;
  stopAwake();
  audio?.close();
  audio = null;
  revision++;
  code = null;
  me = "";
  offline = false;
  busy = false;
  S = empty();
  slot = null;
  cur = null;
  q = "";
  cooking = null;
  selectedDay = null;
  if (dlg.open) dlg.close();
  dlg.replaceChildren();
  $("nav").replaceChildren();
  toast.textContent = "";
  toast.classList.remove("show");
  gate(message);
}
function subscribe(channel) {
  live?.close();
  live = listen(channel, schedule, (value) => {
    connected = value;
    poll();
    if (view === "kitchen" && code) render();
  });
}
async function connect(secret, login) {
  busy = true;
  const submit = root.querySelector("form button");
  if (submit) {
    submit.disabled = true;
    submit.textContent = "Entrando…";
  }
  try {
    const auth = await access(login ? "login" : "resume", secret, login);
    const token = login ? auth.token : secret;
    if (!/^[a-f0-9]{64}$/.test(token) || !auth.channel) throw new Error("auth");
    const data = readPlan(await rpc(token, "je_get"));
    code = token;
    me = typeof auth.name === "string" ? auth.name : "";
    S = data;
    if (login?.remember) ls.set(SESSION, token);
    document.body.classList.remove("locked");
    busy = false;
    go(view);
    subscribe(auth.channel);
    if (login?.remember && ls.get(SESSION) !== token)
      say("El navegador no ha podido recordar este móvil.");
  } catch (e) {
    busy = false;
    if (!login && e.message === "auth" && ls.get(SESSION) === secret)
      ls.del(SESSION);
    gate(problem(e));
  }
}
function account() {
  modal(`<div class="pad"><h2 id="title">Mi casa</h2>
 ${me ? `<p>Has entrado como <strong>${esc(me)}</strong>.</p>` : ""}<p>${offline ? "Sin conexión. Mostrando el último menú recibido." : "Menú compartido con tu casa."}</p>
 <div class="actions"><button class="ghost" id="refresh">Actualizar</button><button class="ghost" id="leave">Cerrar sesión</button></div>
 <section class="preferences">
 <label for="start">Al abrir JudEat</label>
 <select id="start">${Object.entries(tabs)
   .map(
     ([v, [, label]]) =>
       `<option value="${v}" ${v === (ls.get("je-start") || "home") ? "selected" : ""}>${label}</option>`,
   )
   .join("")}</select>
 ${installButton()}</section>
 <section class="preferences"><h3>Acceso y seguridad</h3>
 <button class="full ghost" id="devices">Dispositivos conectados</button>
 <button class="full ghost" id="rotate">Cambiar mi código</button></section>
 <section class="preferences"><h3>Avisos en este móvil</h3><p id="pushInfo">Te llega un aviso cuando el otro pide algo, aunque tengas el móvil bloqueado.</p><button class="full ghost" id="push" disabled>Comprobando…</button></section></div>`);
  pushStatus();
  $("#start").onchange = (e) => ls.set("je-start", e.target.value);
  if ($("#install"))
    $("#install").onclick = () => {
      dlg.close();
      install(modal);
    };
  $("#refresh").onclick = () => {
    dlg.close();
    refresh();
  };
  $("#leave").onclick = async () => {
    const token = code;
    leave();
    try {
      await access("logout", token);
    } catch {
      if (!code)
        gate(
          "Sesión cerrada aquí. Sin confirmación del servidor, puedes revocarla desde otro móvil.",
        );
    }
  };
  $("#devices").onclick = devices;
  $("#rotate").onclick = () => manage();
}
async function devices() {
  const token = code;
  modal(
    '<div class="pad"><h2 id="title">Dispositivos</h2><p id="list">Cargando…</p></div>',
  );
  try {
    const rows = await access("devices", token);
    if (token !== code || !dlg.open || !$("#list")) return;
    const fmt = (value) =>
      new Date(value).toLocaleString("es-ES", {
        dateStyle: "short",
        timeStyle: "short",
      });
    $("#list").outerHTML = `<div class="sessions">${rows
      .map(
        (
          d,
        ) => `<div><strong>${esc(d.label)}${d.current ? " · Este dispositivo" : ""}</strong>
 <small>Entrada del ${fmt(d.issued)}<br>${d.expires ? `Caduca el ${fmt(d.expires)}` : "No caduca"}</small>
 ${d.current ? "" : '<button class="ghost">Revocar acceso</button>'}</div>`,
      )
      .join("")}</div>`;
    dlg.querySelectorAll(".sessions>div").forEach((el, i) => {
      const b = el.querySelector("button");
      if (b) b.onclick = () => manage(rows[i]);
    });
  } catch (e) {
    if (token === code) {
      if (e.message === "auth") leave(problem(e));
      else if ($("#list")) $("#list").textContent = problem(e);
    }
  }
}
function manage(device) {
  const replacement = device
    ? null
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");
  modal(`<div class="pad"><h2 id="title">${device ? "Revocar acceso" : "Nuevo código"}</h2>
 <p>${device ? `Se cerrará la sesión de <strong>${esc(device.label)}</strong>. Si alguien conoce ese código, que lo cambie su dueño para impedir que vuelva a entrar.` : "Este será tu nuevo código personal. Guárdalo en tu gestor de contraseñas. Al confirmar, se cerrarán tus otras sesiones; las de la otra persona siguen igual."}</p>
 <form id="manage">${device ? "" : `<input readonly aria-label="Nuevo código" value="${replacement}"><label class="remember"><input type="checkbox" required>He guardado el nuevo código</label>`}
 <label>Tu código actual<input id="confirmSecret" type="password" autocomplete="off" required maxlength="64"></label>
 <p class="notice" role="alert"></p>
 <button class="pri full">${device ? "Confirmar revocación" : "Activar nuevo código"}</button></form></div>`);
  const form = $("#manage"),
    token = code;
  form.onsubmit = async (e) => {
    e.preventDefault();
    const confirm = $("#confirmSecret").value.trim();
    $("#confirmSecret").value = "";
    const button = form.querySelector("button");
    button.disabled = true;
    try {
      const result = await access(device ? "revoke" : "rotate", token, {
        confirm,
        id: device?.id,
        replacement,
      });
      if (code !== token) return;
      live?.notify();
      if (!device) subscribe(result.channel);
      if (form.isConnected) dlg.close();
      say(
        device
          ? "Acceso revocado"
          : "Código cambiado. Tus otras sesiones se han cerrado.",
      );
    } catch (err) {
      if (code !== token) return;
      if (err.message === "auth") leave(problem(err));
      else form.querySelector(".notice").textContent = problem(err);
    } finally {
      button.disabled = false;
    }
  };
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
  const liveLabel = offline
    ? "Sin conexión"
    : connected
      ? "En directo"
      : "Actualización automática";
  return `<section class="chef">
 <div><span class="signal" role="status"><i class="${code && !offline ? "online" : ""}"></i>${liveLabel}</span>
 <h1>Cocina</h1>
 <p>${offline ? "Último menú recibido. Intentando reconectar…" : "Mara te avisa si cambia el pedido. Deja la app abierta."}</p>
 <div class="actions"><button class="ghost" id="sound" aria-pressed="${!!audio}">${audio ? "Silenciar" : "Activar sonido"}</button>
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
     .map(({ dish, id, note: n }) => {
       const d = orderDish(dish);
       return `<article class="ticket">${pic(d.id)}<div><h3>${esc(n ? rowName({ dish, note: n }) : d.n)}</h3>${note(d)}<p>${esc(d.ing.join(" · ") || d.ds)}</p>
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
  if (!busy && !reading && !document.hidden) refresh();
}
dlg.addEventListener("close", () => {
  if (!dlg.open) dlg.replaceChildren();
  if (pending) schedule();
});
async function refresh() {
  if (busy || reading || !code || document.hidden) return;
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
                .map((p) => `${p.day} · ${p.meal}: ${rowName(p)}`)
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
      leave(problem(e));
    } else {
      offline = true;
      poll();
      if (view === "kitchen") render();
    }
  } finally {
    reading = false;
    status();
    if (pending && code) schedule();
  }
}
function unconfirmed(args) {
  const summary = `${args.p_day} · ${args.p_meal} — ${rowName({ dish: args.p_dish, note: args.p_note })}`;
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
async function save(fn, args, message = "Guardado") {
  if (busy) {
    say("Actualizando, vuelve a intentarlo");
    render();
    return;
  }
  busy = true;
  revision++;
  status();
  try {
    if (!code) return;
    const activeToken = code;
    {
      const previous = new Set(S.plan.map((p) => p.id));
      await rpc(activeToken, fn, args);
      if (activeToken !== code) return;
      live?.notify();
      const saved = readPlan(await rpc(activeToken, "je_get"));
      if (activeToken !== code) return;
      S = saved;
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
      if (fn === "je_add") announce(activeToken, args);
    }
    if (fn === "je_add" && slot) go("week");
    say(message);
  } catch (e) {
    if (e.message === "auth") {
      leave(problem(e));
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
    if (pending && code) schedule();
  }
}

// ---- Avisos push ----
function announce(token, args) {
  const who = me || "Alguien",
    when = `el ${args.p_day.toLowerCase()} (${args.p_meal.toLowerCase()})`;
  const text =
    args.p_dish === "delivery"
      ? args.p_note
        ? `${who} quiere pedir ${args.p_note} ${when}`
        : `${who} quiere pedir fuera ${when}`
      : `${who} ha pedido ${orderName(args.p_dish)} para ${when}`;
  notify(token, "notify", { text }).catch(() => {});
}
const pushReady = () =>
  "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
async function pushStatus() {
  const b = $("#push"),
    info = $("#pushInfo");
  if (!b) return;
  if (!pushReady()) {
    b.remove();
    info.textContent = /iPhone|iPad/.test(navigator.userAgent)
      ? "En iPhone, primero añade JudEat a la pantalla de inicio y ábrela desde ese icono. Luego activa los avisos aquí."
      : "Este navegador no admite avisos.";
    return;
  }
  try {
    const sub = await (await swReady()).pushManager.getSubscription();
    const on = !!sub && (await rpc(code, "je_push", { p_action: "status" }))?.on;
    if (!$("#push")) return;
    b.dataset.on = on ? "1" : "";
    b.textContent = on ? "Desactivar avisos" : "Activar avisos";
    b.disabled = false;
  } catch {
    if ($("#push")) b.textContent = "No disponible ahora";
  }
  b.onclick = pushToggle;
}
const swReady = () =>
  Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error("net")), 5000))]);
const keyBytes = (k) =>
  Uint8Array.from(atob(k.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function pushToggle() {
  const b = $("#push");
  b.disabled = true;
  try {
    const reg = await swReady();
    let sub = await reg.pushManager.getSubscription();
    if (b.dataset.on) {
      if (sub) {
        await rpc(code, "je_push", { p_action: "unsubscribe", p_sub: sub.toJSON() });
        await sub.unsubscribe();
      }
      say("Avisos desactivados");
    } else {
      if ((await Notification.requestPermission()) !== "granted") {
        say("Sin permiso para avisos. Actívalo en los ajustes del móvil.");
        return;
      }
      const { key } = await notify(code, "key");
      if (!/^[A-Za-z0-9_-]{80,90}$/.test(key)) throw new Error("net");
      sub ||= await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: keyBytes(key),
      });
      await rpc(code, "je_push", { p_action: "subscribe", p_sub: sub.toJSON() });
      say("¡Avisos activados! Mara te avisará 🐾");
    }
  } catch (e) {
    say(e.message === "auth" ? problem(e) : "No se pudieron cambiar los avisos");
  } finally {
    pushStatus();
  }
}

// ---- Ruleta de Coco Express ----
const WHEEL_COLORS = ["#e8543a", "#f2a33a", "#3a9d6b", "#c0392b", "#8e44ad", "#2e86c1", "#d35400", "#16a085"];
async function wheel() {
  modal(`<div class="pad roulette"><h2 id="title">¿Qué pedimos?</h2><p>Gira la ruleta de Coco Express. Podéis editar las opciones.</p><div id="wbox"><p>Cargando…</p></div></div>`);
  let items = [],
    angle = 0,
    spinning = false,
    pick = { day: todayName(), meal: new Date().getHours() < 17 ? "Comida" : "Cena" };
  const token = code;
  async function call(args) {
    try {
      const r = await rpc(token, "je_wheel", args);
      if (Array.isArray(r))
        items = r.filter((x) => x && typeof x.label === "string" && Number.isSafeInteger(Number(x.id)));
      draw();
    } catch (e) {
      if (e.message === "auth") return leave(problem(e));
      if ($("#wbox")) $("#wbox").innerHTML = `<p class="notice">${esc(problem(e))}</p>`;
    }
  }
  function svg() {
    const n = items.length,
      seg = 360 / n,
      pt = (a, r) => [r * Math.sin((a * Math.PI) / 180), -r * Math.cos((a * Math.PI) / 180)].map((v) => v.toFixed(2)).join(",");
    return `<svg viewBox="-110 -110 220 220" id="wsvg" style="transform:rotate(${angle}deg)">${items
      .map((it, i) => {
        const a0 = i * seg,
          a1 = a0 + seg,
          mid = a0 + seg / 2;
        const path = n === 1 ? `<circle r="100" fill="${WHEEL_COLORS[0]}"/>` : `<path d="M0,0 L${pt(a0, 100)} A100,100 0 ${seg > 180 ? 1 : 0},1 ${pt(a1, 100)} Z" fill="${WHEEL_COLORS[i % WHEEL_COLORS.length]}"/>`;
        return `${path}<text transform="rotate(${mid}) translate(0,-62) rotate(${mid > 90 && mid < 270 ? 180 : 0})" text-anchor="middle" dominant-baseline="middle">${esc(it.label.slice(0, 12))}</text>`;
      })
      .join("")}<circle r="16" class="hub"/></svg>`;
  }
  function draw() {
    const box = $("#wbox");
    if (!box) return;
    box.innerHTML = `${items.length ? `<div class="wheelwrap"><div class="pointer"></div>${svg()}</div>
 <button class="pri full" id="spin">${icon("dices")}¡Girar!</button>` : "<p>Añade alguna opción para girar.</p>"}
 <div id="wresult" role="status"></div>
 <details><summary>Editar opciones (${items.length})</summary>
 <div class="wlist">${items.map((it) => `<span class="wchip">${esc(it.label)}<button aria-label="Quitar ${esc(it.label)}" data-wrm="${Number(it.id)}">×</button></span>`).join("")}</div>
 <form id="wadd"><input id="wlabel" maxlength="30" placeholder="Sushi, ramen, hindú…" aria-label="Nueva opción" autocomplete="off"><button class="ghost">Añadir</button></form></details>`;
    if ($("#spin")) $("#spin").onclick = spin;
    $("#wadd").onsubmit = (e) => {
      e.preventDefault();
      const v = $("#wlabel").value.trim().replace(/[<>]/g, "");
      if (v) call({ p_action: "add", p_label: v });
    };
    for (const x of box.querySelectorAll("[data-wrm]"))
      x.onclick = () => call({ p_action: "remove", p_id: Number(x.dataset.wrm) });
  }
  function spin() {
    if (spinning || !items.length) return;
    spinning = true;
    $("#spin").disabled = true;
    const i = crypto.getRandomValues(new Uint32Array(1))[0] % items.length,
      seg = 360 / items.length,
      jitter = (Math.random() - 0.5) * seg * 0.6;
    angle += 360 * 5 + (360 - ((angle % 360) + (i + 0.5) * seg + jitter) % 360);
    const w = $("#wsvg"),
      reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    w.style.transition = reduce ? "none" : "transform 4s cubic-bezier(.17,.67,.2,1)";
    w.style.transform = `rotate(${angle}deg)`;
    setTimeout(() => result(items[i]), reduce ? 50 : 4100);
  }
  function result(it) {
    spinning = false;
    if (!$("#wresult")) return;
    if ($("#spin")) $("#spin").disabled = false;
    const seg = () => `<div class="seg">${DAYS.map((x) => `<button type="button" data-day="${x}" aria-pressed="${x === pick.day}">${x.slice(0, 2)}</button>`).join("")}</div>
 <div class="seg"><button type="button" data-meal="Comida" aria-pressed="${pick.meal === "Comida"}">Comida</button><button type="button" data-meal="Cena" aria-pressed="${pick.meal === "Cena"}">Cena</button></div>`;
    const paint = () => {
      $("#wresult").innerHTML = `<h3>¡Toca ${esc(it.label)}!</h3>${seg()}<button class="pri full" id="wsave">Apuntar para el ${pick.day.toLowerCase()} · ${pick.meal}</button>`;
      for (const b of $("#wresult").querySelectorAll(".seg button"))
        b.onclick = () => {
          Object.assign(pick, b.dataset);
          paint();
        };
      $("#wsave").onclick = () => {
        dlg.close();
        save("je_add", { p_day: pick.day, p_meal: pick.meal, p_dish: "delivery", p_note: it.label }, `¡${it.label} apuntado!`);
      };
    };
    paint();
  }
  call({ p_action: "list" });
}

// ---- Historial ----
async function history() {
  modal(`<div class="pad"><h2 id="title">Historial</h2><div id="hbox"><p>Cargando…</p></div></div>`);
  const token = code;
  try {
    const h = await rpc(token, "je_history");
    const box = $("#hbox");
    if (!box || token !== code) return;
    const name = (r) => (r.dish === "delivery" && r.note ? "Pedimos " + r.note : orderDish(r.dish)?.n || "Plato");
    const top = Array.isArray(h?.top) ? h.top : [],
      recent = Array.isArray(h?.recent) ? h.recent : [];
    const max = Math.max(1, ...top.map((t) => Number(t.n) || 0));
    const date = (v) => new Date(v).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
    box.innerHTML = top.length
      ? `<h3>Lo más pedido</h3><div class="bars">${top
          .map((t) => `<div class="bar"><span>${esc(name(t))}</span><i style="width:${((Number(t.n) || 0) / max) * 100}%"></i><b>${Number(t.n) || 0}</b></div>`)
          .join("")}</div>
 <h3>Últimos pedidos</h3><ul class="hist">${recent
   .map((r) => {
     const base = String(r.dish).split("_v1_")[0];
     return `<li><div><strong>${esc(name(r))}</strong><small>${esc(r.day)} · ${esc(r.meal)}${r.who ? " · " + esc(r.who) : ""} · ${esc(date(r.at))}</small></div>${base !== "delivery" && Object.hasOwn(DISH, base) ? `<button class="ghost" data-again="${base}">Otra vez</button>` : ""}</li>`;
   })
   .join("")}</ul>`
      : "<p>Aún no hay pedidos guardados. Empezarán a aparecer a partir de ahora.</p>";
    for (const b of box.querySelectorAll("[data-again]"))
      b.onclick = () => dish(b.dataset.again);
  } catch (e) {
    if (e.message === "auth") leave(problem(e));
    else if ($("#hbox")) $("#hbox").innerHTML = `<p class="notice">${esc(problem(e))}</p>`;
  }
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (b && !b.isConnected) return; // botón redibujado por su propio manejador
  if (e.target === dlg || b?.classList.contains("close")) {
    dlg.close();
    return;
  }
  if (!code || !b || dlg.contains(b)) return;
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
  } else if (b.id === "account") account();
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
  else if (b.id === "wheel") wheel();
  else if (b.id === "history") history();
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

      "Plato eliminado",
    );
  else if (b.id === "clr") {
    modal(
      '<div class="pad"><h2 id="title">¿Vaciar semana?</h2><p>Se borrarán el menú y la lista de la compra.</p><button class="pri" id="confirm">Sí, vaciar</button></div>',
    );
    $("#confirm").onclick = () => {
      dlg.close();
      save("je_clear", {}, "Semana vacía");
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
    save("je_toggle", { p_item: k, p_done: v }, v ? "Al carrito" : "Pendiente");
};
// Never use a URL or the old local password as a session.
ls.del("je-code");
ls.del("je-cache");
if (location.search)
  history.replaceState(null, "", location.pathname + location.hash);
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
const token = ls.get(SESSION);
if (token) {
  root.textContent = "Comprobando acceso…";
  await connect(token);
} else gate();
window.addEventListener("storage", (e) => {
  if (e.key === SESSION && code && e.oldValue === code && e.newValue !== code)
    leave();
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
function poll() {
  clearTimeout(pollTimer);
  if (!code) return;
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
