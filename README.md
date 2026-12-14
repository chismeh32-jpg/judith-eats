# JudEat

Se lee como «Judith» y lleva dentro *eat*.

Dos móviles, una cena. Web estática para GitHub Pages con un catálogo de restaurantes caseros y un menú semanal compartido mediante Supabase.

## Guardar la app con el icono de Mara

En **Mi casa** puedes elegir la pantalla que se abrirá en este dispositivo y pulsar **Añadir a pantalla de inicio**. En iPhone, usa Compartir en Safari y elige Añadir a pantalla de inicio. En Android usa Instalar aplicación en Chrome. Si ya tenías un acceso antiguo, añade el nuevo y comprueba el icono antes de quitar el anterior. Guarda tu código personal por si el dispositivo te lo vuelve a pedir.

La instalación requiere HTTPS o localhost. El manifiesto usa rutas relativas para funcionar en GitHub Pages. En sistemas compatibles, mantén pulsado el icono para abrir Cocina, Mi semana o Compra. El enlace de inicio nunca incluye el código de casa.

## Para pedir y cocinar

1. Cada uno entra con su código personal y deja marcada «Recordar este dispositivo». Ponedle un nombre al móvil para reconocerlo después.
2. En **Explorar**, elegid un plato, el día y **Cena**. En el otro móvil abrid **Cocina** para ver la cena de hoy y los ingredientes. El resto de los días se ve en **Mi semana**.
3. Activad el sonido si queréis oír nuevos pedidos o cancelaciones. Dejad la app visible y la pantalla encendida. Al volver a la app se consulta la semana. No se envían notificaciones push al móvil bloqueado.
4. En **Cocina**, selecciona un día y pulsa **Cocinar paso a paso**. Puedes consultar los ingredientes y avanzar o retroceder sin salir de la vista. Los pasos son orientativos. Terminar una receta solo cierra la guía. Si el navegador lo permite, **Mantener pantalla encendida** evita el bloqueo automático mientras estás en Cocina.
5. **Compra** agrupa ingredientes de toda la semana. El multiplicador cuenta platos que usan el ingrediente. No representa gramos ni raciones.

## Privacidad y acceso

Cada persona tiene su **código personal** (Judith y yo). Los dos ven el mismo menú. Los códigos no caducan y no distinguen mayúsculas. El antiguo código de casa ya no sirve.

Al entrar, «Recordar este dispositivo» viene marcado: el móvil guarda una sesión revocable sin caducidad. Sin marcarlo, la sesión dura 12 horas. Cerrar sesión elimina la credencial local e intenta revocarla en el servidor.

En **Mi casa → Dispositivos conectados** se ven las sesiones de los dos y se puede revocar cualquiera, confirmando con tu propio código. **Cambiar mi código** genera un código aleatorio de 32 caracteres solo para ti y cierra solo tus otras sesiones. Si se pierde un teléfono, su dueño cambia su código. Cinco fallos de verificación en 15 minutos bloquean nuevas verificaciones hasta el final de esa ventana. Las sesiones vigentes siguen funcionando.

Los códigos nunca se guardan en el repositorio: solo su hash SHA-256 en `judith.members`. Migración: `supabase/personal.sql`.

La validación al abrir la app requiere conexión. Los favoritos siguen siendo locales. La caché incluye archivos públicos, sin respuestas de Supabase. GitHub Pages y el repositorio son públicos. No guardes fotos privadas, secretos ni datos del menú compartido en esos archivos.

## Ruleta, historial, avisos y compra en gramos

- **Ruleta** (Explorar → Ruleta): opciones de Coco Express compartidas entre los dos móviles (máx. 30). Gira, elige día y comida y se apunta como «Pedimos …».
- **Historial** (Mi semana → Historial): lo más pedido y los últimos 30 pedidos, con quién los pidió. Se guarda un año. Vaciar la semana no lo borra.
- **Avisos** (Mi casa → Avisos en este móvil): cuando uno pide, al otro le llega una notificación. En iPhone hay que abrir JudEat desde el icono de la pantalla de inicio (iOS 16.4+). La función `supabase/functions/je-notify` envía los avisos; sus claves VAPID se generan dentro de Supabase la primera vez y se guardan en Vault (`supabase/vapid.sql`), nunca en el repo.
- **Compra en gramos**: cantidades orientativas para 2 personas por plato (`QTY` en `menu.mjs`), sumadas por unidad. Lo de despensa sale como «al gusto».

