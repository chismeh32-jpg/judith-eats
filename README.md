# JudEat

Se lee como «Judith» y lleva dentro *eat*.

Dos móviles, una semana con Mara. Web estática para GitHub Pages con un catálogo de restaurantes caseros y un menú semanal compartido mediante Supabase.

## Guardar la app con el icono de Mara

En **Mi casa** puedes elegir la pantalla que se abrirá en este dispositivo y pulsar **Añadir a pantalla de inicio**. En iPhone, usa Compartir en Safari y elige Añadir a pantalla de inicio. En Android usa Instalar aplicación en Chrome. Si ya tenías un acceso antiguo, añade el nuevo y comprueba el icono antes de quitar el anterior. Guarda tu código personal por si el dispositivo te lo vuelve a pedir.

La instalación requiere HTTPS o localhost. El manifiesto usa rutas relativas para funcionar en GitHub Pages. En sistemas compatibles, mantén pulsado el icono para abrir Cocina, Mi semana o Compra. El enlace de inicio nunca incluye el código de casa.

## Para pedir y cocinar

1. Cada uno entra con su código personal y deja marcada «Recordar este dispositivo». Ponedle un nombre al móvil para reconocerlo después.
2. El sábado Josep rellena **Mi semana**. Cada hueco ofrece una sugerencia sana y permite elegir otro plato. Judith puede dejarlo aprobado sin tocar nada, pedir un cambio entre tres alternativas, marcar un día comodín o enviar un antojo. Los antojos quedan visibles hasta atenderlos o cambiar el plato.
3. Activad el sonido si queréis oír nuevos pedidos o cancelaciones. Dejad la app visible y la pantalla encendida. Al volver a la app se consulta la semana. Para recibir avisos en segundo plano activad las notificaciones en Mi casa.
4. En **Cocina**, selecciona un día y pulsa **Cocinar paso a paso**. Puedes consultar los ingredientes y avanzar o retroceder sin salir de la vista. Los pasos son orientativos. Terminar una receta solo cierra la guía. Si el navegador lo permite, **Mantener pantalla encendida** evita el bloqueo automático mientras estás en Cocina.
5. **Compra** agrupa ingredientes de toda la semana. Se suman cantidades por unidad. Las recetas antiguas se escalan a 5/6 del total original para dos personas. Las nuevas ya incluyen el reparto.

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
- **Compra en gramos**: cantidades orientativas para Judith (⅔) y Josep (1) (`QTY` en `menu.mjs`), sumadas por unidad. Lo de despensa sale como «al gusto».

Migraciones: `supabase/extras.sql` y `supabase/vapid.sql`.

## Planificador y pokes

- En **Mi semana → Domingo de cocina** se agrupan tareas y se comparte su progreso. Los lotes de muffins, wraps y crema cubren dos servicios y la frittata cubre tres. Congela lo que no vayas a consumir a tiempo.
- El último voto de cada plato ajusta las alternativas y las probabilidades de «Sorpréndeme». Al vaciar la semana se conservan las preferencias y el historial.
- En **Explorar → Crea tu poke** se puede repetir un favorito o elegir seis grupos. Cada bowl es individual. Para cenar los dos, añade ambos a la misma franja. El de Josep es la única excepción al límite de dos proteínas. Se reparte el peso entre las bases y se estiman 60 g por porción de proteína mediana y 80 g por grande. Enfría el arroz en una hora, consúmelo en 24 h en nevera o congélalo.
- Aplica una vez `supabase/semana.sql` después de `personal.sql` y `extras.sql`, antes de actualizar la web. La RPC `je_review` valida la sesión y comprueba el plato esperado antes de cambiarlo. `je_get` devuelve la planificación y las preferencias compartidas. Conserva el orden de las opciones en `poke.mjs` para leer las combinaciones p2.
- Las imágenes de las nuevas recetas de `catalog.mjs` y las tres portadas nuevas se generaron para JudEat.

## Desarrollo

Ejecuta `python3 -m http.server 3000` desde la raíz y abre http://localhost:3000. No hace falta compilar. Ejecuta `node --test *.test.mjs` para probar el catálogo, búsquedas, compra y validación.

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

En los platos con la sección «A tu gusto», toca los ingredientes que quieras quitar, abre «¿Algún extra?» para añadir otros y confirma el día y la comida. «Restablecer» recupera la receta original. Cada pedido se personaliza por separado. Los cambios se reflejan en Mi semana, Cocina, Compra y en el texto para compartir. Las recetas adaptadas son orientativas.

Para los dos móviles usa la misma versión de la app. Las recetas originales conservan su identificador habitual. Las personalizadas envían en `p_dish` el identificador, `_v1_` y una máscara en base 36 sobre la lista original seguida de sus extras. Mantén estable el orden de ambas listas para leer pedidos anteriores. La RPC `je_add` debe permitir estas variantes y `je_get` devolverlas intactas. Si el servidor restringe los identificadores a un catálogo fijo, habrá que adaptar su validación. La app comprueba la respuesta y ofrece compartir el resumen si no se confirma el pedido.

Para probar la migración en una base efímera instala `npm install --no-save --package-lock=false @electric-sql/pglite@0.6.3` y ejecuta `node supabase/check.mjs` desde la raíz con Node 22 o superior. La prueba usa datos ficticios y no se conecta a Supabase.
