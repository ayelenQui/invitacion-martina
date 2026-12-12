// Completá estos datos cuando tengas la hora y el lugar confirmados.
const fiesta = {
  hora: '13:00',
  horaFin: '19:00',
  lugar: 'Quinta en Zona Oeste',
  direccion: 'Hilario de Almeira 1584, Rafael Castillo, Buenos Aires, Argentina',
  mapa: ''  // Enlace directo opcional. Si queda vacío, se genera a partir de la dirección.
};

const fecha = '2027-01-17';
const zona = 'America/Argentina/Buenos_Aires';
const formatoHora = /^([01]\d|2[0-3]):[0-5]\d$/;
const hora = formatoHora.test(fiesta.hora) ? fiesta.hora : '';
const horaFin = hora && formatoHora.test(fiesta.horaFin) && fiesta.horaFin > hora ? fiesta.horaFin : '';
const inicio = new Date(`${fecha}T${hora || '00:00'}:00-03:00`);
const fin = horaFin ? new Date(`${fecha}T${horaFin}:00-03:00`) : null;
const zonaFecha = new Intl.DateTimeFormat('sv-SE', { timeZone: zona });
const reloj = document.querySelector('#countdown');
const tituloReloj = document.querySelector('#countdown-title');
const unidades = [...reloj.querySelectorAll('span[data-count]')];

if (hora) {
  const mostrarHora = valor => valor.replace(/:00$/, '');
  document.querySelector('#event-time').textContent = horaFin
    ? `De ${mostrarHora(hora)} a ${mostrarHora(horaFin)} h`
    : `${mostrarHora(hora)} h`;
}
if (fiesta.lugar || fiesta.direccion) {
  document.querySelector('#event-place').textContent = fiesta.lugar || fiesta.direccion;
}
if (fiesta.lugar && fiesta.direccion) {
  const direccion = document.querySelector('#event-address');
  direccion.textContent = fiesta.direccion;
  direccion.hidden = false;
}
const mapa = document.querySelector('#event-map');
const transporte = document.querySelector('#event-transit');
if (fiesta.direccion) {
  const indicaciones = new URL('https://www.google.com/maps/dir/');
  indicaciones.search = new URLSearchParams({ api: '1', destination: fiesta.direccion });
  mapa.href = indicaciones.href;
  indicaciones.searchParams.set('travelmode', 'transit');
  transporte.href = indicaciones.href;
  transporte.hidden = false;
}
if (fiesta.mapa.startsWith('https://')) mapa.href = fiesta.mapa;
mapa.hidden = !mapa.hasAttribute('href');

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
  ...(fin ? [`DTEND:${fechaIcs(fin)}`] : []),
  'SUMMARY:Los 15 de Martina',
  'DESCRIPTION:Domingo de pileta. Elegante sport de día. Traé ropa para la pileta.',
  ...(destino ? [`LOCATION:${textoIcs(destino)}`] : []),
  'END:VEVENT',
  'END:VCALENDAR'
].map(plegarLinea).join('\r\n') + '\r\n';

document.querySelector('#save-date').href = URL.createObjectURL(
  new Blob([calendario], { type: 'text/calendar;charset=utf-8' })
);
