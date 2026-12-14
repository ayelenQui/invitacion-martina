# Los 15 de Martina

Invitación para celular hecha con HTML, CSS, JavaScript y Three.js. Al tocar el sobre rosa, las dos tapas se abren hacia los costados y salen mariposas y corazones. El sitio incluye las fuentes y la librería de animación.

## Personalizar

- Editá la fecha, la hora y el lugar en `public/index.html`, en la sección `La fiesta`. Una vez cargados los datos definitivos, quitá el texto «Datos de muestra».
- Guardá las dos fotos en `public/fotos/`. En `public/index.html`, agregá el atributo `src` a cada una de las dos etiquetas `<img>` y quitá su atributo `hidden`. Por ejemplo:

  ```html
  <img src="./fotos/martina-chiquita.jpg" alt="Foto de Martina de chiquita">
  ```

- Si las dos fotos quedan incorporadas al sitio, el selector de prueba se oculta automáticamente. Mientras tanto, sirve para previsualizar las imágenes durante la visita.

## Probar en tu PC

Desde la carpeta que contiene `vercel.json`, ejecutá `python -m http.server 8000 --directory public` y abrí [localhost:8000](http://localhost:8000/). En Windows podés usar `py` en lugar de `python`.

## Desplegar en Vercel

Subí el contenido descomprimido a tu repositorio e importalo en Vercel. Elegí como raíz la carpeta que contiene `vercel.json`. El archivo configura el preset **Other** y la carpeta de salida **public**. El sitio es estático y no requiere instalar dependencias ni ejecutar un build.

[Documentación de configuración de Vercel](https://vercel.com/docs/project-configuration/vercel-json)
