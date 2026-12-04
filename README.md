# Landing para barbería

Página estática de ejemplo (HTML, CSS y JS, sin frameworks). **Barbería El Naranjo** es un negocio de ejemplo y sus datos hay que cambiarlos antes de usar la página con un cliente.

## Personalízala

1. Edita los datos en `config.js`.
2. Pon tus fotos en `img/` y actualiza `galeria` (el diseño está pensado para seis).
3. Corre `node build.js` para escribir en `index.html` el título, la descripción y las etiquetas Open Graph. Hazlo cada vez que cambies `config.js` (necesitas Node; no hay que instalar dependencias).
4. Para un cliente real, borra "Página de ejemplo" del pie en `index.html`.

Para verla en tu compu, abre `index.html` en el navegador.

## Reel para redes

`node reels/render.js` genera un MP4 vertical de 15 s (1080 × 1920, con audio opcional) en `reels/`, con el nombre del negocio como nombre de archivo. Necesitas Node 22 o más nuevo, Chromium y ffmpeg.

- **Datos:** salen de `config.js`: nombre, ciudad, precios y la sección `reel`. Las fotos son las de `galeria`, en su orden (la 1 abre; la 2, 6 y 3 van rápidas; la 4 acompaña al ticket y la 5 cierra).
- **Otro negocio:** `node reels/render.js ruta/a/otro-config.js reels/otro.mp4`. Las rutas de `galeria` se buscan junto a ese archivo; los colores y fuentes son los de este proyecto.
- **Audio:** en `reel`, `musica` y `voz` son rutas opcionales. La música se aplica a -8 dB si suena sola o a -18 dB si hay voz, con fade out de 1 s, y se repite si es corta. La voz se normaliza a -16 LUFS, empieza en el segundo 0 y debe durar máximo 15 s; la música baja mientras habla. Sin ambas, el MP4 no lleva pista de audio. Usa solo audio que tengas derecho a publicar.
- **Subtítulos:** `reel.guion` es una lista de frases o de `{ texto, inicio, fin }` en segundos. Con frases y voz, si las pausas (de 0.3 s o más) separan tantos tramos como frases, cada frase usa un tramo. Si no coinciden, el reparto es aproximado y la terminal lo avisa. El render imprime los tiempos. El guion no genera la voz.
- **Vista previa:** abre `reels/reel.html` en el navegador (usa `config.js`; no incluye audio ni subtítulos).
- **Diseño y tiempos:** están en `reels/reel.html` (`CORTES` marca el inicio de cada escena).

## Publícala en GitHub Pages

1. Crea en GitHub un repositorio vacío (sin README). Con el plan gratuito debe ser público.
2. En la carpeta del proyecto, cambia `USUARIO` y `REPOSITORIO` y corre:

   ```bash
   git add .
   git commit -m "Primera versión de la landing"
   git remote add origin https://github.com/USUARIO/REPOSITORIO.git
   git push -u origin main
   ```

3. En el repositorio, entra a **Settings → Pages**.
4. En **Build and deployment**, en **Source**, elige **Deploy from a branch**.
5. Elige la rama **main** y la carpeta **/ (root)**, y da clic en **Save**.
6. Espera unos minutos. Tu página quedará en `https://USUARIO.github.io/REPOSITORIO/`.

GitHub Pages no corre `build.js`: córrelo tú y sube el `index.html` actualizado.

## Vista previa al compartir

En `config.js`, pon en `url` la dirección pública de tu página. Si quieres que la vista previa tenga imagen, guarda un `.jpg` o `.png` de 1200 × 630 px (por ejemplo, `img/compartir.jpg`) y ponlo en `imagenCompartir`. Luego corre `node build.js`, haz commit y push. Sin `url` no se generan `og:url` ni `og:image`.

## Créditos

Fotos de Unsplash y Pexels: autores y licencias en [CREDITOS.md](CREDITOS.md).

Fuentes Alfa Slab One y Libre Franklin, con licencia SIL OFL 1.1 (ver `fonts/`).
