// Pinta la página con los datos de config.js. No necesitas editar este archivo.
(() => {
  const N = window.NEGOCIO;
  const $ = (id) => document.getElementById(id);
  const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

  const crear = (etiqueta, texto, clase) => {
    const el = document.createElement(etiqueta);
    if (texto) el.textContent = texto;
    if (clase) el.className = clase;
    return el;
  };

  const minutos = (hhmm) => {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
  };

  const hora = (hhmm) => {
    const [h, m] = hhmm.split(":").map(Number);
    return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "a.m." : "p.m."}`;
  };

  // Día y minuto actuales en la zona del negocio, no en la del visitante.
  const ahora = () => {
    const partes = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", {
        timeZone: N.zonaHoraria, weekday: "short",
        hour: "2-digit", minute: "2-digit", hourCycle: "h23"
      }).formatToParts(new Date()).map((p) => [p.type, p.value])
    );
    return {
      dia: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(partes.weekday),
      min: Number(partes.hour) * 60 + Number(partes.minute)
    };
  };

  // Textos generales
  document.title = `${N.nombre} | ${N.ciudad}`;
  document.querySelector('meta[name="description"]').content = N.descripcion;
  document.querySelectorAll("[data-texto]").forEach((el) => {
    el.textContent = N[el.dataset.texto];
  });
  $("anio").textContent = new Date().getFullYear();

  // Título: una palabra grande por renglón (las cortas se unen a la siguiente)
  // y tamaño ajustado para que la más ancha llene el espacio.
  const titulo = $("nombre");
  const renglones = [];
  let pendiente = "";
  N.nombre.trim().split(/\s+/).forEach((palabra, i, todas) => {
    pendiente = `${pendiente} ${palabra}`.trim();
    if (palabra.length > 3 || i === todas.length - 1) {
      renglones.push(crear("span", pendiente));
      pendiente = "";
    }
  });
  titulo.replaceChildren(...renglones.flatMap((r) => [r, " "]));
  const ajustarTitulo = () => {
    titulo.style.fontSize = "100px";
    const masAncho = Math.max(...renglones.map((r) => r.offsetWidth));
    titulo.style.fontSize = `${Math.min(176, (100 * titulo.clientWidth * 0.97) / masAncho)}px`;
  };
  ajustarTitulo();
  document.fonts.ready.then(ajustarTitulo);
  window.addEventListener("resize", ajustarTitulo);

  // WhatsApp
  const urlWhatsapp = `https://wa.me/${N.whatsapp}?text=${encodeURIComponent(N.mensajeWhatsapp)}`;
  document.querySelectorAll("[data-whatsapp]").forEach((a) => { a.href = urlWhatsapp; });

  // Servicios
  const pesos = new Intl.NumberFormat("es-MX", {
    style: "currency", currency: N.moneda, maximumFractionDigits: 0
  });
  N.servicios.forEach((s) => {
    const li = crear("li");
    const renglon = crear("div", "", "renglon");
    const puntos = crear("span", "", "puntos");
    puntos.setAttribute("aria-hidden", "true");
    renglon.append(crear("h3", s.nombre), puntos, crear("span", pesos.format(s.precio), "precio"));
    li.append(renglon, crear("p", s.detalle));
    $("lista-servicios").append(li);
  });

  // Horario (de lunes a domingo)
  const hoy = ahora();
  [1, 2, 3, 4, 5, 6, 0].forEach((d) => {
    const tr = crear("tr", "", d === hoy.dia ? "hoy" : "");
    const th = crear("th", DIAS[d]);
    th.scope = "row";
    const turnos = N.horario[d] || [];
    const texto = turnos.length
      ? turnos.map(([a, c]) => `${hora(a)} – ${hora(c)}`).join(" y ")
      : "Cerrado";
    tr.append(th, crear("td", texto));
    $("tabla-horario").append(tr);
  });

  // Indicador de abierto o cerrado
  const pintarEstado = () => {
    const { dia, min } = ahora();
    const turno = (N.horario[dia] || []).find(([a, c]) => min >= minutos(a) && min < minutos(c));
    const estado = $("estado");
    estado.querySelector("strong").textContent = turno ? "Abierto" : "Cerrado";
    estado.querySelector("span").textContent = turno ? `hasta las ${hora(turno[1])}` : "por ahora";
    estado.classList.toggle("abierto", Boolean(turno));
    estado.hidden = false;
  };
  pintarEstado();
  setInterval(pintarEstado, 60000);

  // El botón flotante aparece cuando el de la portada ya no se ve
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entrada]) => {
      $("flotante").classList.toggle("oculto", entrada.isIntersecting);
    }).observe($("boton-hero"));
  }

  // Galería
  N.galeria.forEach((foto) => {
    const img = crear("img");
    img.loading = "lazy";
    img.decoding = "async";
    img.width = 800;
    img.height = 800;
    img.alt = foto.alt;
    img.src = foto.src;
    $("lista-galeria").append(img);
  });
  if (!N.galeria.length) $("galeria").hidden = true;

  // Mapa
  const lugar = encodeURIComponent(N.mapa);
  $("mapa").src = `https://www.google.com/maps?q=${lugar}&hl=es&output=embed`;
  $("como-llegar").href = `https://www.google.com/maps/dir/?api=1&destination=${lugar}`;

  // Instagram
  if (N.instagram) {
    $("enlace-instagram").href = `https://www.instagram.com/${N.instagram}/`;
    // Si no cabe en un renglón, que se corte después de un punto o guion bajo
    $("enlace-instagram").replaceChildren(
      ...`@${N.instagram}`.split(/(?<=[._])/).flatMap((parte) => [parte, crear("wbr")])
    );
  } else {
    $("instagram").hidden = true;
  }
})();
