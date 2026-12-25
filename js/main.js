document.addEventListener('DOMContentLoaded', () => {
  const isPrintMode = location.search.indexOf('print-pdf') !== -1;
  if (isPrintMode) {
    WebSlides.registerPlugin('scroll', function () {});
  }
  const ws = new WebSlides({ loop: false });
  window.wsInstance = ws;
  // A failed <source> request does not automatically retry the <img> URL.
  document.querySelectorAll('.wish-figure picture img').forEach(img => {
    img.addEventListener('error', () => {
      img.parentElement.querySelector('source[type="image/webp"]')?.remove();
    }, { once: true });
  });

  if (isPrintMode) {
    ws.el.querySelectorAll('img[loading="lazy"]').forEach(img => {
      img.loading = 'eager';
    });
    ws.slides.forEach(slide => slide.show());
  }

  document.querySelectorAll('a[data-dissolve]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      event.preventDefault();
      const slide = link.closest('.slide');
      slide.classList.add('is-leaving');
      setTimeout(() => {
        window.location.hash = link.getAttribute('href');
        slide.classList.remove('is-leaving');
      }, 200);
    });
  });
}, false);
