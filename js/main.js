/* Site-wide behaviour: mobile navigation + footer year */
(function () {
  "use strict";

  var toggle = document.getElementById("menu-toggle");
  var nav = document.getElementById("main-navigation");

  function setMenu(open) {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
  }

  // Pages with a full-bleed cover image or home hero: header is transparent over it, solid after it
  if (document.body.classList.contains("has-cover") || document.body.classList.contains("home")) {
    var cover = document.querySelector(".page-cover, .brand-hero");
    var bar = document.querySelector(".site-header");
    var syncHeader = function () {
      var limit = (cover ? cover.offsetHeight : 0) - bar.offsetHeight;
      var state = (window.scrollY || window.pageYOffset) > limit ? "solid" : "image";
      if (bar.getAttribute("data-state") !== state) bar.setAttribute("data-state", state);
    };
    window.addEventListener("scroll", syncHeader, { passive: true });
    window.addEventListener("resize", syncHeader);
    syncHeader();
  }

  /* Header: slide away on scroll down, bring it back after a small scroll up */
  var head = document.querySelector(".site-header");
  if (head) {
    var lastY = window.pageYOffset, turnY = lastY, goingDown = true;
    window.addEventListener("scroll", function () {
      var y = Math.max(0, window.pageYOffset);
      if (y === lastY) return;
      if ((y > lastY) !== goingDown) { goingDown = y > lastY; turnY = lastY; }
      lastY = y;
      var menuOpen = nav && nav.classList.contains("open");
      if (y <= head.offsetHeight || menuOpen) head.classList.remove("is-away");
      else if (Math.abs(y - turnY) > 10) head.classList.toggle("is-away", goingDown);
    }, { passive: true });
  }

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  /* Phone tab bar: slide it away while a form field is focused (on-screen keyboard) */
  var tabbar = document.querySelector(".tabbar");
  if (tabbar) {
    var isField = function (el) { return el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName); };
    document.addEventListener("focusin", function (e) { if (isField(e.target)) tabbar.classList.add("is-hidden"); });
    document.addEventListener("focusout", function (e) { if (isField(e.target)) tabbar.classList.remove("is-hidden"); });
  }
})();

