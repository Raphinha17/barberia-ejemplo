// Datos del negocio. Para reutilizar la landing, edita este archivo
// cambia las fotos de la carpeta img/ y corre: node build.js
// OJO: todo lo de abajo es de EJEMPLO.
window.NEGOCIO = {
  nombre: "Barbería El Naranjo",
  eslogan: "Cortes con estilo en el corazón de Montemorelos",
  ciudad: "Montemorelos, N.L.",
  descripcion: "Barbería en Montemorelos: cortes, barba y más. Agenda tu cita por WhatsApp.",

  // Para la vista previa al compartir el enlace (las usa build.js).
  // url: dirección pública completa, p. ej. "https://usuario.github.io/repositorio/".
  // imagenCompartir: ruta a un .jpg o .png de 1200 x 630 px, p. ej. "img/compartir.jpg".
  url: "https://raphinha17.github.io/barberia-ejemplo/",
  imagenCompartir: "img/compartir.jpg",

  // Solo dígitos, con lada de país (52) + 10 dígitos. Cambia este número falso.
  whatsapp: "528260000000",
  mensajeWhatsapp: "¡Hola! Quiero agendar una cita.",

  // Usuario sin @. Déjalo vacío ("") para ocultar la sección.
  instagram: "tu_barberia_ejemplo",

  moneda: "MXN",
  servicios: [
    { nombre: "Corte clásico", detalle: "Tijera o máquina, con lavado", precio: 150 },
    { nombre: "Fade o degradado", detalle: "Bajo, medio o alto", precio: 180 },
    { nombre: "Arreglo de barba", detalle: "Perfilado con toalla caliente", precio: 120 },
    { nombre: "Corte + barba", detalle: "El paquete completo", precio: 250 },
    { nombre: "Corte infantil", detalle: "Hasta 12 años", precio: 130 },
    { nombre: "Delineado de ceja", detalle: "Con navaja", precio: 50 }
  ],

  // Reel (node reels/render.js). servicios: 3 nombres escritos igual que arriba.
  // cierre: frase grande final. aviso: letrero fijo arriba; "" para quitarlo.
  reel: {
    servicios: ["Corte clásico", "Fade o degradado", "Corte + barba"],
    cierre: "Aparta tu lugar",
    aviso: "Negocio de ejemplo",

    // Opcionales. Rutas relativas a este archivo; "" = sin ese audio.
    // Usa solo audio que tengas derecho a publicar.
    // La carpeta audio/ no se sube al repositorio (ver .gitignore).
    musica: "audio/musica.mp3",
    voz: "",    // p. ej. "audio/voz.wav" (máximo 15 s)
    // Subtítulos; [] = sin subtítulos. Dos formas (no las mezcles):
    //   ["Primera frase.", "Segunda frase."]  -> se acomodan solos según la voz
    //   [{ texto: "Primera frase.", inicio: 0.5, fin: 3.2 }]  -> segundos exactos
    guion: []
  },

  // Un renglón por día: 0 = domingo ... 6 = sábado.
  // Cada turno es ["apertura", "cierre"] en formato de 24 horas, sin pasar de medianoche.
  // Para horario partido pon dos turnos. Día cerrado: [].
  zonaHoraria: "America/Monterrey",
  horario: {
    1: [["10:00", "20:00"]],
    2: [["10:00", "20:00"]],
    3: [["10:00", "20:00"]],
    4: [["10:00", "20:00"]],
    5: [["10:00", "21:00"]],
    6: [["09:00", "19:00"]],
    0: []
  },

  direccion: "Centro, 67500 Montemorelos, N.L.",
  // Lo que se busca en Google Maps: dirección, nombre del local o "latitud,longitud".
  mapa: "Plaza Principal, Montemorelos, Nuevo León",

  // Usa fotos .webp o .jpg de máximo 1200 px y menos de 150 KB.
  // Si las cambias, actualiza también CREDITOS.md.
  galeria: [
    { src: "img/foto-1.webp", alt: "Sillón de barbero rojo con crema junto a una cómoda de madera" },
    { src: "img/foto-2.webp", alt: "Corte de cerca: una máquina hace el degradado mientras una mano sostiene el cabello" },
    { src: "img/foto-3.webp", alt: "Sillón de barbero negro con detalles cromados sobre piso de madera" },
    { src: "img/foto-4.webp", alt: "Tijeras de corte, tijeras de entresacar y navaja sobre una barra de madera" },
    { src: "img/foto-5.webp", alt: "Brocha y tazón metálicos junto a dos navajas sobre una toalla oscura" },
    { src: "img/foto-6.webp", alt: "Manos de barbero trabajando un corte con peine y máquina" }
  ]
};
