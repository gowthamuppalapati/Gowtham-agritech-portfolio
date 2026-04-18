/* ============ CURSOR.JS — Custom Cursor Follower ============ */
(function () {
  const cursorRing = document.getElementById('cursor');
  const cursorDot  = document.getElementById('cursorDot');

  let cx = 0, cy = 0; // ring (lagging)
  let dx = 0, dy = 0; // dot (instant)

  document.addEventListener('mousemove', e => {
    dx = e.clientX;
    dy = e.clientY;
  });

  function loop() {
    cx += (dx - cx) * 0.1;
    cy += (dy - cy) * 0.1;

    cursorRing.style.left = cx + 'px';
    cursorRing.style.top  = cy + 'px';
    cursorDot.style.left  = dx + 'px';
    cursorDot.style.top   = dy + 'px';

    requestAnimationFrame(loop);
  }
  loop();

  // Hover expand
  const hoverTargets = 'a, .btn, .project-card, .skill-card, .stat-card, button';
  document.querySelectorAll(hoverTargets).forEach(el => {
    el.addEventListener('mouseenter', () => cursorRing.classList.add('hovering'));
    el.addEventListener('mouseleave', () => cursorRing.classList.remove('hovering'));
  });

  // Hide cursor when leaving window
  document.addEventListener('mouseleave', () => {
    cursorRing.style.opacity = '0';
    cursorDot.style.opacity  = '0';
  });
  document.addEventListener('mouseenter', () => {
    cursorRing.style.opacity = '1';
    cursorDot.style.opacity  = '1';
  });
})();
