/* ============ BARCODE.JS — Generative Barcode Pattern ============ */
(function () {
  const container = document.getElementById('barcodePattern');
  if (!container) return;

  const BAR_COUNT = 72;

  for (let i = 0; i < BAR_COUNT; i++) {
    const bar = document.createElement('div');
    bar.className = 'barcode-bar';

    const height  = 30 + Math.random() * 150;
    const width   = Math.random() > 0.55 ? 4 : 2;
    const opacity = 0.08 + Math.random() * 0.32;
    const gap     = Math.random() > 0.8 ? 4 : 2;

    bar.style.height        = height + 'px';
    bar.style.width         = width + 'px';
    bar.style.opacity       = opacity;
    bar.style.marginLeft    = gap + 'px';
    bar.style.transition    = `height 0.6s ease ${i * 10}ms, opacity 0.3s`;

    container.appendChild(bar);
  }

  // Animate bars on hover: randomize heights
  container.addEventListener('mouseenter', () => {
    container.querySelectorAll('.barcode-bar').forEach(bar => {
      bar.style.height = (30 + Math.random() * 150) + 'px';
    });
  });
})();
