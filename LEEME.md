# web/ · El sitio de Variable Oculta

Esta carpeta **es** el sitio. Lo que está aquí es lo que se sube a Netlify, tal cual. Se edita aquí mismo.

## Qué hay
```
index.html                 ← la portada (landing)
marca/  fuentes/           ← logo y letras que usan todas las páginas
v/01-como-aprende-ia/      ← laboratorio del V01 (versión viva: se edita aquí)
   pruebas.js              ← comprobar las cuentas: node pruebas.js → TODO BIEN
```
Cada subcarpeta se vuelve una dirección: `v/01-como-aprende-ia/` → `variableoculta.netlify.app/v/01-como-aprende-ia/`.

## Reglas
1. **Nunca renombres una carpeta de `v/`** una vez publicada: su link ya está en la descripción del video.
2. Un video nuevo = una carpeta nueva `v/NN-tema-corto/` con su `index.html` + una tarjeta en la portada.
3. Los links entre páginas terminan en `index.html` (así también funcionan con doble clic, sin internet).
4. Después de cambiar un laboratorio, corre `node pruebas.js` dentro de su carpeta.
5. Nada de `config.env` ni claves aquí: todo lo de esta carpeta es público.

## Subir a Netlify
- **Primera vez:** app.netlify.com (cuenta de la marca, sesión iniciada) → Sites → *Deploy manually* → arrastra la carpeta `web` entera. Luego *Site configuration → Change site name* → `variableoculta`.
- **Actualizar:** el sitio → pestaña *Deploys* → arrastra otra vez la carpeta `web` en el recuadro de abajo. El link no cambia.
