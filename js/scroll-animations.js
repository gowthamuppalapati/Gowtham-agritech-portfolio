/* ============ SCROLL-ANIMATIONS.JS — Reveal + Counters + Skill Bars ============ */
(function () {

  // Init all skill bars to 0 (skills section + about section)
  document.querySelectorAll('.skill-level-fill, .skill-bar-fill').forEach(fill => {
    fill.style.width = '0%';
  });

  // Counter animation
  function animateCounter(el, target) {
    let current = 0;
    const step = target / 55;
    const timer = setInterval(() => {
      current += step;
      if (current >= target) {
        current = target;
        clearInterval(timer);
      }
      el.textContent = Math.floor(current);
    }, 22);
  }

  // Skill bar animation
  function animateSkillBar(fill) {
    const w = fill.getAttribute('data-width');
    setTimeout(() => { fill.style.width = w + '%'; }, 250);
  }

  // Intersection Observer
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;

      entry.target.classList.add('visible');

      // Skill bars inside this element (skills section + about section)
      entry.target.querySelectorAll('.skill-level-fill[data-width], .skill-bar-fill[data-width]').forEach(animateSkillBar);

      // Stat counters inside this element
      entry.target.querySelectorAll('.stat-number[data-target]').forEach(el => {
        animateCounter(el, parseInt(el.getAttribute('data-target')));
      });

      // Stop observing after first trigger
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.15 });

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

})();