/* ===== Search bar: Where dropdown + custom date picker ===== */
(function () {
  /* ---------- Where dropdown ---------- */
  var whereField = document.getElementById('where-field');
  if (whereField) {
    var btn = document.getElementById('where-btn');
    var list = document.getElementById('where-list');
    var label = document.getElementById('where-label');
    var input = document.getElementById('where-input');
    var toggle = function (open) { list.hidden = !open; btn.setAttribute('aria-expanded', open); };
    whereField.addEventListener('click', function (e) {
      var opt = e.target.closest('li[data-value]');
      if (opt) {
        input.value = opt.dataset.value;
        label.textContent = opt.querySelector('strong').textContent;
        whereField.classList.add('has-value');
        toggle(false);
        return;
      }
      toggle(list.hidden);
    });
    list.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.target.click(); });
    document.addEventListener('click', function (e) { if (!whereField.contains(e.target)) toggle(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggle(false); });
  }

  /* ---------- Date picker ---------- */
  var dp = document.getElementById('dp');
  if (!dp) return;
  var monthsEl = document.getElementById('dp-months');
  var labelEl = document.getElementById('dp-label');
  var prevBtn = document.getElementById('dp-prev');
  var nextBtn = document.getElementById('dp-next');
  var doneBtn = document.getElementById('dp-done');
  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  function day0(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function iso(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function fromIso(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function fmt(d, withDay) {
    return d.toLocaleDateString('en-GB', withDay ? { weekday: 'short', day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
  }

  var today = day0(new Date());
  var firstMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  var view = new Date(firstMonth);
  var start = null, end = null;           // working selection
  var savedStart = null, savedEnd = null; // confirmed selection

  function render() {
    var count = 1;
    monthsEl.innerHTML = '';
    for (var m = 0; m < count; m++) {
      var month = new Date(view.getFullYear(), view.getMonth() + m, 1);
      var block = document.createElement('div');
      var html = '<div class="dp-month-title">' + MONTHS[month.getMonth()] + ' ' + month.getFullYear() + '</div>' +
        '<div class="dp-week"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div>' +
        '<div class="dp-grid">';
      var blanks = (month.getDay() + 6) % 7;
      for (var b = 0; b < blanks; b++) html += '<span></span>';
      var days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
      for (var d = 1; d <= days; d++) {
        var date = new Date(month.getFullYear(), month.getMonth(), d);
        var cls = 'dp-day';
        if (+date === +today) cls += ' is-today';
        if (start && +date === +start) cls += ' is-start';
        if (end && +date === +end) cls += ' is-end';
        if (start && end) {
          cls += (+date === +start || +date === +end) ? ' has-range' : '';
          if (date > start && date < end) cls += ' in-range';
        }
        html += '<button type="button" class="' + cls + '" data-date="' + iso(date) + '"' + (date < today ? ' disabled' : '') + '>' + d + '</button>';
      }
      block.innerHTML = html + '</div>';
      monthsEl.appendChild(block);
    }
    labelEl.textContent = MONTHS[view.getMonth()] + ' ' + view.getFullYear();
    prevBtn.disabled = view <= firstMonth;
    summary();
  }

  function summary() {
    document.getElementById('dp-arrive').textContent = start ? fmt(start, true) : 'Select date';
    document.getElementById('dp-depart').textContent = end ? fmt(end, true) : 'Select date';
    var nights = document.getElementById('dp-nights');
    if (start && end) {
      var n = Math.round((end - start) / 86400000);
      nights.textContent = n + (n === 1 ? ' day' : ' days');
    } else {
      nights.textContent = start ? 'Now pick your departure' : 'Pick arrival and departure';
    }
    doneBtn.disabled = !(start && end);
  }

  function open() {
    var ci = document.getElementById('checkin').value, co = document.getElementById('checkout').value;
    savedStart = ci ? fromIso(ci) : null; savedEnd = co ? fromIso(co) : null;
    start = savedStart; end = savedEnd;
    var base = start || today;
    view = new Date(Math.max(+firstMonth, +new Date(base.getFullYear(), base.getMonth(), 1)));
    render();
    dp.hidden = false;
    document.body.classList.add('dp-lock');
  }
  function close() { dp.hidden = true; document.body.classList.remove('dp-lock'); }

  function paint(id, d) {
    var t = document.getElementById(id + '-text');
    t.textContent = d ? fmt(d) : 'Add dates';
    t.classList.toggle('filled', !!d);
    document.getElementById(id).value = d ? iso(d) : '';
  }

  document.querySelectorAll('[data-dp-open]').forEach(function (b) { b.addEventListener('click', open); });
  document.getElementById('dp-close').addEventListener('click', close);
  dp.addEventListener('click', function (e) { if (e.target === dp) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !dp.hidden) close(); });

  monthsEl.addEventListener('click', function (e) {
    var b = e.target.closest('.dp-day');
    if (!b || b.disabled) return;
    var d = fromIso(b.dataset.date);
    if (!start || end || d <= start) { start = d; end = null; } else { end = d; }
    render();
  });
  prevBtn.addEventListener('click', function () { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); render(); });
  nextBtn.addEventListener('click', function () { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); render(); });
  document.getElementById('dp-clear').addEventListener('click', function () { start = end = null; render(); });
  doneBtn.addEventListener('click', function () {
    savedStart = start; savedEnd = end;
    paint('checkin', start); paint('checkout', end);
    close();
  });
  window.addEventListener('resize', function () { if (!dp.hidden) render(); });
})();

/* ===== Stay carousels (auto-rotate every 3s) ===== */
/* ===== Stay carousels (smooth slide, auto-rotate every 3s) ===== */
(function () {
  document.querySelectorAll('[data-stay-carousel]').forEach(function (root) {
    var track = root.querySelector('.stay-track');
    var n = track.children.length;
    var dotsBox = root.querySelector('.stay-dots');
    var cur = 0, timer, anim, animating = false;
    var DURATION = 900;   // ms per slide, higher = slower and smoother

    for (var i = 0; i < n; i++) dotsBox.appendChild(document.createElement('span'));
    var dots = dotsBox.children;

    function mark() {
      for (var i = 0; i < n; i++) dots[i].classList.toggle('active', i === cur);
    }

    function slideTo(x) {
      cancelAnimationFrame(anim);
      var from = track.scrollLeft, dist = x - from, t0 = null;
      animating = true;
      track.style.scrollSnapType = 'none';
      track.style.scrollBehavior = 'auto';
      function step(t) {
        if (t0 === null) t0 = t;
        var p = Math.min((t - t0) / DURATION, 1);
        var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;   // ease in-out
        track.scrollLeft = from + dist * e;
        if (p < 1) anim = requestAnimationFrame(step);
        else { animating = false; track.style.scrollSnapType = ''; }
      }
      anim = requestAnimationFrame(step);
    }

    function go(i) {
      cur = (i + n) % n;
      slideTo(cur * track.clientWidth);
      mark();
    }

    track.addEventListener('scroll', function () {
      if (animating) return;
      var i = Math.round(track.scrollLeft / track.clientWidth);
      if (i !== cur) { cur = i; mark(); }
    });
    /* a finger on the track cancels the animation */
    track.addEventListener('touchstart', function () {
      cancelAnimationFrame(anim);
      animating = false;
      track.style.scrollSnapType = '';
    }, { passive: true });

    root.querySelector('.prev').addEventListener('click', function () { go(cur - 1); });
    root.querySelector('.next').addEventListener('click', function () { go(cur + 1); });

    function stop() { clearInterval(timer); }
    function start() {
      stop();
      timer = setInterval(function () { go(cur + 1); }, 3000);
    }
    root.addEventListener('mouseenter', stop);
    root.addEventListener('mouseleave', start);
    root.addEventListener('touchstart', stop, { passive: true });
    root.addEventListener('touchend', start, { passive: true });
    mark();
    start();
  });
})();

/* ===== Partners marquee ===== */
(function () {
  var marquee = document.querySelector('.partners-marquee');
  var track = document.querySelector('.partners-track');
  if (!marquee || !track) return;

  var speed = 50;          // pixels per second, lower = slower
  var x = 0, last = 0, paused = false;
  var w = track.children[0].offsetWidth;

  window.addEventListener('resize', function () { w = track.children[0].offsetWidth; });
  marquee.addEventListener('mouseenter', function () { paused = true; });
  marquee.addEventListener('mouseleave', function () { paused = false; });

  function tick(t) {
    if (!last) last = t;
    var dt = (t - last) / 1000;
    last = t;
    if (!paused) {
      x += speed * dt;
      if (x >= w) x -= w;
      track.style.transform = 'translateX(' + (-x) + 'px)';
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
/* ===== Phone tab bar: Home, Stay, Dining + "More" popup ===== */
(function () {
  var bar = document.querySelector('.tabbar');
  if (!bar) return;
  var tabs = [].slice.call(bar.querySelectorAll('a.tab'));
  if (tabs.length <= 4) return;              // everything fits, no need for More
  var rest = tabs.slice(3);

  var sheet = document.createElement('div');
  sheet.className = 'tab-more-sheet';
  sheet.hidden = true;
  var activeInside = false;
  rest.forEach(function (a) {
    if (a.getAttribute('aria-current')) activeInside = true;
    a.classList.remove('tab');
    a.classList.add('more-link');
    sheet.appendChild(a);
  });
  document.body.appendChild(sheet);

  var more = document.createElement('button');
  more.type = 'button';
  more.className = 'tab tab-more' + (activeInside ? ' is-active' : '');
  more.setAttribute('aria-haspopup', 'true');
  more.setAttribute('aria-expanded', 'false');
  more.innerHTML =
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/></svg><span>More</span>';
  bar.appendChild(more);

  function toggle(open) {
    sheet.hidden = !open;
    more.setAttribute('aria-expanded', open);
  }
  more.addEventListener('click', function (e) { e.stopPropagation(); toggle(sheet.hidden); });
  document.addEventListener('click', function (e) { if (!sheet.contains(e.target)) toggle(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggle(false); });
})();
/* ===== Desktop nav: More dropdown (same tab names as the phone tab bar) ===== */
(function () {
  var more = document.querySelector('.site-nav .nav-more');
  if (!more) return;
  var btn = more.querySelector('.nav-more-btn');
  var menu = more.querySelector('.nav-more-menu');
  if (!btn || !menu) return;

  function set(open) {
    menu.hidden = !open;
    more.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  btn.addEventListener('click', function (e) { e.stopPropagation(); set(menu.hidden); });
  document.addEventListener('click', function (e) { if (!more.contains(e.target)) set(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
})();
/* ---------- Smooth scrolling (Lenis, desktop wheel only) ---------- */
(function () {
  var s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/lenis@1.3.4/dist/lenis.min.js';
  s.onload = function () {
    if (!window.Lenis) return;

    var st = document.createElement('style');
    st.textContent =
      'html.lenis,html.lenis body{height:auto}' +
      '.lenis.lenis-smooth{scroll-behavior:auto!important}' +
      '.lenis.lenis-stopped{overflow:hidden}' +
      '[data-lenis-prevent]{overscroll-behavior:contain}';
    document.head.appendChild(st);

    var lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, anchors: true });
    window.__lenis = lenis;

    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);

    /* inner scrollers keep their own scrolling */
    var dp = document.getElementById('dp');
    if (dp) dp.setAttribute('data-lenis-prevent', '');

    /* pause while a lightbox / locked page is open */
    new MutationObserver(function () {
      var locked = document.body.classList.contains('exp-lock') ||
                   document.documentElement.style.overflow === 'hidden' ||
                   document.body.style.overflow === 'hidden';
      locked ? lenis.stop() : lenis.start();
    }).observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] });
  };
  document.head.appendChild(s);
})();
/* ---------- Logo blink: eye closes, colour changes, eye opens ---------- */
(function () {
  var img = document.querySelector('.header-logo');
  if (!img) return;

  var wrap = document.createElement('span');
  wrap.className = 'blink-logo';
  var tint = document.createElement('span');
  tint.className = 'blink-tint';
  img.parentNode.insertBefore(wrap, img);
  wrap.appendChild(img);
  wrap.appendChild(tint);

  var colours = ['#000', '#8a2f2f', '#2f6b4f', '#2f4f8a', '#b8862b'];   // black, red, green, blue, gold
  var i = 0;

  function blink() {
    wrap.classList.add('is-closed');                       // eye closes
    setTimeout(function () {                               // colour swaps while shut
      i = (i + 1) % colours.length;
      tint.style.backgroundColor = colours[i];
    }, 140);
    setTimeout(function () { wrap.classList.remove('is-closed'); }, 220);   // eye opens
  }

  setTimeout(blink, 1500);
  setInterval(blink, 4000);
})();
/* ===== Home Stay and Dining photos: tap / click anywhere opens the booking ===== */
(function () {
  document.querySelectorAll('.stay-half').forEach(function (card) {
    var link = card.querySelector('.stay-book');
    if (!link) return;
    card.style.cursor = 'pointer';
    card.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) return;   // arrows and the button keep their own action
      link.click();
    });
  });
})();

/* ===== Initiatives carousel: swipe, arrows, dots, auto-advance ===== */
(function () {
  var track = document.querySelector('.init-grid');
  if (!track) return;
  var cards = track.children;

  var nav = document.createElement('div');
  nav.className = 'init-nav';
  nav.innerHTML = '<button type="button" aria-label="Previous story">\u2039</button>' +
    '<div class="init-dots" aria-hidden="true"></div>' +
    '<button type="button" aria-label="Next story">\u203A</button>';
  track.after(nav);
  var btns = nav.querySelectorAll('button');
  var dots = nav.querySelector('.init-dots');

  function step() { return cards[1].offsetLeft - cards[0].offsetLeft; }
  function positions() { return Math.round((track.scrollWidth - track.clientWidth) / step()) + 1; }
  function current() { return Math.round(track.scrollLeft / step()); }

  function mark() {
    var n = positions();
    while (dots.children.length > n) dots.lastChild.remove();
    while (dots.children.length < n) dots.appendChild(document.createElement('span'));
    [].forEach.call(dots.children, function (d, i) { d.classList.toggle('active', i === current()); });
  }
  /* own easing (like the Stay photos), so it glides even when the system has animations off */
  var anim;
  function slide(x) {
    cancelAnimationFrame(anim);
    var from = track.scrollLeft, t0 = null;
    track.style.scrollSnapType = 'none';
    function frame(t) {
      if (t0 === null) t0 = t;
      var p = Math.min((t - t0) / 800, 1);
      var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      track.scrollLeft = from + (x - from) * e;
      if (p < 1) anim = requestAnimationFrame(frame);
      else track.style.scrollSnapType = '';
    }
    anim = requestAnimationFrame(frame);
  }
  /* a finger on the cards takes over */
  track.addEventListener('touchstart', function () {
    cancelAnimationFrame(anim);
    track.style.scrollSnapType = '';
  }, { passive: true });

  function go(i) {
    var n = positions();
    slide(((i + n) % n) * step());
  }

  btns[0].addEventListener('click', function () { go(current() - 1); });
  btns[1].addEventListener('click', function () { go(current() + 1); });
  track.addEventListener('scroll', mark, { passive: true });
  window.addEventListener('resize', mark);
  mark();

  var timer;
  function stop() { clearInterval(timer); }
  function start() { stop(); timer = setInterval(function () { go(current() + 1); }, 3500); }
  [track, nav].forEach(function (el) {
    el.addEventListener('mouseenter', stop);
    el.addEventListener('mouseleave', start);
    el.addEventListener('focusin', stop);
    el.addEventListener('focusout', start);
    el.addEventListener('touchstart', stop, { passive: true });
    el.addEventListener('touchend', start, { passive: true });
  });
  start();
})();
