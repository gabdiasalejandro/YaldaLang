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
`pnpm audio` funciona sin red: descarga antes los clips de ElevenLabs con `pnpm audio:elevenlabs` y commitea su caché; el despliegue nunca llama a esa API.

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

## API de cuentas y sincronización

La API (`apps/api`) se publica como proyecto Docker `lang-api` en la zona
`lab`, es decir, en `lang-api.yaldapika.com`. Es un único contenedor de Node 26
que guarda cuentas, sesiones y eventos en un archivo SQLite
(`/data/lang.sqlite`). El manifiesto está en `deploy/rosemary-api/lab.toml`.
La web lee la URL de la API de `VITE_API_URL` al compilar.

### Variables

| Variable | Valor por defecto | Uso |
|---|---|---|
| `DATABASE_PATH` | `/data/lang.sqlite` | Archivo SQLite; el directorio se crea si falta. |
| `WEB_ORIGINS` | `https://lang.yaldapika.com,https://prueba.yaldapika.com` | Orígenes exactos, separados por comas y sin comodines, que pueden llamar a la API con cookies. Cualquier otro origen no recibe cabeceras CORS y sus `POST` responden 403. |
| `PORT` | `8080` | Puerto interno del contenedor. |
| `COOKIE_SECURE` | `true` | `false` solo en desarrollo local por http. |
| `CLIENT_IP_HEADER` | `cf-connecting-ip` | Cabecera con la IP real del cliente para limitar intentos de inicio de sesión. Solo se acepta si contiene una IP válida; si no, se usa la dirección del socket. No la dejes vacía detrás de Caddy: el socket sería la puerta de enlace de Docker y todos compartirían un mismo límite. |

**Condición de seguridad.** El límite por IP solo es fiable si nadie puede llegar al origen sin
pasar por Cloudflare, porque cualquiera que lo alcance directamente puede escribir una IP falsa en
`cf-connecting-ip`. Antes de publicar la API, comprueba que el cortafuegos del VPS solo acepta
tráfico de los rangos de Cloudflare en los puertos 80 y 443. Si no es así, el límite por usuario
sigue funcionando, pero el límite por IP se puede esquivar. El limitador guarda como máximo 50 000
claves, así que la memoria queda acotada en cualquier caso.

Para desarrollo, `pnpm dev:api` usa `WEB_ORIGINS=http://localhost:5173`, una
base en `generated/api/dev.sqlite` y cookies sin `Secure`. Para que el
servidor de Vite de la web la use, `VITE_API_URL=http://localhost:8080`.

### Configurar el host (una sola vez)

Lo hace un admin en el VPS, según la guía Docker de Rosemary
(`docs/docker.md` en su repositorio). En `host.toml`:

```toml
[docker.ports]
lang-api = 18082   # un puerto de loopback libre

[docker.data_dirs]
lang-api = "/srv/lab/data/lang-api"
```

El directorio de datos debe existir antes del primer despliegue, sin enlaces
simbólicos, con modo `0700` y como propietario el usuario `node` de la imagen
(uid y gid `1000`): `install -d -m 0700 -o 1000 -g 1000 /srv/lab/data/lang-api`.
Añade en Caddy el sitio `lang-api.yaldapika.com` con `reverse_proxy` hacia ese
puerto, como en la guía. El límite de memoria por defecto (256 MiB) basta.

### Construir y publicar la imagen

La imagen se construye desde la raíz del repositorio. Node 26 ejecuta el
TypeScript directamente, así que no hay paso de compilación: la primera etapa
instala solo las dependencias de producción de `@yalda/api` y `@yalda/shared`
con el lockfile congelado (necesita red para descargarlas) y la imagen final
corre como el usuario `node`. No se sube a ningún registro: se lleva al VPS con
`docker save` y `docker load`.

```sh
version=0.1.0   # el mismo valor que `image` en deploy/rosemary-api/lab.toml
pnpm exec vitest run apps/api
docker build -f apps/api/Dockerfile -t "lang-api:$version" .
paquete=$(mktemp -d)
cp deploy/rosemary-api/lab.toml "$paquete/lab.toml"
docker save "lang-api:$version" | gzip | ssh hetzner-codex 'gunzip | docker load'
destino=$(ssh hetzner-codex 'mktemp -d /var/tmp/rosemary-lang-api.XXXXXX')
tar -C "$paquete" -czf - lab.toml | ssh hetzner-codex "tar -xzf - -C '$destino'"
ssh hetzner-codex "sudo -n /usr/local/bin/lab deploy '$destino' --json"
ssh hetzner-codex 'sudo -n /usr/local/bin/lab logs lang-api --source runtime --tail 20'
curl -fsS https://lang-api.yaldapika.com/health
```

`docker load` debe correr en el motor Docker que usa `labd`. Cada versión nueva
lleva una etiqueta nueva en la imagen y en `lab.toml`. Con datos persistentes,
Rosemary para la versión activa antes de arrancar la nueva, así que la API
queda interrumpida unos segundos durante el despliegue.

### Respaldar la base de datos

La base vive en `/srv/lab/data/lang-api/lang.sqlite` en el host (`/data` dentro
del contenedor), en modo WAL, con sus archivos `-wal` y `-shm`. Para una copia
consistente sin parar la API, usa la copia en línea de SQLite desde el host:

```sh
ssh hetzner-codex 'sudo sqlite3 /srv/lab/data/lang-api/lang.sqlite ".backup /var/backups/lang-api-$(date +%F).sqlite"'
```

Haz y comprueba una copia antes de desplegar una versión que añada una
migración (`apps/api/src/db.ts`). Para restaurar, para el proyecto, sustituye
`lang.sqlite` por la copia, borra los `-wal` y `-shm` y vuelve a desplegar.
