// Audio opcional y tiempos de los subtítulos del reel.
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const MUSICA_DB = -8;      // volumen aplicado a la música cuando suena sola
const MUSICA_CON_VOZ_DB = -18; // y cuando hay voz (además baja mientras habla)
const FADE = 1;            // segundos de fade out de la música
const MAX_LETRAS = 34;     // largo máximo de cada subtítulo

function ejecutar(programa, args) {
  const r = spawnSync(programa, args, { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`${programa} falló: ${r.stderr.trim().split("\n").pop()}`);
  return r;
}

// Rutas relativas al archivo de datos. "" o ausente = sin ese audio.
function rutaAudio(reel, campo, carpeta) {
  if (!reel[campo]) return null;
  const ruta = path.resolve(carpeta, reel[campo]);
  if (!fs.existsSync(ruta)) throw new Error(`reel.${campo}: no existe ${reel[campo]}`);
  const tipos = ejecutar("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=codec_type", "-of", "csv=p=0", ruta]).stdout;
  if (!tipos.trim()) throw new Error(`reel.${campo}: ${reel[campo]} no tiene audio.`);
  return ruta;
}

const duracionDe = (ruta) => Number(ejecutar("ffprobe",
  ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", ruta]).stdout);

// Normaliza la voz a -16 LUFS en dos pasadas (medir y luego ajustar).
function normalizarVoz(origen, destino, duracion) {
  const largo = duracionDe(origen);
  if (largo > duracion + 0.1) {
    throw new Error(`La voz dura ${largo.toFixed(1)} s y el reel ${duracion} s. Acorta la voz.`);
  }
  const meta = "loudnorm=I=-16:TP=-1.5:LRA=11";
  const medicion = ejecutar("ffmpeg", ["-hide_banner", "-nostats", "-i", origen, "-vn",
    "-af", `${meta}:print_format=json`, "-f", "null", "-"]).stderr;
  const m = JSON.parse(medicion.slice(medicion.lastIndexOf("{"), medicion.lastIndexOf("}") + 1));
  if (!Number.isFinite(Number(m.input_i))) throw new Error("reel.voz: el archivo está en silencio o es demasiado corto.");
  ejecutar("ffmpeg", ["-y", "-loglevel", "error", "-i", origen, "-vn", "-af",
    `${meta}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}` +
    `:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`,
    "-ar", "48000", "-ac", "2", destino]);
}

// Tramos donde hay voz: lo contrario de los silencios que detecta ffmpeg.
function tramosConVoz(ruta, duracion) {
  const log = ejecutar("ffmpeg", ["-hide_banner", "-nostats", "-i", ruta,
    "-af", "silencedetect=noise=-35dB:d=0.3", "-f", "null", "-"]).stderr;
  const final = Math.min(duracion, duracionDe(ruta));
  const tramos = [];
  let desde = 0;
  for (const [, tipo, valor] of log.matchAll(/silence_(start|end): (-?[\d.]+)/g)) {
    const t = Math.max(0, Number(valor));
    if (tipo === "start") { if (t - desde > 0.15) tramos.push([desde, Math.min(t, final)]); desde = final; }
    else desde = t;
  }
  if (final - desde > 0.15) tramos.push([desde, final]);
  return tramos;
}

// Divide una frase larga en partes de tamaño parecido, sin cortar palabras.
function partir(frase) {
  const palabras = frase.trim().split(/\s+/);
  const total = palabras.join(" ").length;
  const meta = total / Math.ceil(total / MAX_LETRAS);
  const partes = [];
  let actual = "";
  for (const p of palabras) {
    const junto = actual ? `${actual} ${p}` : p;
    if (actual && (junto.length > MAX_LETRAS || actual.length >= meta)) { partes.push(actual); actual = p; }
    else actual = junto;
  }
  return partes.concat(actual);
}

// Reparte textos, según su largo, a lo largo de uno o varios tramos de tiempo.
function repartir(textos, tramos) {
  const tiempo = tramos.reduce((s, [a, b]) => s + b - a, 0);
  const letras = textos.reduce((s, t) => s + t.length, 0);
  // Convierte "segundos de habla acumulados" en el segundo real del video.
  const real = (x, esFinal) => {
    for (const [a, b] of tramos) {
      const largo = b - a;
      if (x < largo - 1e-6 || (esFinal && x <= largo + 1e-6)) return a + x;
      x -= largo;
    }
    return tramos.at(-1)[1];
  };
  let usadas = 0;
  return textos.map((texto) => {
    const de = real((tiempo * usadas) / letras, false);
    usadas += texto.length;
    return { texto, de, a: real((tiempo * usadas) / letras, true) };
  });
}

// reel.guion: lista de frases, o de { texto, inicio, fin } con segundos exactos.
function subtitulos(guion, voz, duracion) {
  if (guion === undefined || guion === "") return { lista: [], metodo: "" };
  if (!Array.isArray(guion)) throw new Error("reel.guion debe ser una lista [ ... ].");
  if (!guion.length) return { lista: [], metodo: "" };

  if (guion.every((g) => typeof g === "string" && g.trim())) {
    const tramos = voz ? tramosConVoz(voz, duracion) : [[0.2, duracion - 0.2]];
    if (!tramos.length) throw new Error("No detecté habla en la voz. Usa inicio y fin en reel.guion.");
    if (voz && tramos.length === guion.length) {
      return { lista: guion.flatMap((f, i) => repartir(partir(f), [tramos[i]])), metodo: "una frase por cada tramo de voz" };
    }
    const metodo = voz
      ? `APROXIMADO: detecté ${tramos.length} tramo(s) de voz y hay ${guion.length} frase(s); repartí según su largo`
      : "sin voz: repartidos según su largo";
    return { lista: repartir(guion.flatMap(partir), tramos), metodo };
  }

  let anterior = 0;
  const lista = guion.flatMap((g, i) => {
    const valido = typeof g?.texto === "string" && g.texto.trim() && Number.isFinite(g.inicio) &&
      Number.isFinite(g.fin) && g.inicio >= anterior && g.fin > g.inicio && g.fin <= duracion;
    if (!valido) {
      throw new Error(`reel.guion, elemento ${i + 1}: usa solo frases, o { texto, inicio, fin } en orden, sin encimarse y entre 0 y ${duracion} s.`);
    }
    anterior = g.fin;
    return repartir(partir(g.texto), [[g.inicio, g.fin]]);
  });
  return { lista, metodo: "tiempos escritos en reel.guion" };
}

function prepararAudio(reel, carpeta, temporales, duracion) {
  const musica = rutaAudio(reel, "musica", carpeta);
  const original = rutaAudio(reel, "voz", carpeta);
  let voz = null;
  if (original) {
    voz = path.join(temporales, "voz.wav");
    normalizarVoz(original, voz, duracion);
  }
  return { musica, voz, ...subtitulos(reel.guion, voz, duracion) };
}

// Argumentos de ffmpeg para el audio. La entrada 0 es el video.
function argumentosAudio({ musica, voz }, duracion) {
  if (!musica && !voz) return { entradas: [], salida: ["-an"] };
  const entradas = [];
  const filtros = [];
  const formato = "aresample=48000,aformat=channel_layouts=stereo";
  let n = 0;
  if (musica) {
    entradas.push("-stream_loop", "-1", "-i", musica); // se repite si es corta
    filtros.push(`[${++n}:a]${formato},volume=${voz ? MUSICA_CON_VOZ_DB : MUSICA_DB}dB,atrim=0:${duracion},` +
      `afade=t=out:st=${duracion - FADE}:d=${FADE}[musica]`);
  }
  if (voz) {
    entradas.push("-i", voz);
    filtros.push(`[${++n}:a]${formato},apad,atrim=0:${duracion}${musica ? ",asplit=2[voz][guia]" : "[mezcla]"}`);
  }
  if (musica && voz) {
    // La voz controla un compresor sobre la música: baja mientras habla y luego regresa.
    filtros.push("[musica][guia]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=400[baja]",
      "[baja][voz]amix=inputs=2:duration=first:normalize=0[mezcla]");
  } else if (musica) {
    filtros.push("[musica]anull[mezcla]");
  }
  filtros.push("[mezcla]alimiter=limit=0.84:level=false[audio]");
  return {
    entradas,
    salida: ["-filter_complex", filtros.join(";"), "-map", "0:v", "-map", "[audio]",
      "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", String(duracion)]
  };
}

module.exports = { prepararAudio, argumentosAudio };
