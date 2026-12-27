import { addScratchCover } from './scratch.js';

const musicEntry = document.querySelector('#music-entry');
const entryStart = document.querySelector('#entry-start');
const cover = document.querySelector('#cover');
const envelope = document.querySelector('#envelope');
const satinBow = envelope.querySelector('.satin-bow');
const bowImage = satinBow?.querySelector('img');
const bowCanvas = satinBow?.querySelector('canvas');
const openButton = document.querySelector('#open');
const invitation = document.querySelector('#invite');
const title = document.querySelector('#invite-title');
const effects = document.querySelector('#effects');
const openingWhite = document.querySelector('#opening-white');
const inviteAudio = document.querySelector('#invite-audio');
const musicToggle = document.querySelector('#music-toggle');
const memoriesVideo = document.querySelector('#recuerdos-video');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const animation = reducedMotion.matches ? null : import('./flight.js').catch(() => null);
let opening = false;
let musicPausedByGuest = false;

function playMusic() {
  if (!musicPausedByGuest && inviteAudio.paused) {
    try {
      inviteAudio.play()?.catch(() => {});
    } catch {
      // Audio access is independent of opening the invitation.
    }
  }
}

function updateMusicButton() {
  const playing = !inviteAudio.paused && !inviteAudio.ended;
  musicToggle.classList.toggle('is-playing', playing);
  musicToggle.textContent = playing ? 'Pausar música' : 'Activar música';
}

inviteAudio.addEventListener('playing', updateMusicButton);
inviteAudio.addEventListener('pause', updateMusicButton);
inviteAudio.addEventListener('ended', updateMusicButton);

musicToggle.addEventListener('click', () => {
  musicPausedByGuest = !inviteAudio.paused;
  if (musicPausedByGuest) inviteAudio.pause();
  else playMusic();
});

cover.addEventListener('click', () => {
  if (!inviteAudio.ended) playMusic();
});

updateMusicButton();

entryStart.addEventListener('click', () => {
  playMusic();
  musicEntry.hidden = true;
  cover.hidden = false;
  musicToggle.hidden = false;
  document.querySelector('#cover-title').focus({ preventScroll: true });
});

if ('IntersectionObserver' in window) {
  const entranceObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      entranceObserver.unobserve(entry.target);
    }
  }, { threshold: .18 });
  invitation.querySelectorAll('.photo').forEach(piece => entranceObserver.observe(piece));

  const videoObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    videoObserver.disconnect();
    if (!reducedMotion.matches && memoriesVideo.paused && memoriesVideo.currentTime === 0) {
      memoriesVideo.play().catch(() => {});
    }
  }, { threshold: .5 });
  videoObserver.observe(memoriesVideo);
}

const ribbonSource = [
  [261, 141, 292, 144],
  [264, 187, 340, 181],
  [278, 252, 411, 252],
  [313, 335, 460, 336],
  [348, 407, 497, 405],
  [395, 476, 520, 455]
];

const ribbonPoses = [
  ribbonSource,
  [[261, 146, 294, 139], [294, 182, 321, 140], [351, 223, 394, 154], [419, 248, 451, 176], [474, 268, 510, 193], [545, 268, 568, 209]],
  [[257, 146, 275, 118], [299, 174, 315, 115], [355, 201, 379, 127], [418, 229, 443, 150], [490, 250, 507, 174], [540, 231, 556, 169]],
  [[294, 174, 310, 145], [336, 198, 351, 153], [389, 228, 413, 169], [456, 251, 475, 187], [511, 241, 531, 178], [545, 214, 563, 154]],
  [[305, 237, 338, 263], [342, 274, 382, 281], [376, 315, 440, 316], [392, 390, 450, 384], [406, 467, 457, 454], [427, 522, 469, 500]],
  [[362, 524, 405, 535], [367, 553, 414, 557], [385, 576, 440, 570], [415, 601, 471, 582], [451, 623, 502, 603], [496, 650, 533, 628]]
];

function smoothPart(value, start, end) {
  const x = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return x * x * (3 - 2 * x);
}

