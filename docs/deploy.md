# Desplegar YaldaLang con Rosemary

La PWA se publica en [lang.yaldapika.com](https://lang.yaldapika.com/)
como sitio estático. Rosemary identifica el proyecto por `name = "lang"` y
`zone = "lab"`; la zona `lab` forma el subdominio con ese nombre. El progreso
vive en IndexedDB en el navegador y se conserva al actualizar el sitio en el
mismo dominio.

**Cambio de dominio (2026-11-30).** Antes se publicaba como `yaldalang` en
`yaldalang.yaldapika.com`. IndexedDB pertenece a cada origen, así que el
progreso guardado en el dominio anterior no pasa al nuevo: mientras no exista
la sincronización con la API, quien estudiaba allí empieza de cero en
`lang.yaldapika.com`. El sitio anterior sigue publicado hasta que un admin lo
retire con `lab rm yaldalang`.

## Preparar el paquete

Desde la raíz del repositorio, usa Node 26 y pnpm 12. Prepara Piper Plus y las
voces en la ruta indicada en la [guía de voces](../tools/tts/VOICES.md).
Ejecuta estos comandos en la misma terminal.

```sh
pnpm install --frozen-lockfile
pnpm audio
pnpm check
paquete=$(mktemp -d)
cp deploy/rosemary/lab.toml "$paquete/lab.toml"
cp -R apps/web/dist "$paquete/dist"
```

`pnpm check` valida el contenido, ejecuta las pruebas y deja el build en
`apps/web/dist/`. Vite copia allí los WebP de `apps/web/public/` e incluye los
audios del manifiesto generado. Revisa la salida de validación para detectar
ilustraciones pendientes antes de publicar. Desde el repositorio se envían
únicamente el manifiesto de Rosemary y el build de producción.

## Publicar en el VPS

El alias SSH `hetzner-codex` debe apuntar al VPS de Rosemary. La cuenta remota
necesita permiso para ejecutar `sudo -n /usr/local/bin/lab`. Conserva el paquete
de una versión comprobada si vas a necesitar volver a publicarla.

```sh
ssh hetzner-codex 'systemctl is-active labd caddy && sudo -n /usr/local/bin/lab ls --json'
destino=$(ssh hetzner-codex 'mktemp -d /var/tmp/rosemary-lang.XXXXXX')
tar -C "$paquete" -czf - lab.toml dist | ssh hetzner-codex "tar -xzf - -C '$destino'"
ssh hetzner-codex "sudo -n /usr/local/bin/lab deploy '$destino' --json"
ssh hetzner-codex 'sudo -n /usr/local/bin/lab logs lang --tail 5'
```

Rosemary activa el build completo de forma atómica. Si necesitas volver a una
versión anterior después de un despliegue exitoso, vuelve a publicar el paquete
anterior con el mismo manifiesto.

## Comprobar la publicación

```sh
sitio=https://lang.yaldapika.com
curl -fsS -o /dev/null "$sitio/"
curl -fsSI "$sitio/arcs/arc-18.webp"
curl -fsS "$sitio/sw.js" | cmp - "$paquete/dist/sw.js"
```

La portada debe devolver `Content-Type: image/webp`. Abre el sitio por HTTPS y
espera a que el service worker controle la página. Desactiva la red y recarga
para comprobar que siguen disponibles el camino, las viñetas y el audio.
