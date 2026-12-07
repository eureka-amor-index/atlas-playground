(() => {
  const canvas = document.getElementById('particle-field');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const countLabel = document.getElementById('particle-count');
  const pointerLabel = document.getElementById('pointer-state');
  const density = document.getElementById('density');
  const densityValue = document.getElementById('density-value');
  const burstButton = document.getElementById('burst-button');
  const forceButtons = [...document.querySelectorAll('[data-force]')];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0, height = 0, dpr = 1, particles = [], force = 'attract';
  const pointer = { x: -9999, y: -9999, active: false };
  const rand = (min, max) => Math.random() * (max - min) + min;

  function makeParticle(x = rand(0, width), y = rand(0, height), burst = false) {
    const angle = rand(0, Math.PI * 2), speed = burst ? rand(1, 4.5) : rand(.08, .55);
    return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r: rand(.8, 2.1), phase: rand(0, 6.28), hue: rand(0, 1) };
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width; height = rect.height;
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const target = Number(density.value);
    while (particles.length < target) particles.push(makeParticle());
    particles.length = target;
  }
  function burst(x = width / 2, y = height / 2) {
    for (let i = 0; i < 38; i++) particles.push(makeParticle(x, y, true));
    const max = Number(density.value) + 150;
    if (particles.length > max) particles.splice(0, particles.length - max);
    updateCount();
  }
  function updateCount() { countLabel.textContent = String(particles.length).padStart(3, '0') + ' PARTICLES'; }
  function frame() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(9,13,22,.22)';
    ctx.fillRect(0, 0, width, height);
    const radius = 115;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.phase += .012;
      if (force !== 'drift' && pointer.active) {
        const dx = pointer.x - p.x, dy = pointer.y - p.y, dist = Math.hypot(dx, dy) || 1;
        if (dist < radius) {
          const strength = (1 - dist / radius) * (force === 'attract' ? .026 : -.035);
          p.vx += dx / dist * strength; p.vy += dy / dist * strength;
        }
      }
      p.vx += Math.sin(p.phase) * .0015; p.vy += Math.cos(p.phase * .8) * .0015;
      p.vx *= .994; p.vy *= .994;
      const speed = Math.hypot(p.vx, p.vy), maxSpeed = 2.8;
      if (speed > maxSpeed) { p.vx = p.vx / speed * maxSpeed; p.vy = p.vy / speed * maxSpeed; }
      p.x += p.vx; p.y += p.vy;
      if (p.x < -5) p.x = width + 5; if (p.x > width + 5) p.x = -5;
      if (p.y < -5) p.y = height + 5; if (p.y > height + 5) p.y = -5;
      const alpha = .42 + Math.sin(p.phase) * .2;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.hue > .82 ? 'rgba(168,154,255,' + alpha + ')' : p.hue > .55 ? 'rgba(125,228,225,' + alpha + ')' : 'rgba(199,243,107,' + alpha + ')';
      ctx.fill();
      if (pointer.active) {
        const dx = pointer.x - p.x, dy = pointer.y - p.y, dist = Math.hypot(dx, dy);
        if (dist < 75 && i % 3 === 0) {
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(pointer.x, pointer.y);
          ctx.strokeStyle = 'rgba(168,154,255,' + ((1 - dist / 75) * .15) + ')'; ctx.lineWidth = .7; ctx.stroke();
        }
      }
    }
    if (!reduceMotion) requestAnimationFrame(frame);
  }
  canvas.addEventListener('pointermove', e => {
    const rect = canvas.getBoundingClientRect(); pointer.x = e.clientX - rect.left; pointer.y = e.clientY - rect.top; pointer.active = true;
    pointerLabel.textContent = force === 'drift' ? 'DRIFTING' : 'FIELD INTERACTION';
  });
  canvas.addEventListener('pointerleave', () => { pointer.active = false; pointerLabel.textContent = 'AWAITING INPUT'; });
  canvas.addEventListener('pointerdown', e => {
    const rect = canvas.getBoundingClientRect(); burst(e.clientX - rect.left, e.clientY - rect.top);
  });
  forceButtons.forEach(button => button.addEventListener('click', () => {
    force = button.dataset.force;
    forceButtons.forEach(b => { const active = b === button; b.classList.toggle('active', active); b.setAttribute('aria-pressed', String(active)); });
    pointerLabel.textContent = force === 'drift' ? 'DRIFTING' : 'FIELD INTERACTION';
  }));
  density.addEventListener('input', () => {
    const value = Number(density.value); densityValue.textContent = String(value).padStart(3, '0');
    if (particles.length > value) particles.length = value;
    while (particles.length < value) particles.push(makeParticle());
    updateCount();
  });
  burstButton.addEventListener('click', () => burst());
  window.addEventListener('resize', resize);
  resize(); updateCount();
  ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, width, height);
  if (reduceMotion) frame(); else requestAnimationFrame(frame);
})();