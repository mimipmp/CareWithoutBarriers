(function () {
  'use strict';

  const home = document.querySelector('#public-home');
  const header = home && home.querySelector('.home-header');
  if (!header) return;

  const toggle = header.querySelector('.home-menu-toggle');
  const nav = header.querySelector('#home-nav');
  const links = Array.from(nav.querySelectorAll('a[data-scroll]'));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function setMenu(open) {
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  }

  toggle.addEventListener('click', () => setMenu(!header.classList.contains('is-open')));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('is-open')) {
      setMenu(false);
      toggle.focus();
    }
  });
  window.matchMedia('(min-width: 901px)').addEventListener('change', event => {
    if (event.matches) setMenu(false);
  });

  // Smooth in-page navigation. The app router owns location.hash, so these links never change it.
  home.addEventListener('click', event => {
    const link = event.target.closest('a[data-scroll]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const target = document.getElementById(link.dataset.scroll);
    if (!target) return;
    event.preventDefault();
    setMenu(false);
    target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
    target.querySelector('h1, h2')?.focus({ preventScroll: true });
  });

  // Mark the section nearest the top of the viewport.
  const sections = links.map(link => document.getElementById(link.dataset.scroll)).filter(Boolean);
  function markCurrent(id) {
    links.forEach(link => {
      if (link.dataset.scroll === id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  markCurrent('home-top');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting);
      if (visible.length) markCurrent(visible[visible.length - 1].target.id);
    }, { rootMargin: '-35% 0px -60% 0px' });
    sections.forEach(section => observer.observe(section));
  }
})();
