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
  let ticking = false;
  const update = () => {
    const rect = track.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (innerHeight - rect.top) / (innerHeight + rect.height)));
    track.style.setProperty('--scroll-progress', progress.toFixed(3));
    ticking = false;
  };
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();
})();
