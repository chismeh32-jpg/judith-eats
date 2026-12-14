let promptEvent;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  promptEvent = event;
});
window.addEventListener("appinstalled", () => {
  promptEvent = null;
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("./sw.js")
    .catch((error) => console.warn("Modo sin conexión no disponible", error));
}

export function installButton() {
  return navigator.standalone ||
    matchMedia("(display-mode: standalone)").matches
    ? ""
    : '<button class="full ghost" id="install"><img alt="" src="assets/mara-180.png">Añadir a pantalla de inicio</button>';
}

export async function install(modal) {
  if (promptEvent) {
    const event = promptEvent;
    promptEvent = null;
    try {
      await event.prompt();
      return;
    } catch {
      /* show manual instructions below */
    }
  }
  modal(`<div class="pad install"><img src="assets/mara-180.png" alt="Mara"><h2 id="title">Judith Eats</h2>
 <p><b>iPhone o iPad</b><br>Abre esta página en Safari. Pulsa Compartir, elige «Añadir a pantalla de inicio» y confirma con «Añadir».</p>
 <p><b>Android</b><br>Abre el menú ⋮ de Chrome y pulsa «Añadir a pantalla de inicio» o «Instalar aplicación».</p>
 <p>Si ya tenías el acceso antiguo, añade el nuevo antes de quitar el anterior. Puede que la app te pida tu código personal otra vez.</p></div>`);
}
