import {
  groups,
  favorites,
  bowl,
  encodeBowl,
  selectionNames,
  fishCare,
} from "./poke.mjs";

export function createBowl({ modal, dialog, confirm }) {
  const selection = groups.map(() => []);
  let step = -1;
  function draw(focusIndex) {
    const group = groups[step],
      picked = selection[step];
    const intro = `<div class="bowlHero"><img src="img/poke.jpg" alt=""><div><small>GREEN BOWL</small><h2 id="title">Crea tu poke</h2></div></div>`;
    if (step < 0) {
      modal(`${intro}<div class="pad builder"><h3>Mis pokes</h3>${Object.entries(
        favorites,
      )
        .map(([name, key]) => {
          const dish = bowl(key);
          return `<button class="preset" data-preset="${name}"><strong>${dish.n} <span>→</span></strong><small>${dish.note}</small></button>`;
        })
        .join("")}
 <button class="pri full" id="build">Montar uno desde cero</button></div>`);
    } else {
      const hint =
        step === 0
          ? "¿Para quién es?"
          : group.min === 0
            ? `Hasta ${group.max}`
            : `De ${group.min} a ${group.max}`;
      const summary = selectionNames(selection).filter(Boolean).join(" · ");
      modal(`${intro}<div class="pad builder">
 <div class="track">${groups.map((_, i) => `<i class="${i <= step ? "passed" : ""}"></i>`).join("")}</div>
 <small>Paso ${step + 1} de 6</small><h3>${group.title}<small>${picked.length}/${group.max}</small></h3>
 <p>${hint}${group.repeat ? " · Puedes repetir" : ""}</p>
 <div class="bowlChoices">${group.items
   .map((name, i) => {
     const n = picked.filter((v) => v === i).length;
     const blocked =
       step !== 0 && picked.length >= group.max && (!n || group.repeat);
     return `<div class="choice ${n ? "chosen" : ""}"><button data-pick="${i}" aria-pressed="${n > 0}" ${blocked ? "disabled" : ""}>${name}${step === 0 ? [" · Judith", " · Josep"][i] : ""}${n ? `<b>${group.repeat ? "×" + n : "✓"}</b>` : group.repeat ? "<b>+</b>" : ""}</button>
 ${group.repeat && n ? `<button data-minus="${i}" aria-label="Quitar una ración de ${name}">−</button>` : ""}</div>`;
   })
   .join("")}</div>
 ${step === 2 && picked.some((i) => i === 1 || i === 2) ? `<p class="changes">${fishCare}</p>` : ""}
 <p class="bowlSummary" aria-live="polite">${summary}</p>
 <div class="actions"><button class="ghost" id="back">${step ? "Atrás" : "Mis pokes"}</button>
 <button class="pri" id="next" ${picked.length < group.min ? "disabled" : ""}>${step === 5 ? "Elegir día" : "Siguiente"}</button></div></div>`);
    }
    const bind = (selector, fn) =>
      dialog.querySelectorAll(selector).forEach((b) => (b.onclick = fn));
    bind("[data-preset]", (e) =>
      confirm(favorites[e.currentTarget.dataset.preset]),
    );
    bind("#build", () => {
      step = 0;
      draw();
    });
    bind("#back", () => {
      step--;
      draw();
    });
    bind("#next", () => {
      if (step === 5) confirm(encodeBowl(selection));
      else {
        step++;
        draw();
      }
    });
    bind("[data-pick],[data-minus]", (e) => {
      const { pick, minus } = e.currentTarget.dataset,
        i = Number(pick ?? minus);
      if (step === 0) selection[0] = [i];
      else if (minus !== undefined || (!group.repeat && picked.includes(i)))
        picked.splice(picked.indexOf(i), 1);
      else if (picked.length < group.max) picked.push(i);
      draw(i);
    });
    if (focusIndex !== undefined) {
      const el = dialog.querySelector(
        `[data-pick="${focusIndex}"]:not(:disabled),[data-minus="${focusIndex}"]`,
      );
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: "nearest" });
    }
  }
  draw();
}
