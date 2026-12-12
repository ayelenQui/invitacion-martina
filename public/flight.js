import * as THREE from 'three';

const colors = ['#b43267', '#eb7fab', '#c44781', '#f8a6c5', '#98619d', '#dcb2c9'];

function makeTexture(kind, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(14, 12, 100, 112);
  gradient.addColorStop(0, '#fff0f3');
  gradient.addColorStop(.47, color);
  gradient.addColorStop(1, '#8f2f66');
  ctx.fillStyle = gradient;
  ctx.strokeStyle = '#7f315f';
  ctx.lineWidth = 3;

  ctx.beginPath();
  if (kind === 'heart') {
    ctx.moveTo(64, 109);
    ctx.bezierCurveTo(52, 99, 13, 75, 13, 48);
    ctx.bezierCurveTo(13, 19, 46, 12, 64, 37);
    ctx.bezierCurveTo(82, 12, 115, 19, 115, 48);
    ctx.bezierCurveTo(115, 75, 76, 99, 64, 109);
  } else if (kind === 'star') {
    for (let point = 0; point < 10; point++) {
      const angle = Math.PI * (point / 5 - .5);
      const radius = point % 2 === 0 ? 56 : 25;
      ctx.lineTo(64 + Math.cos(angle) * radius, 64 + Math.sin(angle) * radius);
    }
  } else {
    ctx.moveTo(124, 60);
    ctx.bezierCurveTo(96, 19, 29, 5, 11, 15);
    ctx.bezierCurveTo(0, 28, 30, 78, 61, 78);
    ctx.bezierCurveTo(23, 89, 41, 113, 65, 114);
    ctx.bezierCurveTo(93, 114, 111, 85, 124, 73);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (kind === 'wing') {
    ctx.beginPath();
    ctx.strokeStyle = '#fff8fbac';
    ctx.moveTo(118, 66);
    ctx.quadraticCurveTo(49, 30, 17, 23);
    ctx.moveTo(118, 68);
    ctx.quadraticCurveTo(71, 91, 49, 97);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function fly(container, origin) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) throw new Error('WebGL2 no está disponible');
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
  renderer.setSize(width, height, false);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-width / 2, width / 2, height / 2, -height / 2, 1, 1000);
  camera.position.z = 250;
  const geometry = new THREE.PlaneGeometry(1, 1);
  const textures = colors.map(color => ({
    wing: makeTexture('wing', color),
    heart: makeTexture('heart', color)
  }));
  const star = makeTexture('star', '#ee85b4');
  const particles = Array.from({ length: 30 }, (_, index) => {
    const type = ['wing', 'heart', 'wing', 'star'][index % 4];
    const butterfly = type === 'wing';
    const group = new THREE.Group();
    const texture = textures[index % colors.length];
    const material = new THREE.MeshBasicMaterial({
      map: type === 'star' ? star : texture[type],
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false
    });

    const shape = new THREE.Mesh(geometry, material);
    group.add(shape);
    let left;
    let right;
    if (butterfly) {
      left = new THREE.Group();
      right = new THREE.Group();
      shape.position.x = -.5;
      left.add(shape);
      const mirrored = new THREE.Mesh(geometry, material);
      mirrored.position.x = .5;
      mirrored.scale.x = -1;
      right.add(mirrored);
      group.add(left, right);
    }

    scene.add(group);
    const angle = index * 2.4;
    const reach = Math.min(width * .69, 340) * (.32 + Math.random() * .68);
    return {
      group, material, left, right,
      delay: Math.random() * .23,
      life: 1.55 + Math.random() * .95,
      dx: Math.cos(angle) * reach,
      dy: Math.sin(angle) * reach * .5 + 135 + Math.random() * 125,
      scale: butterfly ? 17 + Math.random() * 22 : 14 + Math.random() * 22,
      rotation: (Math.random() - .5) * 2,
      phase: Math.random() * 7
    };
  });

  container.append(renderer.domElement);
  const start = performance.now();
  const x = origin.x - width / 2;
  const y = height / 2 - origin.y;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  function draw(now) {
    const elapsed = (now - start) / 1000;
    if (elapsed > 2.78 || motion.matches) {
      renderer.domElement.remove();
      particles.forEach(({ material }) => material.dispose());
      textures.forEach(({ wing, heart }) => { wing.dispose(); heart.dispose(); });
      star.dispose();
      geometry.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      return;
    }
    for (const particle of particles) {
      const { group, material, left, right, delay, life, dx, dy, scale, rotation, phase } = particle;
      const progress = THREE.MathUtils.clamp((elapsed - delay) / life, 0, 1);
      const spread = 1 - Math.pow(1 - progress, 2);
      group.position.set(x + dx * spread + Math.sin(progress * 9 + phase) * progress * 25, y + dy * spread - 44 * progress ** 3, 0);
      group.scale.setScalar(scale * (.24 + spread * .76));
      group.rotation.z = rotation * spread + Math.sin(progress * 6 + phase) * .18;
      material.opacity = Math.min(progress * 10, (1 - progress) * 4, 1);
      if (left && right) {
        const flap = Math.sin(elapsed * 25 + phase) * 1.14;
        left.rotation.y = flap;
        right.rotation.y = -flap;
      }
    }
    renderer.render(scene, camera);
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
