const avatars = [
  ['rosa', 'Gatita blanca con moño rosa'],
  ['lila', 'Gatita atigrada con moño lila'],
  ['miel', 'Gatito naranja con gorra amarilla'],
  ['menta', 'Gatito blanco y negro con gorra verde'],
  ['celeste', 'Gatito gris con gorra celeste'],
  ['blanco', 'Gatita tricolor con moño durazno'],
];

const rsvp = document.querySelector('.rsvp');
const openForm = document.querySelector('#rsvp-yes');
const whatsapp = document.querySelector('#rsvp-whatsapp');
const section = document.createElement('section');
section.className = 'rsvp-pool';
section.setAttribute('aria-labelledby', 'rsvp-pool-title');
section.innerHTML = `
  <h3 id="rsvp-pool-title">La pileta de los confirmados</h3>
  <p class="rsvp-pool-count" role="status">Cargando confirmaciones…</p>
  <div class="rsvp-pool-water">
    <figure class="rsvp-pool-host">
      <img src="./recortes/martina-pileta.webp" width="480" height="480"
           alt="Gatita con anteojos de sol de corazón y flotador rosa" decoding="async" loading="lazy">
      <figcaption>Martina <span aria-hidden="true">✦</span></figcaption>
    </figure>
    <p class="rsvp-pool-empty" hidden>¡Martina ya está en la pileta! Sumate con tu gatito.</p>
    <ul aria-label="Personas que confirmaron"></ul>
  </div>
`;
rsvp.after(section);

const form = document.createElement('form');
form.id = 'pool-rsvp-form';
form.className = 'rsvp-pool-form';
form.hidden = true;
form.innerHTML = `
  <label for="pool-guest-name">Tu nombre o apodo</label>
  <input id="pool-guest-name" name="name" required maxlength="32" autocomplete="given-name" placeholder="Ej. Aye">
  <fieldset>
    <legend>Elegí tu gatito</legend>
    <div class="rsvp-cat-choices">
      ${avatars.map(([id, description]) => `
        <label class="rsvp-cat-choice rsvp-cat-${id}">
          <input type="radio" name="avatar" value="${id}" aria-label="${description}" required>
          <span class="rsvp-cat-chip" aria-hidden="true"></span>
        </label>`).join('')}
    </div>
  </fieldset>
  <p class="rsvp-pool-note">Tu nombre o apodo y tu gatito se van a ver en la pileta para quienes tengan el enlace.</p>
  <button class="primary" type="submit">Confirmar y sumarme</button>
  <p class="rsvp-pool-feedback" role="status"></p>
`;
openForm.after(form);

const storageKey = 'martina-asistencia-2027';
let registration;
try {
  registration = JSON.parse(localStorage.getItem(storageKey)) || {};
} catch {
  registration = {};
}
if (!registration.id) {
  registration = { id: crypto.randomUUID() };
  try { localStorage.setItem(storageKey, JSON.stringify(registration)); } catch {}
}
if (registration.name) {
  form.elements.name.value = registration.name;
  form.elements.avatar.value = registration.avatar;
  openForm.textContent = 'Editar mi confirmación';
}

const count = section.querySelector('.rsvp-pool-count');
const empty = section.querySelector('.rsvp-pool-empty');
const list = section.querySelector('ul');
const submit = form.querySelector('[type=submit]');
const feedback = form.querySelector('.rsvp-pool-feedback');
let refreshVersion = 0;
let submitting = false;
let confirmed = false;
let visible = false;

async function request(options = {}) {
  const response = await fetch('/api/asistencia', { ...options, cache: 'no-store', signal: AbortSignal.timeout(10000) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'La lista de la pileta no está disponible en este momento.');
  return data;
}

function render({ count: total, guests }) {
  count.textContent = total === 1 ? '1 persona confirmada' : `${total} personas confirmadas`;
  empty.hidden = total !== 0;
  list.replaceChildren(...guests.map(guest => {
    const [id, description] = avatars.find(([id]) => id === guest.avatar) ?? avatars[0];
    const item = document.createElement('li');
    const cat = document.createElement('span');
    cat.className = `rsvp-cat-chip rsvp-cat-${id}`;
    cat.setAttribute('role', 'img');
    cat.setAttribute('aria-label', description);
    const name = document.createElement('span');
    name.textContent = guest.name;
    item.append(cat, name);
    return item;
  }));
}

async function refresh() {
  if (submitting) return;
  const version = ++refreshVersion;
  try {
    const data = await request();
    if (submitting || version !== refreshVersion) return;
    render(data);
    confirmed = true;
  } catch {
    if (!confirmed && version === refreshVersion) {
      count.textContent = 'La lista de la pileta no está disponible en este momento.';
    }
  }
}

openForm.setAttribute('aria-controls', form.id);
openForm.setAttribute('aria-expanded', 'false');
openForm.addEventListener('click', () => {
  form.hidden = false;
  openForm.setAttribute('aria-expanded', 'true');
  form.elements.name.focus();
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submitting) return;
  submitting = true;
  submit.disabled = true;
  feedback.textContent = 'Guardando…';
  const guest = { id: registration.id, name: form.elements.name.value, avatar: form.elements.avatar.value };

  try {
    const { guest: saved } = await request({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(guest),
    });
    registration = { id: registration.id, ...saved };
    try { localStorage.setItem(storageKey, JSON.stringify(registration)); } catch {}
    form.elements.name.value = saved.name;
    openForm.textContent = 'Editar mi confirmación';
    feedback.textContent = `¡Listo, ${saved.name}! Ya estás en la pileta.`;
    if (whatsapp) whatsapp.hidden = true;
  } catch (error) {
    feedback.textContent = error.message || 'No se pudo confirmar. Probá de nuevo.';
    if (whatsapp?.hasAttribute('href')) whatsapp.hidden = false;
  } finally {
    submitting = false;
    submit.disabled = false;
  }
  refresh();
});

if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) refresh();
  }).observe(section);
} else {
  visible = true;
  refresh();
}
setInterval(() => {
  if (visible && !document.hidden) refresh();
}, 30000);
