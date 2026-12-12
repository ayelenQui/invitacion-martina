const cover = document.querySelector('#cover');
const envelope = document.querySelector('#envelope');
const openButton = document.querySelector('#open');
const invitation = document.querySelector('#invite');
const title = document.querySelector('#invite-title');
const effects = document.querySelector('#effects');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const cat = document.querySelector('.gatita');
const catDrawing = cat.querySelector('.gatita-dibujo');
const catToggle = document.querySelector('#cat-toggle');
const animation = reducedMotion.matches ? null : import('./flight.js').catch(() => null);
let opening = false;
let nextWalk;
let fromRight = false;
let catPaused = false;

function stopCat() {
  window.clearTimeout(nextWalk);
  cat.classList.remove('is-walking');
}

function scheduleCat(delay = 750) {
  stopCat();
  if (invitation.hidden || document.hidden || reducedMotion.matches || catPaused) return;

  function walk() {
    cat.classList.toggle('from-right', fromRight);
    cat.classList.add('is-walking');
    fromRight = !fromRight;
    nextWalk = window.setTimeout(walk, 18000);
  }

  nextWalk = window.setTimeout(walk, delay);
}

catDrawing.addEventListener('animationend', event => {
  if (event.target === catDrawing) cat.classList.remove('is-walking');
});

catToggle.addEventListener('click', () => {
  catPaused = !catPaused;
  catToggle.setAttribute('aria-pressed', String(catPaused));
  scheduleCat();
});

document.addEventListener('visibilitychange', () => scheduleCat());
reducedMotion.addEventListener('change', () => scheduleCat());

const dress = document.querySelector('.dress-code');
if ('IntersectionObserver' in window) {
  const entranceObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      entranceObserver.unobserve(entry.target);
    }
  }, { threshold: .18 });
  dress.classList.add('look-motion');
  invitation.querySelectorAll('[data-look-in], .photo').forEach(piece => entranceObserver.observe(piece));
}

function fallbackFlight(origin) {
  const symbols = ['♡', '♥', '🦋', '✦'];
  for (let index = 0; index < 24; index++) {
    const particle = document.createElement('span');
    const angle = index * 2.4;
    const reach = 90 + Math.random() * 170;
    particle.className = 'particle';
    const symbol = document.createElement('span');
    symbol.textContent = symbols[index % symbols.length];
    if (symbol.textContent === '🦋') symbol.className = 'flap';
    particle.append(symbol);
    particle.style.cssText = `left:${origin.x}px;top:${origin.y}px;color:${index % 2 ? '#bb5179' : '#d68ba7'};font-size:${16 + Math.random() * 23}px;--dx:${Math.cos(angle) * reach}px;--dy:${Math.sin(angle) * reach - 105}px;--turn:${index % 2 ? 50 : -50}deg;--life:${1450 + Math.random() * 750}ms`;
    particle.addEventListener('animationend', () => particle.remove(), { once: true });
    effects.append(particle);
  }
}

function reveal() {
  cover.hidden = true;
  invitation.hidden = false;
  invitation.classList.add('entering');
  document.documentElement.scrollTop = 0;
  title.focus({ preventScroll: true });
  scheduleCat();
  opening = false;
}

function openInvitation() {
  if (opening || cover.hidden) return;
  opening = true;
  envelope.setAttribute('aria-expanded', 'true');
  openButton.setAttribute('aria-expanded', 'true');
  if (reducedMotion.matches) {
    reveal();
    return;
  }

  const bounds = envelope.getBoundingClientRect();
  const origin = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
  cover.classList.add('is-opening');
  window.setTimeout(async () => {
    let module;
    if (animation) module = await Promise.race([animation, new Promise(resolve => setTimeout(resolve, 180))]);
    if (reducedMotion.matches || !cover.classList.contains('is-opening')) return;
    try {
      if (module) module.fly(effects, origin);
      else fallbackFlight(origin);
    } catch {
      fallbackFlight(origin);
    }
  }, 320);
  window.setTimeout(reveal, 970);
}

