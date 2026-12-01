#!/usr/bin/env node
// Escribe en index.html el título, la descripción y las etiquetas Open Graph
// con los datos de config.js. Uso: node build.js
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ruta = (archivo) => path.join(__dirname, archivo);
const INICIO = "<!-- build:meta (lo genera build.js, no lo edites a mano) -->";
const FIN = "<!-- /build:meta -->";

function salir(mensaje) {
  console.error(`Error: ${mensaje}`);
  process.exit(1);
}

// config.js está hecho para el navegador: se ejecuta con un "window" propio.
const contexto = { window: {} };
vm.runInNewContext(fs.readFileSync(ruta("config.js"), "utf8"), contexto, { filename: "config.js" });
const N = contexto.window.NEGOCIO;

if (!N) salir("config.js no define window.NEGOCIO.");
for (const campo of ["nombre", "ciudad", "descripcion"]) {
  if (!N[campo]) salir(`falta "${campo}" en config.js.`);
}

const escapar = (texto) => String(texto)
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;");

const titulo = `${N.nombre} | ${N.ciudad}`; // mismo formato que main.js
const etiqueta = (atributo, clave, valor) =>
  `<meta ${atributo}="${clave}" content="${escapar(valor)}">`;

const lineas = [
  `<title>${escapar(titulo)}</title>`,
  etiqueta("name", "description", N.descripcion),
  etiqueta("property", "og:type", "website"),
  etiqueta("property", "og:locale", "es_MX"),
  etiqueta("property", "og:site_name", N.nombre),
  etiqueta("property", "og:title", titulo),
  etiqueta("property", "og:description", N.descripcion)
];

// og:url y og:image solo sirven con direcciones completas.
const avisos = [];
if (N.url) {
  if (!/^https?:\/\//.test(N.url)) salir('"url" debe empezar con https://');
  const base = N.url.endsWith("/") ? N.url : `${N.url}/`;
  lineas.push(etiqueta("property", "og:url", base));

  if (N.imagenCompartir) {
    if (!fs.existsSync(ruta(N.imagenCompartir))) salir(`no existe la imagen ${N.imagenCompartir}`);
    if (/\.svg$/i.test(N.imagenCompartir)) salir("imagenCompartir debe ser .jpg o .png, no .svg.");
    lineas.push(etiqueta("property", "og:image", new URL(N.imagenCompartir, base).href));
  } else {
    avisos.push('Sin "imagenCompartir": no se agregó og:image.');
  }
} else {
  avisos.push('Sin "url": no se agregaron og:url ni og:image.');
}

const html = fs.readFileSync(ruta("index.html"), "utf8");
const desde = html.indexOf(INICIO);
const hasta = html.indexOf(FIN);
if (desde < 0 || hasta < desde) salir("no encontré las marcas build:meta en index.html.");

const bloque = [INICIO, ...lineas].map((l) => `${l}\n  `).join("");
const nuevo = html.slice(0, desde) + bloque + html.slice(hasta);

if (nuevo === html) {
  console.log("index.html ya estaba al día.");
} else {
  fs.writeFileSync(ruta("index.html"), nuevo);
  console.log("index.html actualizado.");
}
avisos.forEach((a) => console.log(`Aviso: ${a}`));
