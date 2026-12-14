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

  var payTimer;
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
  /* 18 to 22 Dec is 4 days */
  function stayDays() {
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
    if (!stayDays() || !countOk("adults") || !countOk("children")) return 0;
    return stayDays() * Number(p.day);
  }
  /* a value can appear in both the summary and the letter */
  function out(key, value) {
    form.querySelectorAll('[data-out="' + key + '"]').forEach(function (el) { el.textContent = value; });
  }

  /* ---------- calendar ---------- */
  function paint(hover) {
    var end = state.to || (state.from && hover && hover > state.from ? hover : null);
    var fromT = state.from ? state.from.getTime() : null;
    var toT = state.to ? state.to.getTime() : null;
    var endT = end ? end.getTime() : null;

    $("sb-days").querySelectorAll("button").forEach(function (b) {
      var t = Number(b.dataset.time);
      b.classList.toggle("in", endT !== null && fromT !== null && t > fromT && t < endT);
      b.setAttribute("aria-pressed", String(t === fromT || t === endT));
    });
  }

  function pick(date) {
    if (!state.from || state.to || date <= state.from) {
      state.from = date;
      state.to = null;
    } else {
      state.to = date;
      setBarDate("checkin", state.from);
      setBarDate("checkout", state.to);
      barPrice();
    }
    clearError();
    update();
  }

  function calendar() {
    var view = state.month;
    var diff = (view.getFullYear() - today.getFullYear()) * 12 + view.getMonth() - today.getMonth();
    $("sb-prev").disabled = diff <= 0;
    $("sb-next").disabled = diff >= 11;
    $("sb-month").textContent = view.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

    var box = $("sb-days");
    box.textContent = "";
    var blanks = (view.getDay() + 6) % 7; // week starts on Monday
    for (var i = 0; i < blanks; i++) box.appendChild(document.createElement("span"));

    var total = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    for (var d = 1; d <= total; d++) {
      (function (date) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = String(date.getDate());
        b.dataset.time = String(date.getTime());
        b.disabled = date < today;
        b.setAttribute("aria-label", longDate(date));
        b.addEventListener("click", function () { pick(date); });
        b.addEventListener("mouseenter", function () { paint(date); });
        box.appendChild(b);
      })(new Date(view.getFullYear(), view.getMonth(), d));
    }

    paint();
  }

  /* ---------- summary + letter ---------- */
  function update() {
    var p = property().dataset;
    $("sb-photo").src = p.img;
    $("sb-photo").alt = p.name;
    $("sb-side-img").src = p.img;
    form.querySelectorAll("[data-side]").forEach(function (row) {
      row.hidden = row.dataset.side !== property().value;
    });
    var total = amount();
    $("sb-amount").textContent = total ? rupees(total) : "\u2014";
    $("sb-breakdown").textContent = !state.from
      ? "Pick your check-in date."
      : !state.to
        ? "Check-in " + shortDate(state.from) + " \u00B7 now pick check-out"
        : shortDate(state.from) + " to " + shortDate(state.to) + " \u00B7 " +
          plural(stayDays(), "day", "days") + " \u00D7 " + rupees(Number(p.day));
    ["adults", "children"].forEach(function (n) {
      $("sb-" + n).textContent = count(n);
      form.querySelector('[data-guest="' + n + '"][data-by="-1"]').disabled = count(n) <= LIMITS[n][0];
      form.querySelector('[data-guest="' + n + '"][data-by="1"]').disabled = count(n) >= LIMITS[n][1];
    });

    $("sb-recap-img").src = p.img;
    $("sb-recap-name").textContent = p.name;
    $("sb-recap-dates").textContent = shortDate(state.from) + " to " + shortDate(state.to) + " \u00B7 " + guestsText();
    $("sb-recap-amount").textContent = rupees(total);

    out("property", p.name);
    out("from", state.from ? longDate(state.from) : "");
    out("to", state.to ? longDate(state.to) : "");
    out("days", plural(stayDays(), "day", "days"));
    out("guests", guestsText());
    out("amount", rupees(total));
    out("name", form.elements.name.value.trim());
    out("phone", form.elements.phone.value);
    out("email", form.elements.email.value.trim());
    form.querySelectorAll("[data-email]").forEach(function (el) { el.hidden = !form.elements.email.value.trim(); });
    out("rate", plural(stayDays(), "day", "days") + " \u00D7 " + rupees(Number(p.day)) + " per day");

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
    form.classList.toggle("is-dates", step === 1);
    steps.forEach(function (el, i) { el.hidden = i !== step; });
    dots.forEach(function (el, i) {
      el.classList.toggle("done", i < step);
      if (i === step) el.setAttribute("aria-current", "step");
      else el.removeAttribute("aria-current");
    });
    $("sb-back").hidden = step === 0;
    $("sb-go").hidden = false;
    $("sb-go").querySelector("span").textContent = step === LAST ? "Proceed to Pay" : "Next";
    /* leaving the last step cancels a pending letter and brings the summary back */
    clearTimeout(payTimer);
    $("sb-go").disabled = false;
    $("sb-summary").hidden = false;
    $("sb-letter").hidden = true;
    $("wiz-h3").textContent = "Booking summary";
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
  $("sb-days").addEventListener("mouseleave", function () { paint(); });
  $("sb-back").addEventListener("click", function () {
    /* back from the dates step closes the form and lists both properties again */
    if (state.step === 1) showAll();
    else show(state.step - 1, true);
  });

  form.addEventListener("input", function (e) {
    var t = e.target;
    if (t.name === "phone") t.value = t.value.replace(/\D/g, "").slice(0, 10);
    clearError();
    update();
  });
  form.querySelectorAll("[data-guest]").forEach(function (b) {
    b.addEventListener("click", function () {
      var n = b.dataset.guest;
      form.elements[n].value = Math.min(LIMITS[n][1], Math.max(LIMITS[n][0], count(n) + Number(b.dataset.by)));
      clearError();
      update();
    });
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
    $("sb-go").disabled = true;
    $("sb-go").querySelector("span").textContent = "Please wait\u2026";
    payTimer = setTimeout(function () {
      $("sb-summary").hidden = true;
      $("sb-letter").hidden = false;
      $("sb-letter").classList.add("sealed");
      $("wiz-h3").textContent = "Your letter";
      $("wiz-h3").focus({ preventScroll: true });
      $("sb-go").hidden = true;
      $("sb-status").textContent =
        "Your letter is sealed. Online payment is not available yet, so you have not been charged and no booking is confirmed.";
      scrollToEl(form);
    }, 3000);
  });

  /* ---------- search bar -> property photos -> Book Now -> booking form ---------- */
  var picks = $("picks"), reserve = $("reserve"), search = $("stay-search");

  function parseDate(value) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
    var d = m && new Date(+m[1], +m[2] - 1, +m[3]);
    return d && d >= today ? d : null;
  }
  function scrollToEl(el) {
    var header = document.querySelector(".site-header").offsetHeight;
    var y = el.getBoundingClientRect().top + window.pageYOffset - header - 8;
    if (window.__lenis) window.__lenis.scrollTo(y);
    else window.scrollTo({ top: y, behavior: "smooth" });
  }
  /* both properties show until one is chosen; then only that one */
  function showPick(key) {
    if (!picks.querySelector('[data-pick="' + key + '"]')) return false;
    picks.querySelectorAll("[data-pick]").forEach(function (el) {
      el.hidden = el.dataset.pick !== key;
      el.querySelector(".pick-gallery").scrollLeft = 0;
    });
    return true;
  }

  function showAll() {
    reserve.hidden = true;
    picks.querySelectorAll("[data-pick]").forEach(function (el) { el.hidden = false; });
    $("where-input").value = "";
    $("where-label").textContent = "Choose your property";
    $("where-field").classList.remove("has-value");
    scrollToEl(search);
  }

  function setBarDate(key, d) {
    var two = function (n) { return (n < 10 ? "0" : "") + n; };
    $(key).value = d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate());
    $(key + "-text").textContent = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    $(key + "-text").classList.add("filled");
  }
  /* total for the chosen dates, shown inside the search bar */
  function barPrice() {
    var from = parseDate($("checkin").value), to = parseDate($("checkout").value);
    var box = $("search-price");
    box.hidden = !(from && to && to > from);
    if (box.hidden) return;
    var days = Math.round((to - from) / 86400000);
    $("search-days").textContent = plural(days, "day", "days");
    $("search-total").textContent = rupees(days * Number(property().dataset.day));
  }
  /* main.js has stored the dates by the time these run */
  $("dp-done").addEventListener("click", function () {
    barPrice();
    if (reserve.hidden) return;
    state.from = parseDate($("checkin").value);
    state.to = parseDate($("checkout").value);
    state.month = new Date(state.from.getFullYear(), state.from.getMonth(), 1);
    calendar();
    update();
  });

  /* runs after main.js has filled in the dropdown choice */
  $("where-list").addEventListener("click", function (e) {
    var option = e.target.closest("li[data-value]");
    if (!option || !showPick(option.dataset.value)) return;
    reserve.hidden = true;
    scrollToEl(search);
  });
  search.addEventListener("submit", function (e) {
    e.preventDefault();
    var key = $("where-input").value;
    if (showPick(key)) picks.querySelector('[data-book="' + key + '"]').click();
    else {
      e.stopPropagation();
      setTimeout(function () { $("where-btn").click(); }, 0);
    }
  });

  picks.querySelectorAll("[data-book]").forEach(function (button) {
    button.addEventListener("click", function () {
      var radio = form.querySelector('input[name="property"][value="' + button.dataset.book + '"]');
      radio.checked = true;
      showPick(radio.value);
      $("where-input").value = radio.value;
      $("where-label").textContent = radio.dataset.name;
      $("where-field").classList.add("has-value");
      var from = parseDate($("checkin").value), to = parseDate($("checkout").value);
      if (from) {
        state.from = from;
        state.to = to && to > from ? to : null;
        state.month = new Date(from.getFullYear(), from.getMonth(), 1);
        calendar();
      }
      reserve.hidden = false;
      show(1, true);
    });
  });

  /* villa changed inside the form: keep the photos and search bar in step */
  form.addEventListener("change", function (e) {
    if (e.target.name !== "property") return;
    showPick(e.target.value);
    $("where-input").value = e.target.value;
    $("where-label").textContent = e.target.dataset.name;
  });

  /* arriving from the home page search bar or a property card */
  var query = new URLSearchParams(window.location.search);
  ["checkin", "checkout"].forEach(function (key) {
    var d = parseDate(query.get(key));
    if (!d) return;
    setBarDate(key, d);
  });
  barPrice();
  var wanted = query.get("name") || query.get("type");
  var wantedOption = Array.prototype.filter.call($("where-list").children, function (li) { return li.dataset.value === wanted; })[0];
  if (wantedOption) wantedOption.click();

  calendar();
  show(0, false);
})();
