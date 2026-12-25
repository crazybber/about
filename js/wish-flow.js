document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('wish-flow-canvas');
  if (!canvas) return;

  const container = canvas.parentElement;
  const slide = canvas.closest('.slide');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const streams = Array.from({ length: 64 }, (_, i) => ({
    offset: (i - 31.5) * 3.6 + (Math.random() - 0.5) * 12,
    amplitude: 35 + Math.random() * 85,
    frequency: 0.002 + Math.random() * 0.002,
    phase: Math.random() * Math.PI * 2,
    speed: 20 + Math.random() * 35,
    color: i % 5 === 0 ? '159,208,255' : '240,180,41',
    alpha: 0.16 + Math.random() * 0.16,
  }));
  const ambient = Array.from({ length: 110 }, () => ({
    x: Math.random(),
    y: 0.18 + Math.random() * 0.64,
    radius: 0.4 + Math.random() * 1.1,
    speed: 3 + Math.random() * 9,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.1 + Math.random() * 0.3,
  }));

  let width = 0;
  let height = 0;
  let time = 0;
  let last = 0;
  let raf = 0;
  let running = false;
  let visible = slide.classList.contains('current');

  function resize() {
    const rect = slide.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 0.8;
    ctx.setLineDash([1, 2.5]);
  }

  function waveY(x, stream, t) {
    return height * 0.5 + stream.offset
      + Math.sin(x * stream.frequency + stream.phase + t * 0.35) * stream.amplitude
      + Math.sin(x * stream.frequency * 0.55 - t * 0.2 + stream.phase) * 18;
  }

  function drawAmbient(t) {
    ctx.fillStyle = 'rgb(240,210,150)';
    for (const particle of ambient) {
      const x = (particle.x * (width + 40) + t * particle.speed) % (width + 40) - 20;
      const y = particle.y * height + Math.sin(t * 0.25 + particle.phase) * 12;
      ctx.globalAlpha = particle.alpha;
      ctx.beginPath();
      ctx.arc(x, y, particle.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawStream(stream, t) {
    ctx.globalAlpha = 1;
    ctx.strokeStyle = `rgba(${stream.color},${stream.alpha})`;
    ctx.beginPath();
    for (let x = -20; x <= width + 20; x += 16) {
      const y = waveY(x, stream, t);
      if (x === -20) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = `rgb(${stream.color})`;
    const span = width + 180;
    for (let i = 0; i < 80; i++) {
      const x = (i * span / 80 + t * stream.speed + stream.phase * 60) % span - 90;
      const radius = 0.6 + (i % 8 === 0 ? 1.2 : 0.4);
      if (x + radius <= -10 || x - radius >= width + 10) continue;
      const y = waveY(x, stream, t);
      const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.2 + i * 0.7 + stream.phase));
      const edgeFade = Math.min(1, Math.max(0, (x + 90) / 160), Math.max(0, (width + 90 - x) / 160));
      ctx.globalAlpha = (0.3 + twinkle * 0.65) * edgeFade;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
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
    ctx.clearRect(0, 0, width, height);
    for (const stream of streams) drawStream(stream, time);
    drawAmbient(time);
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

  if (!window.wsInstance && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      update();
    }, { rootMargin: '200px' });
    observer.observe(slide);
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
