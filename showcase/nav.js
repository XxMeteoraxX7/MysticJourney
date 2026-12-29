(() => {
  const menu = document.querySelector('.hamburger');
  const nav = document.getElementById('navigation');
  const set = open => {
    nav.classList.toggle('visible', open);
    menu.setAttribute('aria-expanded', String(open));
  };
  menu.addEventListener('click', () => set(!nav.classList.contains('visible')));
  document.addEventListener('click', e => {if (!menu.contains(e.target)) set(false)});
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('visible')) {set(false);menu.focus()}
  });
  document.addEventListener('focusin', e => {if (!e.target.closest('.bar')) set(false)});
})();
