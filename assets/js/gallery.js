(() => {
  const track = document.querySelector('[data-concept-track]');
  if (!track || !Array.isArray(window.ESTETIQ_CONCEPTS)) return;
  const labels = ['Standardul', 'Încrederea', 'Execuția', 'Autonomia', 'Consecvența', 'Claritatea', 'Direcția'];
  window.ESTETIQ_CONCEPTS.forEach((src, i) => {
    const figure = document.createElement('figure');
    figure.className = 'concept-card';
    figure.style.setProperty('--delay', `${i * 90}ms`);
    const img = document.createElement('img');
    img.src = src;
    img.alt = `Concept ilustrativ ESTETIQ FIT ${i + 1}, direcție vizuală, nu rezultat al unei cliente`;
    img.loading = i ? 'lazy' : 'eager';
    const caption = document.createElement('figcaption');
    const left = document.createElement('span');
    left.textContent = `0${i + 1} · ${labels[i]}`;
    const right = document.createElement('strong');
    right.textContent = 'Concept ilustrativ';
    caption.append(left, right);
    figure.append(img, caption);
    track.append(figure);
  });
  [...track.children].forEach(card => { const clone = card.cloneNode(true); clone.setAttribute('aria-hidden','true'); track.append(clone); });
  const cards = [...track.children];
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: .18 });
  cards.forEach(card => observer.observe(card));
  let offset = 0;
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = performance.now();
  const half = () => track.scrollWidth / 2;
  const draw = () => { track.style.transform = `translate3d(${offset}px,0,0)`; };
  const frame = now => {
    const dt = Math.min(50, now - last); last = now;
    if (playing) {
      offset += dt * 0.045;
      if (offset >= 0) offset -= half();
      draw();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(() => { offset = -half(); draw(); requestAnimationFrame(frame); });
  const step = dir => {
    const card = cards[0];
    const amount = card ? card.getBoundingClientRect().width + 24 : 320;
    offset += dir * amount;
    if (offset >= 0) offset -= half();
    if (offset < -half()) offset += half();
    draw();
  };
  document.querySelector('[data-gallery-prev]')?.addEventListener('click', () => step(1));
  document.querySelector('[data-gallery-next]')?.addEventListener('click', () => step(-1));
  const toggle = document.querySelector('[data-gallery-toggle]');
  const syncToggle = () => { if (toggle) { toggle.textContent = playing ? '❚❚' : '▶'; toggle.setAttribute('aria-label', playing ? 'Pauză animație' : 'Pornește animația'); } };
  toggle?.addEventListener('click', () => { playing = !playing; last = performance.now(); syncToggle(); });
  syncToggle();
})();
