export function addScratchCover(photo) {
  const frame = photo.parentElement;
  if (!frame.hasAttribute('data-scratch') || frame.dataset.uncovered || frame.querySelector('.scratch-cover')) return;

  const cover = document.createElement('div');
  cover.className = 'scratch-cover';
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = 280;
  canvas.height = 320;
  cover.append(canvas);

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'scratch-reveal';
  button.textContent = 'Descubrir foto';
  button.setAttribute('aria-label', `Descubrir foto sorpresa: ${photo.alt}`);
  cover.append(button);

  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return;
  const { width, height } = canvas;
  const metal = context.createLinearGradient(0, 0, width, height);
  metal.addColorStop(0, '#f8bfd2');
  metal.addColorStop(.37, '#fce5ec');
  metal.addColorStop(.65, '#e5a5bf');
  metal.addColorStop(1, '#f8d3e1');
  context.fillStyle = metal;
  context.fillRect(0, 0, width, height);
  context.fillStyle = '#fff7fa';
  for (let index = 0; index < 230; index++) {
    context.fillRect((index * 83) % width, (index * 137) % height, 2, 2);
  }
  context.textAlign = 'center';
  context.fillStyle = '#772448';
  context.font = '28px Georgia';
  context.fillText('✧', width / 2, height / 2 - 30);
  context.font = 'bold 40px Georgia';
  context.fillText('Raspame', width / 2, height / 2 + 14);
  context.globalCompositeOperation = 'destination-out';
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.lineWidth = 52;

  frame.append(cover);
  photo.setAttribute('aria-hidden', 'true');

  let pointer;
  let previous;

  function uncover() {
    frame.dataset.uncovered = 'true';
    frame.querySelectorAll('img').forEach(image => image.removeAttribute('aria-hidden'));
    if (document.activeElement === button) {
      photo.tabIndex = -1;
      photo.focus({ preventScroll: true });
    }
    const initial = document.createElement('span');
    initial.className = 'scratch-initial';
    initial.setAttribute('aria-hidden', 'true');
    initial.textContent = 'M';
    cover.replaceWith(initial);
  }

  function scratch(event) {
    const point = {
      x: event.offsetX * width / canvas.clientWidth,
      y: event.offsetY * height / canvas.clientHeight
    };
    context.beginPath();
    if (previous) {
      context.moveTo(previous.x, previous.y);
      context.lineTo(point.x, point.y);
      context.stroke();
    } else {
      context.arc(point.x, point.y, context.lineWidth / 2, 0, 2 * Math.PI);
      context.fill();
    }
    previous = point;
  }

  canvas.addEventListener('pointerdown', event => {
    if (pointer !== undefined || event.button !== 0) return;
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
    scratch(event);
  });
  canvas.addEventListener('pointermove', event => {
    if (pointer === event.pointerId) scratch(event);
  });

  function finishStroke(event) {
    if (pointer !== event.pointerId) return;
    pointer = undefined;
    previous = undefined;
    const pixels = context.getImageData(0, 0, width, height).data;
    let samples = 0;
    let cleared = 0;
    for (let y = 8; y < height; y += 12) {
      for (let x = 8; x < width; x += 12) {
        samples++;
        if (pixels[(y * width + x) * 4 + 3] < 32) cleared++;
      }
    }
    if (cleared / samples >= .58) uncover();
  }

  canvas.addEventListener('pointerup', finishStroke);
  canvas.addEventListener('pointercancel', finishStroke);
  canvas.addEventListener('lostpointercapture', finishStroke);
  button.addEventListener('click', uncover);
}
