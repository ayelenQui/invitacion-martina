// Completá estos datos cuando tengas la hora y el lugar confirmados.
const fiesta = {
  hora: '',       // Formato de 24 horas, por ejemplo '13:30'.
  lugar: '',      // Nombre del salón, quinta o casa.
  direccion: '',  // Dirección completa, con localidad.
  mapa: ''        // Enlace HTTPS de Google Maps. Si queda vacío se usa la dirección.
};

const fecha = '2027-01-17';
const zona = 'America/Argentina/Buenos_Aires';
const hora = /^([01]\d|2[0-3]):[0-5]\d$/.test(fiesta.hora) ? fiesta.hora : '';
const inicio = new Date(`${fecha}T${hora || '00:00'}:00-03:00`);
const zonaFecha = new Intl.DateTimeFormat('sv-SE', { timeZone: zona });
const reloj = document.querySelector('#countdown');
const tituloReloj = document.querySelector('#countdown-title');
const unidades = [...reloj.querySelectorAll('span[data-count]')];

if (hora) document.querySelector('#event-time').textContent = `${hora} h`;
if (fiesta.lugar || fiesta.direccion) {
  document.querySelector('#event-place').textContent = fiesta.lugar || fiesta.direccion;
}
if (fiesta.lugar && fiesta.direccion) {
  const direccion = document.querySelector('#event-address');
  direccion.textContent = fiesta.direccion;
  direccion.hidden = false;
}
const mapa = document.querySelector('#event-map');
const busqueda = [fiesta.lugar, fiesta.direccion].filter(Boolean).join(', ');
if (fiesta.mapa.startsWith('https://') || fiesta.direccion) {
  mapa.href = fiesta.mapa.startsWith('https://')
    ? fiesta.mapa
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(busqueda)}`;
  mapa.hidden = false;
}

function actualizarContador() {
  const ahora = new Date();
  const segundos = Math.ceil((inicio.getTime() - ahora.getTime()) / 1000);
  if (segundos <= 0) {
    tituloReloj.textContent = zonaFecha.format(ahora) === fecha ? '¡Hoy es la fiesta!' : 'La fecha de la fiesta ya pasó';
    reloj.hidden = true;
    return false;
  }

  const valores = [
    Math.floor(segundos / 86400),
    Math.floor(segundos / 3600) % 24,
    Math.floor(segundos / 60) % 60,
    segundos % 60
  ];
  unidades.forEach((unidad, indice) => {
    const valor = String(valores[indice]).padStart(2, '0');
    if (unidad.textContent !== valor) unidad.textContent = valor;
  });
  return true;
}

if (actualizarContador()) {
  const intervalo = setInterval(() => {
    if (!actualizarContador()) clearInterval(intervalo);
  }, 1000);
}

function fechaIcs(date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function textoIcs(texto) {
  return texto.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[;,]/g, '\\$&');
}

function plegarLinea(linea) {
  const encoder = new TextEncoder();
  const fragmentos = [];
  let fragmento = '';
  let bytes = 0;
  for (const letra of linea) {
    const largo = encoder.encode(letra).length;
    if (bytes + largo > 75) {
      fragmentos.push(fragmento);
      fragmento = ' ';
      bytes = 1;
    }
    fragmento += letra;
    bytes += largo;
  }
  fragmentos.push(fragmento);
  return fragmentos.join('\r\n');
}

const calendario = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'PRODID:-//Los 15 de Martina//Invitacion//ES',
  'CALSCALE:GREGORIAN',
  'BEGIN:VEVENT',
  'UID:martina-xv-20270117@invitacion.local',
  'DTSTAMP:20261211T000000Z',
  ...(hora ? [`DTSTART:${fechaIcs(inicio)}`] : ['DTSTART;VALUE=DATE:20270117', 'DTEND;VALUE=DATE:20270118']),
  'SUMMARY:Los 15 de Martina',
  'DESCRIPTION:Domingo de pileta. Elegante sport de día. Traé ropa para la pileta.',
  ...(busqueda ? [`LOCATION:${textoIcs(busqueda)}`] : []),
  'END:VEVENT',
  'END:VCALENDAR'
].map(plegarLinea).join('\r\n') + '\r\n';

document.querySelector('#save-date').href = URL.createObjectURL(
  new Blob([calendario], { type: 'text/calendar;charset=utf-8' })
);