Migraciones: `supabase/extras.sql` y `supabase/vapid.sql`.

## Desarrollo

Ejecuta `python3 -m http.server 3000` desde la raíz y abre http://localhost:3000. No hace falta compilar. Ejecuta `node --test menu.test.mjs` para probar el catálogo, búsquedas, compra y validación.

- `menu.mjs` contiene los restaurantes, los platos y la lógica de datos. Cada foto vive en `img/<id>.jpg`.
- `api.js` usa las RPC existentes je_get, je_add, je_remove, je_clear y je_toggle. La clave publicable identifica el proyecto. El servidor valida una sesión en cada llamada. `je_access` gestiona el acceso y los dispositivos. Las migraciones para la base original de Judith son `supabase/acceso.sql` y, tras actualizar el cliente, `supabase/activar.sql`. Se aplican una sola vez.
- `live.js` usa Supabase Broadcast sobre un canal público derivado de un identificador aleatorio de casa. Usa códigos largos aleatorios. Los eventos solo indican que hay cambios, sin incluir código, platos ni datos del menú. Cada cliente vuelve a consultar je_get. Con el canal activo hay una comprobación cada 30 segundos. Sin canal se consulta cada 3 segundos en Cocina y cada 8 en las demás vistas mientras la app esté visible.
- `app.js` gestiona la interfaz, el acceso y la sincronización. Una escritura invalida las lecturas anteriores. Ante un fallo de confirmación, actualiza el menú antes de repetir para evitar duplicados.

Para comprobar la sincronización, usa dos perfiles del navegador con el mismo código de prueba. Abre Cocina en uno y añade una cena para hoy desde el otro. Comprueba el aviso, el plato y los ingredientes. Quita el plato desde Mi semana y verifica que desaparece. Repite bloqueando el WebSocket para comprobar el respaldo.

Para probar la instalación sirve la app en una subcarpeta, comprueba el manifiesto en un perfil normal de Chromium y espera a que se active el service worker. Elige Cocina como pantalla inicial, guarda un plato para hoy y recarga con una sesión de confianza. Comprueba los pasos de la receta y los accesos directos. Actualiza la versión de caché en `sw.js` si cambian los archivos precargados.

## Recursos

Fuentes DM Sans, Fraunces y Caveat e iconos Lucide con licencias en `assets`. El icono de Mara es una interpretación vectorial. El cliente de Realtime se carga solo al entrar en casa. Para regenerarlo instala `@supabase/realtime-js@2.120.0` y `esbuild` en un directorio temporal y ejecuta desde allí

```sh
npx esbuild node_modules/@supabase/realtime-js/dist/module/index.js --bundle --format=esm --minify --outfile=realtime.js
```

Copia el resultado en `assets` junto a las licencias de Realtime, Phoenix y tslib.

## Platos a tu gusto

En un plato casero, toca los ingredientes que quieras quitar, abre «¿Algún extra?» para añadir otros y confirma el día y la comida. «Restablecer» recupera la receta original. Cada pedido se personaliza por separado. Los cambios se reflejan en Mi semana, Cocina, Compra y en el texto para compartir. Las recetas adaptadas son orientativas.

Para los dos móviles usa la misma versión de la app. Las recetas originales conservan su identificador habitual. Las personalizadas envían en `p_dish` el identificador, `_v1_` y una máscara en base 36 sobre la lista original seguida de sus extras. Mantén estable el orden de ambas listas para leer pedidos anteriores. La RPC `je_add` debe permitir estas variantes y `je_get` devolverlas intactas. Si el servidor restringe los identificadores a un catálogo fijo, habrá que adaptar su validación. La app comprueba la respuesta y ofrece compartir el resumen si no se confirma el pedido.

Para probar la migración en una base efímera instala `npm install --no-save --package-lock=false @electric-sql/pglite@0.6.3` y ejecuta `node supabase/check.mjs` desde la raíz con Node 22 o superior. La prueba usa datos ficticios y no se conecta a Supabase.
