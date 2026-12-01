#!/usr/bin/env node
// Genera el reel en MP4. Sin dependencias de npm: usa Chromium y ffmpeg.
// Uso: node reels/render.js [ruta/config.js] [salida.mp4]
// Audio y subtítulos son opcionales: reel.musica, reel.voz y reel.guion.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");
const { spawn, spawnSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const { once } = require("node:events");
const { prepararAudio, argumentosAudio } = require("./audio.js");

const FPS = 30;
const rutaConfig = path.resolve(process.argv[2] || path.join(__dirname, "..", "config.js"));
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function leerConfig() {
  const contexto = { window: {} };
  vm.runInNewContext(fs.readFileSync(rutaConfig, "utf8"), contexto, { filename: rutaConfig });
  const N = contexto.window.NEGOCIO;
  if (!N) throw new Error("El archivo de datos no define window.NEGOCIO.");
  // Las fotos se buscan junto al archivo de datos.
  for (const f of N.galeria || []) {
    if (!fs.existsSync(path.resolve(path.dirname(rutaConfig), f.src))) throw new Error(`No existe la foto ${f.src}`);
  }
  return N;
}

function buscarChromium() {
  const opciones = [process.env.CHROMIUM, "chromium", "chromium-browser", "google-chrome-stable", "google-chrome"];
  const hallado = opciones.filter(Boolean).find((c) => !spawnSync(c, ["--version"]).error);
  if (!hallado) throw new Error("No encontré Chromium. Indica su ruta en la variable CHROMIUM.");
  return hallado;
}

async function main() {
  const N = leerConfig();
  const slug = N.nombre.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const salida = path.resolve(process.argv[3] || path.join(__dirname, `${slug}.mp4`));
  const temporal = `${salida}.parcial.mp4`;
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "reel-"));
  let navegador, ffmpeg, ws;

  try {
    navegador = spawn(buscarChromium(), [
      "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${perfil}`,
      "--allow-file-access-from-files", "--hide-scrollbars", "--force-color-profile=srgb",
      "--password-store=basic", "--disable-extensions", "about:blank"
    ], {
      stdio: "ignore",
      // Sin las opciones personales (p. ej. chromium-flags.conf de Omarchy): con ellas
      // algunas capturas se quedaban detenidas unos 2 minutos.
      env: { ...process.env, XDG_CONFIG_HOME: perfil, CHROMIUM_USER_FLAGS: "" }
    });

    // Chromium escribe el puerto que eligió dentro de su perfil.
    const archivoPuerto = path.join(perfil, "DevToolsActivePort");
    let pestana;
    for (let i = 0; i < 100 && !pestana; i++) {
      await esperar(100);
      try {
        const puerto = fs.readFileSync(archivoPuerto, "utf8").split("\n")[0];
        pestana = (await (await fetch(`http://127.0.0.1:${puerto}/json`)).json()).find((p) => p.type === "page");
      } catch { /* todavía no arranca */ }
    }
    if (!pestana) throw new Error("Chromium no respondió.");

    ws = new WebSocket(pestana.webSocketDebuggerUrl);
    await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = mal; });
    let id = 0;
    const pendientes = new Map();
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      pendientes.get(m.id)?.(m);
      pendientes.delete(m.id);
    };
    const enviar = (method, params = {}) => new Promise((ok, mal) => {
      pendientes.set(++id, (m) => (m.error ? mal(new Error(m.error.message)) : ok(m.result)));
      ws.send(JSON.stringify({ id, method, params }));
    });
    const evaluar = async (expression) => {
      const r = await enviar("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) {
        throw new Error(r.exceptionDetails.exception?.description?.split("\n")[0] || r.exceptionDetails.text);
      }
      return r.result.value;
    };

    await enviar("Page.enable");
    await enviar("Emulation.setDeviceMetricsOverride", { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
    const datos = JSON.stringify(N).replace(/</g, "\\u003c");
    const base = JSON.stringify(pathToFileURL(path.dirname(rutaConfig) + path.sep).href);
    await enviar("Page.addScriptToEvaluateOnNewDocument", {
      source: `window.RENDER = true; window.NEGOCIO = ${datos}; window.BASE = ${base};`
    });
    await enviar("Page.navigate", { url: pathToFileURL(path.join(__dirname, "reel.html")).href });
    for (let i = 0; i < 100 && !(await evaluar("document.readyState === 'complete'")); i++) await esperar(100);
    // Si reel.html falló al preparar los datos, repite la causa.
    if (!(await evaluar("Boolean(window.listo)"))) {
      throw new Error("reel.html no pudo prepararse. Revisa reel.servicios (3 nombres existentes) y galeria.");
    }
    await evaluar("window.listo");
    const duracion = await evaluar("window.DURACION");
    const cuadros = Math.round(duracion * FPS);

    // Sin música ni voz el video sale sin pista de audio (-an).
    const audio = prepararAudio(N.reel || {}, path.dirname(rutaConfig), perfil, duracion);
    if (audio.lista.length) {
      console.log(`Subtítulos (${audio.metodo}):`);
      for (const s of audio.lista) console.log(`  ${s.de.toFixed(2).padStart(5)} – ${s.a.toFixed(2).padStart(5)}  ${s.texto}`);
      await evaluar(`window.ponerSubtitulos(${JSON.stringify(audio.lista)})`);
    }
    const { entradas, salida: opcionesAudio } = argumentosAudio(audio, duracion);

    ffmpeg = spawn("ffmpeg", [
      "-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-", ...entradas,
      "-vf", "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p",
      "-c:v", "libx264", "-preset", "slow", "-crf", "20",
      "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
      ...opcionesAudio, "-movflags", "+faststart", temporal
    ], { stdio: ["pipe", "inherit", "inherit"] });
    const fin = new Promise((ok, mal) => {
      ffmpeg.on("error", mal);
      ffmpeg.on("close", (c) => (c === 0 ? ok() : mal(new Error(`ffmpeg terminó con código ${c}`))));
    });
    fin.catch(() => {});

    const inicio = Date.now();
    for (let i = 0; i < cuadros; i++) {
      await evaluar(`(async () => { window.pintar(${i / FPS}); await Promise.all([...document.images].filter((x) => x.src).map((x) => x.decode())); })()`);
      const { data } = await enviar("Page.captureScreenshot", { format: "jpeg", quality: 95 });
      if (!ffmpeg.stdin.write(Buffer.from(data, "base64"))) await Promise.race([once(ffmpeg.stdin, "drain"), fin]);
      if (i % 90 === 0) console.log(`Cuadro ${i} de ${cuadros} (${Math.round((Date.now() - inicio) / 1000)} s)`);
    }
    ffmpeg.stdin.end();
    await fin;
    fs.renameSync(temporal, salida);
    console.log(`Listo: ${salida}`);
  } finally {
    ws?.close();
    ffmpeg?.kill();
    if (navegador && navegador.exitCode === null) {
      navegador.kill();
      await once(navegador, "exit");
    }
    fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    fs.rmSync(temporal, { force: true });
  }
}

main().catch((e) => { console.error(`Error: ${e.message}`); process.exit(1); });