function drawSatinStrip(ctx, image, sections) {
  // Map two textured triangles per cross section so the folds in the photo bend with the cloth.
  function patch(s, d) {
    const [x0, y0, x1, y1, x2, y2] = s;
    const [u0, v0, u1, v1, u2, v2] = d;
    const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    const a = ((u1 - u0) * (y2 - y0) - (u2 - u0) * (y1 - y0)) / det;
    const b = ((v1 - v0) * (y2 - y0) - (v2 - v0) * (y1 - y0)) / det;
    const c = ((u2 - u0) * (x1 - x0) - (u1 - u0) * (x2 - x0)) / det;
    const e = ((v2 - v0) * (x1 - x0) - (v1 - v0) * (x2 - x0)) / det;
    const mx = (u0 + u1 + u2) / 3;
    const my = (v0 + v1 + v2) / 3;
    ctx.save();
    ctx.beginPath();
    [[u0, v0], [u1, v1], [u2, v2]].forEach(([u, v], index) => {
      // Slight overlap prevents antialiasing seams between adjoining triangles.
      const length = Math.hypot(u - mx, v - my) || 1;
      const x = u + .7 * (u - mx) / length;
      const y = v + .7 * (v - my) / length;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.clip();
    ctx.transform(a, b, c, e, u0 - a * x0 - c * y0, v0 - b * x0 - e * y0);
    ctx.drawImage(image, 0, 0);
    ctx.restore();
  }

  for (let index = 1; index < ribbonSource.length; index++) {
    const corners = (rows, left) => {
      const upper = rows[index - 1];
      const lower = rows[index];
      return left ? [...upper, ...lower.slice(0, 2)] : [...upper.slice(2), ...lower];
    };
    patch(corners(ribbonSource, true), corners(sections, true));
    patch(corners(ribbonSource, false), corners(sections, false));
  }
}

function animateSatinBow(duration) {
  const image = bowImage;
  const canvas = bowCanvas;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const leftTail = new Path2D('M 248 129 L 257 154 L 252 484 L -5 484 L -5 397 Q 74 230 158 179 Z');
  const leftLoop = new Path2D('M 0 -4 H 260 V 132 L 160 180 L 136 207 H 0 Z');
  const rightLoop = new Path2D('M 258 -4 H 527 V 214 H 390 L 349 173 L 267 150 Z');
  const knot = new Path2D('M 230 101 Q 252 88 283 102 L 284 151 Q 256 161 231 145 Z');
  const times = [0, .21, .48, .64, .82, 1];

  function piece(mask, scale, rotation, opacity, x = 0) {
    if (opacity <= 0) return;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(260 + x, 126);
    ctx.rotate(rotation);
    ctx.scale(scale, .48 + scale * .52);
    ctx.translate(-260, -126);
    ctx.clip(mask);
    ctx.drawImage(image, 0, 0);
    ctx.restore();
  }

  function stars(sections, t) {
    const colors = ['#ffeebd', '#fff9f9', '#d94984', '#f4b866'];
    for (let i = 0; i < 11; i++) {
      const age = (t - .61 - i * .021) / .19;
      if (age <= 0 || age >= 1) continue;
      const [x, y, right, bottom] = sections[3 + i % 3];
      const angle = i * 2.4;
      const radius = (i % 3 === 0 ? 17 : 10) * Math.sin(Math.PI * age);
      ctx.save();
      ctx.globalAlpha = Math.sin(Math.PI * age);
      ctx.translate((x + right) / 2 + Math.cos(angle) * (24 + 65 * age), (y + bottom) / 2 + Math.sin(angle) * (24 + 58 * age) - 24);
      ctx.rotate(angle / 4);
      ctx.fillStyle = colors[i % colors.length];
      ctx.strokeStyle = '#a55970';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let point = 0; point < 8; point++) {
        const turn = point * Math.PI / 4;
        const tip = point % 2 ? radius * .24 : radius;
        ctx.lineTo(Math.cos(turn) * tip, Math.sin(turn) * tip);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function draw(elapsed) {
    const t = Math.min(1, elapsed / duration);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (t === 1 || reducedMotion.matches) return false;

    ctx.translate(60, 20);
    const phase = times.findIndex(time => time > t);
    const amount = smoothPart(t, times[phase - 1], times[phase]);
    const sections = ribbonPoses[phase - 1].map((row, index) =>
      row.map((value, coordinate) => value + (ribbonPoses[phase][index][coordinate] - value) * amount)
    );
    const slack = smoothPart(t, .13, .61);
    const pull = smoothPart(t, .06, .56);
    const knotLoose = smoothPart(t, .33, .65);

    piece(leftTail, 1 - slack * .91, -.44 * slack, 1 - smoothPart(t, .47, .65), 14 * slack);
    ctx.globalAlpha = 1 - smoothPart(t, .91, 1);
    drawSatinStrip(ctx, image, sections);
    ctx.globalAlpha = 1;
    piece(leftLoop, 1 - slack * .97, -.15 * slack, 1 - smoothPart(t, .52, .65), 8 * slack);
    piece(rightLoop, 1 - pull * .97, .26 * pull, 1 - smoothPart(t, .47, .61), 14 * pull);
    piece(knot, 1 - knotLoose * .46, .30 * knotLoose, 1 - knotLoose, 22 * knotLoose);
    stars(sections, t);

    // The real bow stays visible at rest and blends into the deforming fabric as it starts moving.
    ctx.globalAlpha = 1 - smoothPart(t, 0, .07);
    ctx.drawImage(image, 0, 0);
    ctx.globalAlpha = 1;
    return true;
  }

  const start = performance.now();
  function frame(now) {
    if (cover.hidden || !cover.classList.contains('is-untying')) return;
    try {
      if (!draw(now - start)) return;
      satinBow.classList.add('is-silk-playing');
      window.requestAnimationFrame(frame);
    } catch {
      satinBow.classList.remove('is-silk-playing');
    }
  }
  window.requestAnimationFrame(frame);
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
  opening = false;
}

function openInvitation() {
  if (opening || cover.hidden) return;
  opening = true;
  if (!inviteAudio.ended) playMusic();
  envelope.setAttribute('aria-expanded', 'true');
  openButton.setAttribute('aria-expanded', 'true');
  if (reducedMotion.matches) {
    reveal();
    return;
  }

  const canDrawBow = Boolean(bowCanvas && bowImage?.naturalWidth && typeof Path2D === 'function');
  const untieDuration = canDrawBow ? 4400 : 650;
  cover.classList.add('is-untying');
  window.setTimeout(() => { cover.classList.add('is-opening'); }, untieDuration);
  window.setTimeout(async () => {
    let module;
    if (animation) module = await Promise.race([animation, new Promise(resolve => setTimeout(resolve, 180))]);
    if (reducedMotion.matches || !cover.classList.contains('is-opening')) return;
    const bounds = envelope.getBoundingClientRect();
    const origin = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
    try {
      if (module) module.fly(effects, origin);
      else fallbackFlight(origin);
    } catch {
      fallbackFlight(origin);
    }
  }, untieDuration + 980);
  window.setTimeout(() => { openingWhite.hidden = false; }, untieDuration + 1410);
  window.setTimeout(reveal, untieDuration + 1890);
  window.setTimeout(() => { openingWhite.hidden = true; }, untieDuration + 2650);

  // Schedule the reveal before attempting the optional canvas effect.
  if (canDrawBow) {
    try {
      animateSatinBow(untieDuration);
    } catch {
      satinBow.classList.remove('is-silk-playing');
    }
  }
}

envelope.addEventListener('click', openInvitation);
openButton.addEventListener('click', openInvitation);
document.querySelector('#replay').addEventListener('click', () => {
  memoriesVideo.pause();
  memoriesVideo.currentTime = 0;
  cover.classList.remove('is-untying', 'is-opening');
  satinBow?.classList.remove('is-silk-playing');
  openingWhite.hidden = true;
  invitation.classList.remove('entering');
  invitation.hidden = true;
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
    addScratchCover(image);
    photoNote.hidden = frames.every(item => item.button.hidden);
  }, { once: true });
  image.addEventListener('error', () => {
    const fallback = image.dataset.fallback;
    if (fallback && image.getAttribute('src') !== fallback) {
      image.src = fallback;
    } else {
      image.removeAttribute('src');
    }
  });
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
  addScratchCover(preview);
  photoNote.textContent = 'Foto agregada a la vista previa. Para publicarla, guardala en la carpeta fotos.';
});

const rsvpYes = document.querySelector('#rsvp-yes');
const rsvpStatus = document.querySelector('#rsvp-status');
const rsvpWhatsApp = document.querySelector('#rsvp-whatsapp');
const phone = rsvpYes.dataset.whatsapp.replace(/[^0-9]/g, '');

function celebrateAction(button) {
  if (reducedMotion.matches) return;
  const bounds = button.getBoundingClientRect();
  const originX = bounds.left + bounds.width / 2;
  const originY = bounds.top + bounds.height / 2;
  for (let index = 0; index < 18; index++) {
    const heart = document.createElement('span');
    const angle = index * 2.4;
    const reach = 40 + (index % 7) * 13;
    heart.className = 'action-heart';
    heart.textContent = index % 3 ? '♥' : '♡';
    heart.style.left = `${originX}px`;
    heart.style.top = `${originY}px`;
    heart.style.setProperty('--spark-x', `${Math.cos(angle) * reach}px`);
    heart.style.setProperty('--spark-y', `${Math.sin(angle) * reach * .65 - 55}px`);
    heart.style.setProperty('--spark-delay', `${index % 5 * 32}ms`);
    heart.addEventListener('animationend', () => heart.remove(), { once: true });
    effects.append(heart);
  }
}

document.querySelector('#save-date').addEventListener('click', event => {
  celebrateAction(event.currentTarget);
});

if (phone.length >= 8 && phone.length <= 15 && phone[0] !== '0') {
  const message = encodeURIComponent('¡Hola! Confirmo mi asistencia a los 15 de Martina.');
  rsvpWhatsApp.href = `https://wa.me/${phone}?text=${message}`;
}

rsvpYes.addEventListener('click', () => {
  celebrateAction(rsvpYes);
  if (rsvpYes.getAttribute('aria-controls') === 'pool-rsvp-form') return;
  if (rsvpWhatsApp.hasAttribute('href')) {
    rsvpWhatsApp.hidden = false;
    rsvpStatus.textContent = '¡Qué alegría! Confirmá tu asistencia por WhatsApp.';
  } else {
    rsvpStatus.textContent = '¡Qué alegría! El contacto para confirmar se anunciará pronto.';
  }
});
