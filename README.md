# Judith Eats

Dos móviles, una cena. Web estática para GitHub Pages con un catálogo de restaurantes caseros y un menú semanal compartido mediante Supabase.

## Guardar la app con el icono de Mara

En **Mi casa** puedes elegir la pantalla que se abrirá en este dispositivo y pulsar **Añadir a pantalla de inicio**. En iPhone, usa Compartir en Safari y elige Añadir a pantalla de inicio. En Android usa Instalar aplicación en Chrome. Si ya tenías un acceso antiguo, añade el nuevo y comprueba el icono antes de quitar el anterior. Guarda el código de casa por si el dispositivo te lo vuelve a pedir.

La instalación requiere HTTPS o localhost. El manifiesto usa rutas relativas para funcionar en GitHub Pages. En sistemas compatibles, mantén pulsado el icono para abrir Cocina, Mi semana o Compra. El enlace de inicio nunca incluye el código de casa.

## Para pedir y cocinar

1. Abrid **Mi casa** en ambos dispositivos e introducid el mismo código. También funciona el enlace privado con `?k=CODIGO`. La app quita el código de la barra de direcciones. Guardad el enlace en privado.
2. En **Explorar**, elegid un plato, el día y **Cena**. En el otro móvil abrid **Cocina** para ver la cena de hoy y los ingredientes. El resto de los días se ve en **Mi semana**.
3. Activad el sonido si queréis oír nuevos pedidos o cancelaciones. Dejad la app visible y la pantalla encendida. Al volver a la app se consulta la semana. No se envían notificaciones push al móvil bloqueado.
4. En **Cocina**, selecciona un día y pulsa **Cocinar paso a paso**. Puedes consultar los ingredientes y avanzar o retroceder sin salir de la vista. Los pasos son orientativos. Terminar una receta solo cierra la guía. Si el navegador lo permite, **Mantener pantalla encendida** evita el bloqueo automático mientras estás en Cocina.
5. **Compra** agrupa ingredientes de toda la semana. El multiplicador cuenta platos que usan el ingrediente. No representa gramos ni raciones.

Sin código se puede probar con una lista local independiente. Los favoritos también son locales. Salir de casa recupera la lista local. No se traspasan pedidos entre ambas.

Tras una primera carga completa, el catálogo, las recetas y el menú local pueden abrirse sin conexión. Algunas fotos solo se guardan tras verlas. La semana compartida requiere conexión. El service worker no guarda respuestas de Supabase ni enlaces de invitación.

## Desarrollo

Ejecuta `python3 -m http.server 3000` desde la raíz y abre http://localhost:3000. No hace falta compilar. Ejecuta `node --test menu.test.mjs` para probar el catálogo, búsquedas, compra y validación.

- `menu.mjs` contiene los restaurantes, los platos y la lógica de datos. Cada foto vive en `img/<id>.jpg`.
- `api.js` usa las RPC existentes je_get, je_add, je_remove, je_clear y je_toggle. La clave publicable identifica el proyecto. El servidor debe validar el código de casa en cada llamada.
- `live.js` usa Supabase Broadcast sobre un canal público derivado del código con SHA-256. Usa códigos largos aleatorios. Los eventos solo indican que hay cambios, sin incluir código, platos ni datos del menú. Cada cliente vuelve a consultar je_get. Con el canal activo hay una comprobación cada 30 segundos. Sin canal se consulta cada 3 segundos en Cocina y cada 8 en las demás vistas mientras la app esté visible y sin diálogos abiertos.
- `app.js` gestiona la interfaz, el acceso y la sincronización. Una escritura invalida las lecturas anteriores. Ante un fallo de confirmación, actualiza el menú antes de repetir para evitar duplicados.

Para comprobar la sincronización, usa dos perfiles del navegador con el mismo código de prueba. Abre Cocina en uno y añade una cena para hoy desde el otro. Comprueba el aviso, el plato y los ingredientes. Quita el plato desde Mi semana y verifica que desaparece. Repite bloqueando el WebSocket para comprobar el respaldo.

Para probar la instalación sirve la app en una subcarpeta, comprueba el manifiesto en un perfil normal de Chromium y espera a que se active el service worker. Elige Cocina como pantalla inicial, guarda un plato local para hoy y recarga sin conexión. Comprueba los pasos de la receta y los accesos directos. Actualiza la versión de caché en `sw.js` si cambian los archivos precargados.

## Recursos

Fuentes DM Sans, Fraunces y Caveat e iconos Lucide con licencias en `assets`. El icono de Mara es una interpretación vectorial. El cliente de Realtime se carga solo al entrar en casa. Para regenerarlo instala `@supabase/realtime-js@2.120.0` y `esbuild` en un directorio temporal y ejecuta desde allí

```sh
npx esbuild node_modules/@supabase/realtime-js/dist/module/index.js --bundle --format=esm --minify --outfile=realtime.js
```

Copia el resultado en `assets` junto a las licencias de Realtime, Phoenix y tslib.

## Platos a tu gusto

En un plato casero, toca los ingredientes que quieras quitar, abre «¿Algún extra?» para añadir otros y confirma el día y la comida. «Restablecer» recupera la receta original. Cada pedido se personaliza por separado. Los cambios se reflejan en Mi semana, Cocina, Compra y en el texto para compartir. Las recetas adaptadas son orientativas.

Para los dos móviles usa la misma versión de la app. Las recetas originales conservan su identificador habitual. Las personalizadas envían en `p_dish` el identificador, `_v1_` y una máscara en base 36 sobre la lista original seguida de sus extras. Mantén estable el orden de ambas listas para leer pedidos anteriores. La RPC `je_add` debe permitir estas variantes y `je_get` devolverlas intactas. Si el servidor restringe los identificadores a un catálogo fijo, habrá que adaptar su validación. La app comprueba la respuesta y ofrece compartir el resumen si no se confirma el pedido.