envelope.addEventListener('click', openInvitation);
openButton.addEventListener('click', openInvitation);
document.querySelector('#replay').addEventListener('click', () => {
  cover.classList.remove('is-opening');
  invitation.classList.remove('entering');
  invitation.hidden = true;
  stopCat();
  cover.hidden = false;
  envelope.setAttribute('aria-expanded', 'false');
  openButton.setAttribute('aria-expanded', 'false');
  document.documentElement.scrollTop = 0;
  openButton.focus({ preventScroll: true });
});

const photoInput = document.querySelector('#photo-input');
const photoNote = document.querySelector('#photo-note');
const frames = [...document.querySelectorAll('.photo')].map(frame => ({
  image: frame.querySelector('img'),
  button: frame.querySelector('button'),
  previewUrl: null
}));
let selectedFrame;

for (const frame of frames) {
  const { image, button } = frame;
  image.addEventListener('load', () => {
    image.hidden = false;
    button.hidden = true;
    photoNote.hidden = frames.every(item => item.button.hidden);
  }, { once: true });
  image.addEventListener('error', () => image.removeAttribute('src'), { once: true });
  image.src = image.dataset.src;

  button.addEventListener('click', () => {
    selectedFrame = frame;
    photoInput.click();
  });
}

photoInput.addEventListener('change', async () => {
  const file = photoInput.files[0];
  const frame = selectedFrame;
  photoInput.value = '';
  if (!file || !frame) return;

  const url = URL.createObjectURL(file);
  const preview = new Image();
  preview.src = url;
  try {
    await preview.decode();
  } catch {
    URL.revokeObjectURL(url);
    photoNote.textContent = 'No se pudo abrir la foto. Probá con JPG, PNG o WebP.';
    return;
  }

  if (frame.button.hidden) {
    URL.revokeObjectURL(url);
    return;
  }
  const existing = frame.image.parentElement.querySelector('.preview-image');
  if (existing) existing.remove();
  if (frame.previewUrl) URL.revokeObjectURL(frame.previewUrl);
  frame.previewUrl = url;
  preview.className = 'preview-image';
  preview.alt = frame.image.alt;
  frame.image.parentElement.prepend(preview);
  frame.image.parentElement.classList.add('has-preview');
  photoNote.textContent = 'Foto agregada a la vista previa. Para publicarla, guardala en la carpeta fotos.';
});

const trivia = document.querySelector('#trivia-form');
const triviaResult = document.querySelector('#trivia-result');
const correctAnswers = { gata: 'mimichi', artista: 'indio' };

function showSparkles(origin) {
  for (let index = 0; index < 26; index++) {
    const sparkle = document.createElement('span');
    const angle = index * 2.4;
    const distance = 46 + (index % 8) * 12;
    sparkle.className = 'quiz-sparkle';
    sparkle.textContent = index % 3 ? '✦' : '✧';
    sparkle.style.left = `${origin.x}px`;
    sparkle.style.top = `${origin.y}px`;
    sparkle.style.setProperty('--spark-x', `${Math.cos(angle) * distance}px`);
    sparkle.style.setProperty('--spark-y', `${Math.sin(angle) * distance - 27}px`);
    sparkle.style.setProperty('--spark-delay', `${index % 6 * 27}ms`);
    sparkle.addEventListener('animationend', () => sparkle.remove(), { once: true });
    effects.append(sparkle);
  }
}

trivia.addEventListener('change', () => {
  triviaResult.textContent = '';
});

trivia.addEventListener('submit', event => {
  event.preventDefault();
  if (triviaResult.textContent) return;

  const choices = new FormData(trivia);
  const score = Object.entries(correctAnswers)
    .filter(([question, answer]) => choices.get(question) === answer).length;

  if (score === 2) {
    triviaResult.textContent = '¡Dos de dos! Me conocés un montón ✨';
    if (!reducedMotion.matches) {
      const bounds = (event.submitter || triviaResult).getBoundingClientRect();
      showSparkles({ x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 });
    }
    return;
  }

  triviaResult.textContent = score === 1
    ? '¡Acertaste una de dos! ¿Probás de nuevo?'
    : 'Esta vez fueron cero de dos. ¡Probá de nuevo!';
});
