document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('about-network-canvas');
  if (!canvas) return;

  const container = canvas.parentElement;
  const slide = canvas.closest('.slide');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const nodes = Array.from({ length: 42 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    phase: Math.random() * Math.PI * 2,
    speed: 0.08 + Math.random() * 0.1,
    radius: 0.7 + Math.random() * 1.1,
    warm: i % 8 === 0,
  }));
  const pulses = Array.from({ length: 7 }, () => ({ progress: 0, a: 0, b: 1, speed: 0.5, warm: false }));
  const positions = nodes.map(() => ({ x: 0, y: 0, fade: 0 }));

  let width = 0;
  let height = 0;
  let time = 0;
  let last = 0;
  let raf = 0;
  let running = false;
  let visible = slide.classList.contains('current');

  function updatePositions(t) {
    nodes.forEach((node, i) => {
      const point = positions[i];
      point.x = node.x * width + Math.sin(t * node.speed + node.phase) * 13;
      point.y = node.y * height + Math.cos(t * node.speed * 0.8 + node.phase) * 9;
      point.fade = edgeFade(point.x, point.y);
    });
  }

  function maxDistance() {
    return Math.min(175, Math.max(95, width * 0.13));
  }

  function edgeFade(x, y) {
    const distance = Math.hypot(x - width * 0.5, y - height * 0.48);
    return 0.25 + 0.75 * Math.min(1, distance / (Math.min(width, height) * 0.42));
  }

  function distanceSquared(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return dx * dx + dy * dy;
  }

  function pulsePairs() {
    const pairs = [];
    const limitSquared = (maxDistance() * 1.25) ** 2;
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        if (distanceSquared(positions[i], positions[j]) < limitSquared) pairs.push([i, j]);
      }
    }
    return pairs;
  }

  function resetPulse(pulse, pairs = pulsePairs()) {
    const pair = pairs.length ? pairs[Math.floor(Math.random() * pairs.length)] : [0, 1];
    pulse.a = pair[0];
    pulse.b = pair[1];
    pulse.progress = 0;
    pulse.speed = 0.3 + Math.random() * 0.45;
    pulse.warm = Math.random() < 0.28;
  }

  function resize() {
    const rect = slide.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!width || !height) return;
    updatePositions(time);
    const pairs = pulsePairs();
    pulses.forEach(pulse => resetPulse(pulse, pairs));
  }

  function drawLinks() {
    const limit = maxDistance();
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const a = positions[i];
        const b = positions[j];
        const squared = distanceSquared(a, b);
        if (squared >= limit * limit) continue;
        const distance = Math.sqrt(squared);
        const fade = Math.min(a.fade, b.fade);
        ctx.strokeStyle = `rgba(100,190,225,${(1 - distance / limit) * 0.28 * fade})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }

  function drawNodes(t) {
    nodes.forEach((node, i) => {
      const point = positions[i];
      const alpha = (0.42 + 0.22 * Math.sin(t * 0.6 + node.phase)) * point.fade;
      ctx.fillStyle = node.warm ? `rgba(240,180,65,${alpha})` : `rgba(125,215,240,${alpha})`;
      ctx.beginPath();
      ctx.arc(point.x, point.y, node.radius, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawPulses(delta) {
    const limitSquared = (maxDistance() * 1.7) ** 2;
    for (const pulse of pulses) {
      const a = positions[pulse.a];
      const b = positions[pulse.b];
      if (!a || !b || distanceSquared(a, b) > limitSquared) {
        resetPulse(pulse);
        continue;
      }
      pulse.progress += delta * pulse.speed;
      if (pulse.progress >= 1) {
        resetPulse(pulse);
        continue;
      }
      const x = a.x + (b.x - a.x) * pulse.progress;
      const y = a.y + (b.y - a.y) * pulse.progress;
      const tailProgress = Math.max(0, pulse.progress - 0.16);
      const tailX = a.x + (b.x - a.x) * tailProgress;
      const tailY = a.y + (b.y - a.y) * tailProgress;
      const alpha = Math.sin(pulse.progress * Math.PI) * edgeFade(x, y);
      const color = pulse.warm ? '240,180,65' : '115,220,245';
      const gradient = ctx.createLinearGradient(tailX, tailY, x, y);
      gradient.addColorStop(0, `rgba(${color},0)`);
      gradient.addColorStop(1, `rgba(${color},${alpha * 0.75})`);
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 1.3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.fillStyle = `rgba(${color},${alpha * 0.85})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(${color},${alpha * 0.1})`;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (now - last < 25) return;

    const delta = Math.min((now - last) / 1000, 0.1);
    last = now;
    time += delta;
    updatePositions(time);
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    drawLinks();
    drawPulses(delta);
    drawNodes(time);
  }

  function start() {
    if (running || motion.matches || !visible || document.hidden) return;
    resize();
    container.classList.add('is-animated');
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    container.classList.remove('is-animated');
    ctx.clearRect(0, 0, width, height);
  }

  function update() {
    if (motion.matches || !visible || document.hidden) stop();
    else start();
  }

  document.addEventListener('visibilitychange', update);
  motion.addEventListener('change', update);

  const slideIndex = window.wsInstance
    ? window.wsInstance.slides.findIndex(item => item.el === slide) + 1
    : Array.from(document.querySelectorAll('#webslides > section.slide')).indexOf(slide) + 1;
  document.getElementById('webslides').addEventListener('ws:slide-change', event => {
    visible = event.detail.currentSlide === slideIndex;
    update();
  });

  if ('ResizeObserver' in window) {
    new ResizeObserver(resize).observe(slide);
  } else {
    window.addEventListener('resize', resize);
  }

  update();
}, false);
