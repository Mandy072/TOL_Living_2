/* Dining: reserve a table (sitting -> guests -> day -> sign your name -> sealed letter) */
(function () {
  var root = document.getElementById('reserve');
  if (!root) return;

  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var DAYNAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  var MAX_GUESTS = 12, MONTHS_AHEAD = 6;

  var form = document.getElementById('rv-form');
  var cards = [].slice.call(root.querySelectorAll('.rv-card[data-key]'));
  var daysEl = document.getElementById('rv-days');
  var monthEl = document.getElementById('rv-month');
  var prevBtn = document.getElementById('rv-prev');
  var nextBtn = document.getElementById('rv-next');
  var guestSel = document.getElementById('rv-guests-select');
  var hint = document.getElementById('rv-hint');
  var letter = document.getElementById('rv-letter');
  var seal = letter.querySelector('.seal');
  var errorEl = document.getElementById('rv-error');
  var statusEl = document.getElementById('rv-status');
  var nameIn = form.querySelector('[name="name"]');
  var phoneIn = form.querySelector('[name="phone"]');
    var dateBtn = document.getElementById('rv-datebtn');
  var dateText = document.getElementById('rv-datetext');
  var calEl = document.getElementById('rv-cal');
  function toggleCal(open) { calEl.hidden = !open; dateBtn.setAttribute('aria-expanded', String(open)); }
  dateBtn.addEventListener('click', function () { toggleCal(calEl.hidden); });

  function day0(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function longDate(d) { return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); }

  var today = day0(new Date());
  var firstMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  var lastMonth = new Date(today.getFullYear(), today.getMonth() + MONTHS_AHEAD, 1);
  var view = new Date(firstMonth);
  var state = { key: null, label: '', time: '', days: [], date: null, guests: 2 };
  var sealed = false;

  /* ---------- calendar ---------- */
  function renderCalendar() {
    monthEl.textContent = MONTHS[view.getMonth()] + ' ' + view.getFullYear();
    prevBtn.disabled = view <= firstMonth;
    nextBtn.disabled = view >= lastMonth;
    var html = '';
    var blanks = (view.getDay() + 6) % 7;                // Monday first
    for (var b = 0; b < blanks; b++) html += '<span></span>';
    var total = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    for (var d = 1; d <= total; d++) {
      var date = new Date(view.getFullYear(), view.getMonth(), d);
      var past = date < today;
      var open = !past && state.days.indexOf(date.getDay()) !== -1;
      var cls = 'rv-day' + (past ? ' is-past' : '') + (open ? ' is-open' : '') + (+date === +today ? ' is-today' : '') +
                (state.date && +date === +state.date ? ' is-picked' : '');
      html += '<button type="button" class="' + cls + '" data-date="' + iso(date) + '"' + (open ? '' : ' disabled') + '>' + d + '</button>';
    }
    daysEl.innerHTML = html;
  }

  /* ---------- letter ---------- */
  function out(key, text) {
    var m = letter.querySelector('[data-out="' + key + '"]');
    if (m) m.textContent = text;
  }
  function renderLetter() {
    out('table', state.key ? 'a ' + state.label.toLowerCase() + ' table' : 'a table');
       out('guests', state.guests > 12 ? 'more than 12 guests' : state.guests + (state.guests === 1 ? ' guest' : ' guests'));
    out('date', state.date ? longDate(state.date) : 'a day to be chosen');
    out('time', state.key ? 'from ' + state.time : 'a time to be chosen');
    out('name', nameIn.value.trim() || 'your name');

  }

  function renderSteps() {
        guestSel.value = String(state.guests);
    if (!state.key) {
      hint.textContent = 'Choose a sitting first to see the days we serve it.';
    } else {
      var names = state.days.slice().sort(function (a, b) { return (a || 7) - (b || 7); })
        .map(function (n) { return DAYNAMES[n] + 's'; });
      hint.textContent = state.label + ' is served on ' + names.join(' and ') + '. Pick one of the highlighted days.';
    }
    dateText.textContent = state.date ? longDate(state.date) : 'Select a day';
  }

  function unseal() {
    if (!sealed) return;
    sealed = false;
    letter.classList.remove('is-sealed');
    seal.innerHTML = 'Draft<br>ready';
    statusEl.textContent = '';
  }
  function render() { unseal(); renderCalendar(); renderSteps(); renderLetter(); errorEl.hidden = true; }

  var steps = [].slice.call(root.querySelectorAll('.rv-step'));
  function goTo(i) {
    var el = steps[i];
    if (!el) return;
    setTimeout(function () {
      if (window.__lenis) window.__lenis.scrollTo(el, { offset: -110 });
      else window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset - 110, behavior: 'smooth' });
    }, 250);
  }

  /* ---------- interactions ---------- */
  cards.forEach(function (card) {
    card.addEventListener('click', function () {
      cards.forEach(function (c) { c.setAttribute('aria-checked', c === card ? 'true' : 'false'); });
      state.key = card.dataset.key;
      state.label = card.dataset.label;
      state.time = card.dataset.time;
      state.days = card.dataset.days.split(',').map(Number);
      if (state.date && state.days.indexOf(state.date.getDay()) === -1) state.date = null;
      render();
      goTo(1);   // sitting picked -> guests
    });
  });
  daysEl.addEventListener('click', function (e) {
    var b = e.target.closest('.rv-day.is-open');
    if (!b) return;
    var p = b.dataset.date.split('-');
    state.date = new Date(+p[0], +p[1] - 1, +p[2]);
    render();
    goTo(3);   // day picked -> sign your name
  });
  prevBtn.addEventListener('click', function () { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); renderCalendar(); });
  nextBtn.addEventListener('click', function () { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); renderCalendar(); });
    guestSel.addEventListener('change', function () { state.guests = Number(guestSel.value); render(); });
  [nameIn, phoneIn].forEach(function (el) {
    el.addEventListener('input', function () { unseal(); renderLetter(); });
  });
    phoneIn.addEventListener('input', function () {
    phoneIn.value = phoneIn.value.replace(/[^\d+ ]/g, '').replace(/(?!^)\+/g, '');
  });

  /* ---------- seal ---------- */
  function fail(msg) { errorEl.textContent = msg; errorEl.hidden = false; }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!state.key) return fail('Please choose a sitting first.');
    if (state.guests > 12) return fail('For groups of more than 12, please contact us.');
    if (!state.date) return fail('Please pick a day for your table.');
    if (!nameIn.value.trim()) { nameIn.focus(); return fail('Please sign your name.'); }
    if (!/^\d{10,15}$/.test(phoneIn.value.replace(/\D/g, ''))) { phoneIn.focus(); return fail('Please enter a valid phone number (10 digits).'); }

    errorEl.hidden = true;
    sealed = true;
    letter.classList.add('is-sealed');
    seal.innerHTML = 'Sealed';

    statusEl.textContent = 'Your letter is sealed.';
    
    /* phones: after sealing, glide slowly down to the letter (user can still scroll) */
    if (window.matchMedia('(max-width: 960px)').matches) {
      setTimeout(function () {
        var y = letter.getBoundingClientRect().top + window.pageYOffset - 90;
        var s = window.pageYOffset, d = y - s, t0 = null, DUR = 1600, raf;
        function stopGlide() { cancelAnimationFrame(raf); }
        window.addEventListener('wheel', stopGlide, { once: true, passive: true });
        window.addEventListener('touchstart', stopGlide, { once: true, passive: true });
        function step(t) {
          if (t0 === null) t0 = t;
          var p = Math.min((t - t0) / DUR, 1);
          var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          window.scrollTo(0, s + d * e);
          if (p < 1) raf = requestAnimationFrame(step);
        }
        raf = requestAnimationFrame(step);
      }, 450);
    }
  });

  render();
})();