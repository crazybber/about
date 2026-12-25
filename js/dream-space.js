document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('dream-space-canvas');
  if (!canvas) return;

  const container = canvas.parentElement;
  const slide = canvas.closest('.slide');
  const nebula = slide.querySelector('.cosmos-nebula');
  let keyOffset = 0;
  for (const part of slide.querySelectorAll('.type-writer')) {
    const characters = document.createDocumentFragment();
    for (const character of part.textContent) {
      if (character === ' ') {
        characters.appendChild(document.createTextNode(character));
      } else {
        const key = document.createElement('span');
        key.className = 'type-character';
        key.style.setProperty('--reveal-delay', `${900 + keyOffset * 100}ms`);
        key.textContent = character;
        characters.appendChild(key);
      }
      keyOffset++;
    }
    part.replaceChildren(characters);
  }
  slide.querySelector('.type-cursor').style.setProperty('--reveal-delay', `${900 + keyOffset * 100}ms`);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const particleLayer = document.createElement('canvas');
  const dots = 'filter' in ctx ? particleLayer.getContext('2d') : null;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const stars = [];
  const layers = [
    { count: 210, minRadius: 0.25, maxRadius: 0.65, speed: 0.35, alpha: 0.32, depth: 0.6 },
    { count: 80, minRadius: 0.55, maxRadius: 1.25, speed: 2, alpha: 0.62, depth: 5 },
    { count: 30, minRadius: 1.1, maxRadius: 2.2, speed: 5, alpha: 0.9, depth: 12 },
  ];

  for (const layer of layers) {
    for (let i = 0; i < layer.count; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random(),
        radius: layer.minRadius + Math.random() * (layer.maxRadius - layer.minRadius),
        speed: layer.speed * (0.7 + Math.random() * 0.6),
        alpha: layer.alpha * (0.65 + Math.random() * 0.35),
        depth: layer.depth,
        phase: Math.random() * Math.PI * 2,
        twinkle: 0.35 + Math.random() * 0.8,
        warm: Math.random() < 0.1,
        offset: 0,
      });
    }
  }

  const nebulaParticles = Array.from({ length: 90 }, () => ({
    angle: Math.random() * Math.PI * 2,
    distance: 0.25 + Math.random() * 0.75,
    phase: Math.random(),
    size: 0.5 + Math.random() * 1.7,
  }));
  const planetFeatures = Array.from({ length: 14 }, () => ({
    angle: Math.random() * Math.PI * 2,
    latitude: (Math.random() - 0.5) * 1.4,
    size: 0.05 + Math.random() * 0.12,
  }));
  const ringParticles = Array.from({ length: 90 }, () => ({
    angle: Math.random() * Math.PI * 2,
    distance: 1.65 + Math.random() * 0.65,
    size: 0.35 + Math.random() * 0.8,
    alpha: 0.2 + Math.random() * 0.45,
  }));
  const creationParticles = Array.from({ length: 65 }, () => ({
    angle: Math.random() * Math.PI * 2,
    distance: 0.2 + Math.random() * 0.8,
    phase: Math.random(),
    size: 0.4 + Math.random() * 1.4,
    warm: Math.random() > 0.3,
  }));
  let creationSprite = null;
  let creationRequested = false;
  let creationFadeStart = null;
  const creationImage = new Image();
  creationImage.addEventListener('load', () => {
    const sprite = document.createElement('canvas');
    sprite.width = creationImage.naturalWidth;
    sprite.height = creationImage.naturalHeight;
    const spriteContext = sprite.getContext('2d');
    spriteContext.drawImage(creationImage, 0, 0);
    spriteContext.globalCompositeOperation = 'destination-in';
    const mask = spriteContext.createRadialGradient(
      sprite.width * 0.5, sprite.height * 0.48, sprite.width * 0.12,
      sprite.width * 0.5, sprite.height * 0.5, sprite.width * 0.5,
    );
    mask.addColorStop(0, 'rgba(0,0,0,1)');
    mask.addColorStop(0.58, 'rgba(0,0,0,1)');
    mask.addColorStop(1, 'rgba(0,0,0,0)');
    spriteContext.fillStyle = mask;
    spriteContext.fillRect(0, 0, sprite.width, sprite.height);
    creationSprite = sprite;
    creationFadeStart = time;
  });
  creationImage.addEventListener('error', () => {
    if (creationImage.src.endsWith('.webp')) creationImage.src = 'img/creation-nebula.png';
  });

  function ensureCreationSprite() {
    if (creationRequested) return;
    creationRequested = true;
    creationImage.src = 'img/creation-nebula.webp';
  }

  const parallax = { x: 0, y: 0, targetX: 0, targetY: 0 };
  let width = 0;
  let height = 0;
  let dpr = 1;
  let time = 0;
  let last = 0;
  let raf = 0;
  let running = false;
  let visible = slide.classList.contains('current');
  let entrancePending = visible;
  let entranceStart = 0;
  let ringAngle = 0;
  let meteor = null;
  let nextMeteor = 5;

  function resize() {
    const rect = slide.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Blur each group once, using a pixel-aligned tile padded for the largest dot.
  function drawParticleLayer(cx, cy, radius, paint) {
    if (!dots) {
      paint(ctx);
      return;
    }
    const half = Math.ceil((radius + 5) * dpr);
    const size = half * 2;
    const left = Math.round(cx * dpr) - half;
    const top = Math.round(cy * dpr) - half;
    if (particleLayer.width < size || particleLayer.height < size) {
      particleLayer.width = size;
      particleLayer.height = size;
    }
    dots.resetTransform();
    dots.clearRect(0, 0, size, size);
    dots.setTransform(dpr, 0, 0, dpr, -left, -top);
    dots.globalCompositeOperation = ctx.globalCompositeOperation;
    paint(dots);
    ctx.drawImage(particleLayer, 0, 0, size, size, left / dpr, top / dpr, size / dpr, size / dpr);
  }

  function drawRedNebula(t, age) {
    ctx.save();
    ctx.filter = 'blur(2px)';
    const cx = width * 0.13 + parallax.x * 1.5;
    const cy = height * 0.77 + parallax.y * 1.5;
    const maxRadius = Math.min(width, height) * 0.17;
    const pulse = (t % 20) / 20;
    const enter = Math.max(0, 1 - age / 0.7);
    const fadeIn = Math.min(1, age / 0.45);
    const glowRadius = maxRadius * (0.65 + pulse * 0.45);
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowRadius);
    glow.addColorStop(0, `rgba(185,40,60,${(0.24 * (1 - pulse) + 0.1 * enter) * fadeIn})`);
    glow.addColorStop(0.55, 'rgba(125,22,48,0.08)');
    glow.addColorStop(1, 'rgba(50,5,20,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - glowRadius, cy - glowRadius, glowRadius * 2, glowRadius * 2);

    drawParticleLayer(cx, cy, maxRadius, layer => {
      const rotation = Math.sin(t * 0.04) * 0.12;
      for (const particle of nebulaParticles) {
        const cycle = (t / 18 + particle.phase) % 1;
        const distance = cycle * maxRadius * particle.distance;
        const angle = particle.angle + rotation;
        const x = cx + Math.cos(angle) * distance;
        const y = cy + Math.sin(angle) * distance * 0.62;
        const alpha = Math.sin(cycle * Math.PI) * 0.28 * (1 - particle.distance * 0.35) * fadeIn * (1 + enter * 0.35);
        layer.fillStyle = `rgba(185,48,68,${alpha})`;
        layer.beginPath();
        layer.arc(x, y, particle.size * (0.6 + cycle), 0, Math.PI * 2);
        layer.fill();
      }
    });

    ctx.strokeStyle = `rgba(145,35,55,${((1 - pulse) * 0.1 + enter * 0.08) * fadeIn})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, maxRadius * pulse, maxRadius * pulse * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawCreationNebula(t, age) {
    const cx = width * 0.27 + parallax.x;
    const cy = height * 0.29 + parallax.y;
    const cloudWidth = Math.min(width, height) * 0.34;
    const pulse = (t % 16) / 16;
    const enter = Math.max(0, 1 - age / 0.75);
    const fadeIn = Math.min(1, age / 0.5);
    const burstX = cx;
    const burstY = cy - cloudWidth * 0.08;

    ctx.save();
    ctx.filter = 'blur(2.2px)';
    const glow = ctx.createRadialGradient(burstX, burstY, 0, burstX, burstY, cloudWidth * (0.6 + pulse * 0.2));
    glow.addColorStop(0, `rgba(220,150,90,${(0.025 * (1 - pulse) + 0.025 * enter) * fadeIn})`);
    glow.addColorStop(0.45, 'rgba(105,85,90,0.025)');
    glow.addColorStop(1, 'rgba(40,50,70,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(burstX - cloudWidth, burstY - cloudWidth, cloudWidth * 2, cloudWidth * 2);

    if (creationSprite) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const creationFade = creationFadeStart === null ? 0 : Math.min(1, (t - creationFadeStart) / 0.6);
      ctx.globalAlpha = 0.1 * creationFade * fadeIn;
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(t * 0.04) * 0.04);
      const scale = 1 + Math.sin(t * 0.12) * 0.025;
      ctx.scale(scale, scale);
      ctx.drawImage(creationSprite, -cloudWidth / 2, -cloudWidth / 2, cloudWidth, cloudWidth);
      ctx.restore();
    }

    ctx.globalCompositeOperation = 'lighter';
    drawParticleLayer(burstX, burstY, cloudWidth * 0.65, layer => {
      for (const particle of creationParticles) {
        const cycle = (t / 14 + particle.phase) % 1;
        const distance = cycle * cloudWidth * 0.65 * particle.distance;
        const x = burstX + Math.cos(particle.angle) * distance;
        const y = burstY + Math.sin(particle.angle) * distance * 0.75;
        const alpha = Math.sin(cycle * Math.PI) * 0.04 * fadeIn * (1 + enter * 0.5);
        layer.fillStyle = particle.warm ? `rgba(230,165,100,${alpha})` : `rgba(150,200,220,${alpha})`;
        layer.beginPath();
        layer.arc(x, y, particle.size, 0, Math.PI * 2);
        layer.fill();
      }
    });
    ctx.strokeStyle = `rgba(220,155,95,${((1 - pulse) * 0.05 + enter * 0.05) * fadeIn})`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(burstX, burstY, cloudWidth * pulse * 0.55, cloudWidth * pulse * 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(240,205,150,${(0.35 + enter * 0.3) * fadeIn})`;
    ctx.beginPath();
    ctx.arc(burstX, burstY, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPlanetRing(cx, cy, radius, front) {
    const tilt = -0.35;
    drawParticleLayer(cx, cy, radius * 2.3, layer => {
      for (const particle of ringParticles) {
        const angle = particle.angle + ringAngle;
        if ((Math.sin(angle) > 0) !== front) continue;
        const orbitX = Math.cos(angle) * radius * particle.distance;
        const orbitY = Math.sin(angle) * radius * particle.distance * 0.4;
        const x = cx + orbitX * Math.cos(tilt) - orbitY * Math.sin(tilt);
        const y = cy + orbitX * Math.sin(tilt) + orbitY * Math.cos(tilt);
        layer.fillStyle = `rgba(240,190,85,${particle.alpha * (front ? 0.85 : 0.5)})`;
        layer.beginPath();
        layer.arc(x, y, particle.size, 0, Math.PI * 2);
        layer.fill();
      }
    });
  }

  function drawPlanet(t, age) {
    ctx.save();
    ctx.filter = 'blur(2.2px)';
    const cx = width * 0.84 + parallax.x * 2;
    const cy = height * 0.58 + parallax.y * 2;
    const radius = Math.max(16, Math.min(32, Math.min(width, height) * 0.033));
    const halo = ctx.createRadialGradient(cx, cy, radius * 0.6, cx, cy, radius * 1.7);
    halo.addColorStop(0, 'rgba(120,35,45,0.03)');
    halo.addColorStop(1, 'rgba(80,15,30,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(cx - radius * 1.7, cy - radius * 1.7, radius * 3.4, radius * 3.4);

    ctx.filter = 'blur(0.8px)';
    ctx.strokeStyle = 'rgba(240,190,85,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, radius * 2, radius * 0.65, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    drawPlanetRing(cx, cy, radius, false);
    ctx.filter = 'blur(2.2px)';

    const body = ctx.createRadialGradient(cx - radius * 0.35, cy - radius * 0.35, radius * 0.1, cx, cy, radius);
    body.addColorStop(0, 'rgba(95,35,43,0.25)');
    body.addColorStop(0.55, 'rgba(45,16,25,0.35)');
    body.addColorStop(1, 'rgba(9,7,13,0.65)');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    for (let i = 0; i < 6; i++) {
      const shift = Math.sin(t * 0.12 + i) * radius * 0.2;
      ctx.strokeStyle = `rgba(135,45,52,${0.025 + i * 0.004})`;
      ctx.lineWidth = radius * 0.14;
      ctx.beginPath();
      ctx.ellipse(cx + shift, cy + (i - 2.5) * radius * 0.3, radius * 0.9, radius * 0.17, -0.2, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const feature of planetFeatures) {
      const angle = feature.angle + t * 0.12;
      const facing = Math.max(0, Math.cos(angle));
      const x = cx + Math.sin(angle) * radius * 0.72;
      const y = cy + feature.latitude * radius * 0.65;
      ctx.fillStyle = `rgba(150,55,60,${facing * 0.05})`;
      ctx.beginPath();
      ctx.ellipse(x, y, radius * feature.size * facing, radius * feature.size, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(155,60,65,0.05)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.filter = 'blur(0.8px)';
    drawPlanetRing(cx, cy, radius, true);
    if (age < 0.6) {
      const glintAngle = ringAngle * 2.4;
      ctx.strokeStyle = `rgba(255,215,130,${0.35 * (1 - age / 0.6)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, radius * 2, radius * 0.65, -0.35, glintAngle, glintAngle + 0.55);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStars(t, warp) {
    for (const star of stars) {
      const x = (star.x * (width + 40) + star.offset) % (width + 40) - 20 + parallax.x * star.depth;
      const y = star.y * height + Math.sin(t * 0.08 + star.phase) * 3 + parallax.y * star.depth;
      const alpha = star.alpha * (0.55 + 0.45 * Math.sin(t * star.twinkle + star.phase));
      ctx.fillStyle = star.warm ? `rgba(240,220,170,${alpha})` : `rgba(205,229,255,${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, star.radius, 0, Math.PI * 2);
      ctx.fill();

      if (warp > 1.03 && star.radius > 1.15) {
        ctx.strokeStyle = `rgba(205,229,255,${alpha * 0.3 * (warp - 1)})`;
        ctx.lineWidth = star.radius * 0.45;
        ctx.beginPath();
        ctx.moveTo(x - star.speed * warp * 0.12, y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }

      if (star.radius > 1.5) {
        ctx.strokeStyle = `rgba(205,229,255,${alpha * 0.28})`;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(x - star.radius * 2.4, y);
        ctx.lineTo(x + star.radius * 2.4, y);
        ctx.moveTo(x, y - star.radius * 2.4);
        ctx.lineTo(x, y + star.radius * 2.4);
        ctx.stroke();
      }
    }
  }

  function drawMeteor(t) {
    if (!meteor && t >= nextMeteor) {
      meteor = {
        start: t,
        x: width * (0.15 + Math.random() * 0.65),
        y: height * (0.08 + Math.random() * 0.3),
        life: 1.1 + Math.random() * 0.4,
      };
    }
    if (!meteor) return;

    const progress = (t - meteor.start) / meteor.life;
    if (progress >= 1) {
      meteor = null;
      nextMeteor = t + 8 + Math.random() * 7;
      return;
    }

    const x = meteor.x + progress * 330;
    const y = meteor.y + progress * 165;
    const alpha = Math.sin(progress * Math.PI) * 0.75;
    const gradient = ctx.createLinearGradient(x - 120, y - 60, x, y);
    gradient.addColorStop(0, 'rgba(159,208,255,0)');
    gradient.addColorStop(0.7, `rgba(205,229,255,${alpha * 0.45})`);
    gradient.addColorStop(1, `rgba(240,220,170,${alpha})`);
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 120, y - 60);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (now - last < 25) return;

    const delta = Math.min((now - last) / 1000, 0.1);
    last = now;
    time += delta;
    const age = Math.max(0, time - entranceStart);
    const warpProgress = Math.min(1, age / 0.45);
    const warp = 1 + 2.2 * Math.pow(1 - warpProgress, 2);
    const ringBoost = Math.max(0, 1 - age / 0.7);
    ringAngle += delta * (0.04 + 0.18 * ringBoost * ringBoost);
    for (const star of stars) star.offset += star.speed * delta * warp;
    parallax.x += (parallax.targetX - parallax.x) * 0.04;
    parallax.y += (parallax.targetY - parallax.y) * 0.04;
    nebula.style.setProperty('--nebula-x', `${parallax.x * -4}px`);
    nebula.style.setProperty('--nebula-y', `${parallax.y * -3}px`);

    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    drawRedNebula(time, age);
    drawCreationNebula(time, age);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = Math.min(1, age / 0.5);
    drawPlanet(time, age);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'lighter';
    drawStars(time, warp);
    drawMeteor(time);
  }

  function start() {
    if (running || motion.matches || !visible || document.hidden) return;
    resize();
    ensureCreationSprite();
    if (entrancePending) {
      entranceStart = time;
      entrancePending = false;
    }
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

  slide.addEventListener('pointermove', event => {
    if (!finePointer.matches) return;
    const rect = slide.getBoundingClientRect();
    parallax.targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    parallax.targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
  });
  slide.addEventListener('pointerleave', () => {
    parallax.targetX = 0;
    parallax.targetY = 0;
  });

  document.addEventListener('visibilitychange', update);
  motion.addEventListener('change', update);

  const slideIndex = window.wsInstance
    ? window.wsInstance.slides.findIndex(item => item.el === slide) + 1
    : Array.from(document.querySelectorAll('#webslides > section.slide')).indexOf(slide) + 1;
  document.getElementById('webslides').addEventListener('ws:slide-change', event => {
    const wasVisible = visible;
    visible = event.detail.currentSlide === slideIndex;
    if (visible && !wasVisible) entrancePending = true;
    update();
  });

  if ('ResizeObserver' in window) {
    new ResizeObserver(resize).observe(slide);
  } else {
    window.addEventListener('resize', resize);
  }

  update();
}, false);
