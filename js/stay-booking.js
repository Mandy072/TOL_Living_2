/* Stay page: four-step request in one box (villa, dates and guests, details, letter).
   Nothing is sent anywhere and no booking is made. */
(function () {
  "use strict";

  var form = document.getElementById("stay-form");
  if (!form) return;

  var $ = function (id) { return document.getElementById(id); };
  var steps = form.querySelectorAll(".wiz-step");
  var dots = form.querySelectorAll(".wiz-progress li");
  var LAST = steps.length - 1;
  var LIMITS = { adults: [1, 8], children: [0, 6] };

  var today = new Date();
  today.setHours(0, 0, 0, 0);

  var state = {
    step: 0,
    month: new Date(today.getFullYear(), today.getMonth(), 1),
    from: null,
    to: null
  };

  /* ---------- helpers ---------- */
  function longDate(d) {
    return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
  }
  function shortDate(d) {
    return d ? d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "Select";
  }
  function plural(n, one, many) {
    return n + " " + (n === 1 ? one : many);
  }
  function rupees(n) {
    return "\u20B9" + n.toLocaleString("en-IN");
  }
  function nights() {
    return state.from && state.to ? Math.round((state.to - state.from) / 86400000) : 0;
  }
  function property() {
    return form.querySelector('input[name="property"]:checked');
  }
  function count(name) {
    return Number(form.elements[name].value);
  }
  function countOk(name) {
    var v = form.elements[name].value;
    return v !== "" && count(name) >= LIMITS[name][0] && count(name) <= LIMITS[name][1];
  }
  function guestsText() {
    var c = count("children");
    return plural(count("adults"), "adult", "adults") + (c ? " and " + plural(c, "child", "children") : "");
  }
  function amount() {
    var p = property().dataset;
    if (!nights() || !countOk("adults") || !countOk("children")) return 0;
    return nights() * Number(p.day);
  }
  function out(key, value) {
    form.querySelector('[data-out="' + key + '"]').textContent = value;
  }

  /* ---------- calendar ---------- */
  function paint(hover) {
    var end = state.to || (state.from && hover && hover > state.from ? hover : null);
    var fromT = state.from ? state.from.getTime() : null;
    var toT = state.to ? state.to.getTime() : null;
    var endT = end ? end.getTime() : null;

    $("sb-months").querySelectorAll("button").forEach(function (b) {
      var t = Number(b.dataset.time);
      b.classList.toggle("start", t === fromT);
      b.classList.toggle("end", t === endT);
      b.classList.toggle("in", endT !== null && fromT !== null && t > fromT && t < endT);
      b.setAttribute("aria-pressed", String(t === fromT || t === toT));
    });
  }

  function pick(date) {
    if (!state.from || state.to || date <= state.from) {
      state.from = date;
      state.to = null;
    } else {
      state.to = date;
    }
    clearError();
    update();
  }

  function buildMonth(offset) {
    var start = new Date(state.month.getFullYear(), state.month.getMonth() + offset, 1);
    var box = document.createElement("div");
    box.className = "cal-month";

    var title = document.createElement("h4");
    title.textContent = start.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    box.appendChild(title);

    var week = document.createElement("div");
    week.className = "cal-week";
    ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].forEach(function (d) {
      var s = document.createElement("span");
      s.textContent = d;
      week.appendChild(s);
    });
    box.appendChild(week);

    var days = document.createElement("div");
    days.className = "cal-days";
    var blanks = (start.getDay() + 6) % 7; // week starts on Monday
    for (var i = 0; i < blanks; i++) days.appendChild(document.createElement("span"));

    var total = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
    for (var d = 1; d <= total; d++) {
      (function (day) {
        var date = new Date(start.getFullYear(), start.getMonth(), day);
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = String(day);
        b.dataset.time = String(date.getTime());
        b.disabled = date < today;
        b.setAttribute("aria-label", longDate(date));
        b.addEventListener("click", function () { pick(date); });
        b.addEventListener("mouseenter", function () { paint(date); });
        days.appendChild(b);
      })(d);
    }
    box.appendChild(days);
    return box;
  }

  function calendar() {
    var diff = (state.month.getFullYear() - today.getFullYear()) * 12 + state.month.getMonth() - today.getMonth();
    $("sb-prev").disabled = diff <= 0;
    $("sb-next").disabled = diff >= 11;
    var wrap = $("sb-months");
    wrap.textContent = "";
    wrap.appendChild(buildMonth(0));
    $("sb-month").textContent = wrap.querySelector("h4").textContent;

    paint();
  }

  /* ---------- summary + letter ---------- */
  function update() {
    var p = property().dataset;
    $("sb-photo").src = p.img;
    $("sb-photo").alt = p.name;
    $("sb-from").textContent = shortDate(state.from);
    $("sb-to").textContent = shortDate(state.to);
    $("sb-nights").textContent = plural(nights(), "night", "nights");
    var total = amount();
    $("sb-amount").textContent = total ? rupees(total) : "\u2014";
    $("sb-breakdown").textContent = total
      ? plural(nights(), "day", "days") + " \u00D7 " + rupees(Number(p.day)) + " per day"
      : "Pick dates to see the amount.";

    $("sb-recap-img").src = p.img;
    $("sb-recap-name").textContent = p.name;
    $("sb-recap-dates").textContent = shortDate(state.from) + " to " + shortDate(state.to) + " \u00B7 " + guestsText();
    $("sb-recap-amount").textContent = rupees(total);

    out("property", p.name);
    out("from", state.from ? longDate(state.from) : "");
    out("to", state.to ? longDate(state.to) : "");
    out("nights", plural(nights(), "night", "nights"));
    out("guests", guestsText());
    out("amount", rupees(total));
    out("name", form.elements.name.value.trim());
    out("phone", form.elements.phone.value);
    out("email", form.elements.email.value.trim());
    form.querySelector("[data-email]").hidden = !form.elements.email.value.trim();

    paint();
  }

  /* ---------- steps ---------- */
  function problem(step) {
    if (step === 1) {
      if (!state.from) return "Please choose a check-in date.";
      if (!state.to) return "Please choose a check-out date.";
      if (!countOk("adults")) return "Adults must be between 1 and 8.";
      if (!countOk("children")) return "Children must be between 0 and 6.";
    }
    if (step === 2) {
      if (form.elements.name.value.trim().length < 2) return "Please enter your name.";
      if (!/^\d{10}$/.test(form.elements.phone.value)) return "Please enter a 10-digit phone number.";
      var email = form.elements.email.value.trim();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return "That email address does not look right.";
    }
    return "";
  }
  function clearError() {
    $("sb-error").hidden = true;
  }
  function show(step, moveFocus) {
    state.step = step;
    steps.forEach(function (el, i) { el.hidden = i !== step; });
    dots.forEach(function (el, i) {
      el.classList.toggle("done", i < step);
      if (i === step) el.setAttribute("aria-current", "step");
      else el.removeAttribute("aria-current");
    });
    $("sb-back").hidden = step === 0;
    $("sb-go").hidden = false;
    $("sb-go").querySelector("span").textContent = step === LAST ? "Confirm & Send" : "Next";
    $("sb-letter").classList.remove("sealed");
    $("sb-status").textContent = "";
    clearError();
    update();

    if (!moveFocus) return;
    steps[step].querySelector(".wiz-title").focus({ preventScroll: true });
    /* line the box up under the header so the whole step is on screen */
    var header = document.querySelector(".site-header").offsetHeight;
    var y = form.getBoundingClientRect().top + window.pageYOffset - header - 8;
    if (window.__lenis) window.__lenis.scrollTo(y);
    else window.scrollTo({ top: y, behavior: "smooth" });
  }

  /* ---------- events ---------- */
  $("sb-prev").addEventListener("click", function () {
    state.month.setMonth(state.month.getMonth() - 1);
    calendar();
  });
  $("sb-next").addEventListener("click", function () {
    state.month.setMonth(state.month.getMonth() + 1);
    calendar();
  });
  $("sb-months").addEventListener("mouseleave", function () { paint(); });
  $("sb-back").addEventListener("click", function () { show(state.step - 1, true); });

  form.addEventListener("input", function (e) {
    var t = e.target;
    if (t.name === "adults" || t.name === "children") t.value = t.value.replace(/\D/g, "");
    if (t.name === "phone") t.value = t.value.replace(/\D/g, "").slice(0, 10);
    clearError();
    update();
  });
  /* tapping a number box selects it, so typing replaces the value */
  ["adults", "children"].forEach(function (n) {
    form.elements[n].addEventListener("focus", function () { this.select(); });
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var error = problem(state.step);
    if (error) {
      $("sb-error").textContent = error;
      $("sb-error").hidden = false;
      return;
    }
    if (state.step < LAST) {
      show(state.step + 1, true);
      return;
    }
    $("sb-letter").classList.add("sealed");
    $("sb-go").hidden = true;
    $("sb-status").textContent =
      "Your letter is sealed. Online reservations are not open yet, so it has not been sent and no booking is confirmed.";
  });

  /* ---------- prefill from the home page (search bar and property cards) ---------- */
  var query = new URLSearchParams(window.location.search);
  var wanted = query.get("name") || query.get("type");
  form.querySelectorAll('input[name="property"]').forEach(function (r) {
    if (r.value === wanted) r.checked = true;
  });
  function fromQuery(key) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(query.get(key) || "");
    var d = m && new Date(+m[1], +m[2] - 1, +m[3]);
    return d && d >= today ? d : null;
  }
  var qFrom = fromQuery("checkin"), qTo = fromQuery("checkout");
  if (qFrom) {
    state.from = qFrom;
    state.month = new Date(qFrom.getFullYear(), qFrom.getMonth(), 1);
    if (qTo && qTo > qFrom) state.to = qTo;
  }

  calendar();
  show(0, false);
})();
