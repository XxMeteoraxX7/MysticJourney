// Keep native media controls and links to the MP4 usable independently of the gallery.
const feature = document.querySelector('[data-run]');
const movie = feature.querySelector('video');
const watch = feature.querySelector('[data-watch]');
const stop = feature.querySelector('[data-return]');
const jumps = [...feature.querySelectorAll('[data-time]')];
const notice = feature.querySelector('[role="status"]');

document.addEventListener('play', event => {
  if (event.target.tagName !== 'VIDEO') return;
  document.querySelectorAll('video').forEach(other => {
    if (other !== event.target && !other.paused) other.pause();
  });
}, true);

function markChapter() {
  if (movie.hidden) return;
  const active = jumps.filter(link => Number(link.dataset.time) <= movie.currentTime).pop();
  for (const link of jumps) {
    if (link === active) link.setAttribute('aria-current', 'time');
    else link.removeAttribute('aria-current');
  }
}
function cover() {
  const returnFocus = document.activeElement === movie || document.activeElement === stop;
  movie.pause();
  feature.classList.remove('is-watching');
  movie.hidden = stop.hidden = true;
  for (const link of jumps) link.removeAttribute('aria-current');
  if (returnFocus) watch.focus({preventScroll:true});
}
function start(event) {
  if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (movie.error || !movie.canPlayType('video/mp4')) return;
  event.preventDefault();
  const link = event.currentTarget;
  notice.textContent = '';
  movie.hidden = stop.hidden = false;
  feature.classList.add('is-watching');
  movie.currentTime = Number(link.dataset.time || 0);
  const playing = movie.play();
  if (playing) playing.catch(err => {
    if (err.name !== 'AbortError') notice.textContent = 'Press play in the video controls or use the MP4 link below.';
  });
  if (link === watch) movie.focus({preventScroll:true});
  const bounds = movie.getBoundingClientRect();
  const nav = document.querySelector('.voyage').offsetHeight;
  if (bounds.top < nav || bounds.bottom > innerHeight) movie.scrollIntoView({block:'center'});
}
for (const link of [watch, ...jumps]) link.addEventListener('click', start);
movie.addEventListener('timeupdate', markChapter);
movie.addEventListener('ended', () => {
  watch.querySelector('span').textContent = 'Watch again';
  cover();
});
movie.addEventListener('error', () => {
  notice.textContent = 'The film couldn’t load. Try the MP4 link below.';
});
stop.addEventListener('click', cover);
feature.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !movie.hidden && !document.fullscreenElement) cover();
});
window.addEventListener('pagehide', () => movie.pause());
