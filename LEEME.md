# web/ · El sitio publicado de Variable Oculta

Esta carpeta es **lo que se sube a Netlify**, tal cual. **No se edita a mano**: recibe la versión compilada de `sitio/`, que es donde vive el código (Astro + React). Ver `sitio/LEEME.md`.

## Qué hay
```
index.html                 ← la portada
_astro/                    ← el código compilado (nombres con huella: cambian en cada versión). Hasta la versión Vite se llamaba assets/
sitemap-index.xml  robots.txt  llms.txt  ← para buscadores e IAs (se arman al compilar)
v/01-como-aprende-ia/      ← laboratorio del V01: index.html, og.png (imagen para compartir) y V01.jpg
marca/  fuentes/           ← logo, favicon, imagen para compartir del inicio y letras (con su licencia OFL)
conteo/count.js            ← medición de visitas (GoatCounter, sin cookies)
licencias.txt              ← licencias de React y Three.js
```
Cada subcarpeta es una dirección: `v/01-como-aprende-ia/` → `https://variable-oculta.netlify.app/v/01-como-aprende-ia/`.

## Reglas
1. **Nunca renombres una carpeta de `v/`** una vez publicada: su link ya está en la descripción del video.
2. Los cambios se hacen en `sitio/`. Para pasarlos aquí: en `sitio/`, `npm run publicar` (ensayo) y `npm run publicar -- --si`, que copia y guarda respaldo en `05_recursos/respaldos_web/`.
3. En `marca/` no se cambia nada que ya exista: solo se agregan archivos nuevos.
4. Nada de `config.env` ni claves aquí: todo lo de esta carpeta es público.
5. `Landing_process/` y `_borradores/` son documentación interna: están en `.gitignore` y nunca se suben.

## Publicar (solo versiones finales)
Sitio: https://variable-oculta.netlify.app/ · Netlify está conectado a GitHub (`brigittechavez/variableoculta`, rama `main`): **cada push publica**, y Netlify tiene cuota mensual.

1. Antes de copiar, en `sitio/`: `npm run build`, `npm run preview` y `python qa/todo.py` → TODO BIEN.
2. `npm run publicar -- --si` y *Commit* aquí. Se puede hacer commit las veces que quieras: se guarda solo en tu compu.
3. **No hagas Sync/Push** hasta que esté validado todo el lote: landing + video + recurso listos.
4. Versión final aprobada → *Sync Changes* (o pedirle a Claude «publica la versión final»). Una subida por lote.
5. Después de subir: abrir el link con `?ref=yt-desc` y revisar que la visita aparezca en GoatCounter.
