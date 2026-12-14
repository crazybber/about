document.addEventListener('DOMContentLoaded', () => {
  const isPrintMode = location.search.indexOf('print-pdf') !== -1;
  if (isPrintMode) {
    WebSlides.registerPlugin('scroll', function () {});
  }
  const ws = new WebSlides({ loop: false });
  window.wsInstance = ws;
  if (isPrintMode) {
    ws.slides.forEach(slide => slide.show());
  }
}, false);
