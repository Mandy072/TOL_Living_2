/* Experiences page: photo viewer (lightbox) */
(function () {
  var items = [].slice.call(document.querySelectorAll('.exp-item'));
  var lb = document.getElementById('lightbox');
  if (!lb || !items.length) return;

  var photo = document.getElementById('lightbox-photo');
  var count = document.getElementById('lightbox-count');
  var cur = 0;

  function show(i) {
    cur = (i + items.length) % items.length;
    var src = items[cur].querySelector('img');
    photo.src = src.currentSrc || src.src;
    photo.alt = src.alt;
    count.textContent = (cur + 1) + ' / ' + items.length;
  }
  function open(i) { show(i); lb.hidden = false; document.body.classList.add('exp-lock'); }
  function close() { lb.hidden = true; document.body.classList.remove('exp-lock'); }

  items.forEach(function (el, i) { el.addEventListener('click', function () { open(i); }); });
  lb.querySelector('[data-close]').addEventListener('click', close);
  lb.querySelector('[data-prev]').addEventListener('click', function () { show(cur - 1); });
  lb.querySelector('[data-next]').addEventListener('click', function () { show(cur + 1); });
  lb.addEventListener('click', function (e) {
    if (e.target === lb || e.target.classList.contains('exp-lb-stage')) close();
  });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(cur - 1);
    if (e.key === 'ArrowRight') show(cur + 1);
  });

  /* swipe left/right on phones */
  var x0 = null;
  lb.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
    x0 = null;
  });
})();