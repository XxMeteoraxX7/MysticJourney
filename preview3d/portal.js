'use strict';

const film = document.querySelector('video');
const play = document.querySelector('.play');
function startFilm() {
  // Let the native controls take over if the browser requires another tap.
  film.play().catch(() => { play.hidden = false; });
}
play.hidden = !film.paused;
play.addEventListener('click', startFilm);
film.addEventListener('play', () => { play.hidden = true; });
film.addEventListener('ended', () => { play.hidden = false; });
document.querySelector('.modern').addEventListener('click', e => {
  if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) startFilm();
});

const links = [...document.querySelectorAll('nav a')];
const stages = links.map(link => document.querySelector(link.hash));
let active = -1;
function notePosition() {
  let current = 0;
  for (let i = 1; i < stages.length; i++) {
    if (stages[i].getBoundingClientRect().top <= innerHeight * .35) current = i;
  }
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) current = links.length - 1;
  if (current === active) return;
  links.forEach(link => link.removeAttribute('aria-current'));
  links[current].setAttribute('aria-current', 'location');
  active = current;
}
addEventListener('scroll', notePosition, {passive: true});
addEventListener('resize', notePosition);
notePosition();

const viewer = document.querySelector('dialog');
const shots = [...document.querySelectorAll('.gallery a')];
const frame = viewer.querySelector('img');
let index = 0;
function showShot(newIndex) {
  resetZoom();
  index = (newIndex + shots.length) % shots.length;
  const source = shots[index];
  frame.alt = source.querySelector('img').alt;
  frame.src = source.href;
  viewer.querySelector('h2').textContent = source.querySelector('span').textContent;
}
if (typeof viewer.showModal === 'function') {
  shots.forEach((link, i) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (!film.paused) film.pause();
      showShot(i);
      viewer.showModal();
    });
  });
  viewer.querySelector('.close').addEventListener('click', () => viewer.close());
  viewer.querySelectorAll('[data-step]').forEach(control => {
    control.addEventListener('click', () => showShot(index + Number(control.dataset.step)));
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') showShot(index + 1);
    if (event.key === 'ArrowLeft') showShot(index - 1);
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
}

// Keep the full HUD legible on a narrow portrait display. Zoom around the tap.
const zoom = viewer.querySelector('.magnify');
const pan = viewer.querySelector('.pan');
function resetZoom() {
  zoom.setAttribute('aria-pressed', 'false');
  zoom.setAttribute('aria-label', 'Zoom in');
  pan.scrollTo(0, 0);
}
zoom.addEventListener('click', event => {
  if (zoom.getAttribute('aria-pressed') === 'true') return resetZoom();
  const bounds = frame.getBoundingClientRect();
  const x = event.detail ? (event.clientX - bounds.left) / bounds.width : 0.5;
  const y = event.detail ? (event.clientY - bounds.top) / bounds.height : 0.5;
  zoom.setAttribute('aria-pressed', 'true');
  zoom.setAttribute('aria-label', 'Zoom out');
  pan.scrollTo(x * frame.width - pan.clientWidth / 2, y * frame.height - pan.clientHeight / 2);
});
