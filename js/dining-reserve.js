/* Dining: four-step reservation (sitting, day and guests, details, letter).
   Nothing is sent anywhere and no table is booked. */
(function () {
  "use strict";

  var form = document.getElementById("rv-form");
  if (!form) return;

  var $ = function (id) { return document.getElementById(id); };
  var steps = form.querySelectorAll(".tb-step");
  var dots = form.querySelectorAll(".tb-progress li");
  var LAST = steps.length - 1;
  var MONTHS_AHEAD = 6, MAX_GUESTS = 12;

  var payTimer;
  var today = new Date();
  today.setHours(0, 0, 0, 0);
  var firstMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  var lastMonth = new Date(today.getFullYear(), today.getMonth() + MONTHS_AHEAD, 1);

  var state = { step: 0, month: firstMonth, date: null, guests: 2 };

  /* ---------- helpers ---------- */
  function sitting() {
    return form.querySelector('input[name="sitting"]:checked');
  }
  function fmt(d, options) {
    return d.toLocaleDateString("en-GB", options);
  }
  function longDate(d) {
    return fmt(d, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  }
  function guestsText() {
    return state.guests + (state.guests === 1 ? " guest" : " guests");
  }
  function served(date) {
    var s = sitting();
    return !!s && date >= today && s.dataset.days.split(",").map(Number).indexOf(date.getDay()) !== -1;
  }
  function put(attr, key, value) {
    /* a value can appear in more than one place (day step, summary, letter) */
    form.querySelectorAll("[" + attr + '="' + key + '"]').forEach(function (el) { el.textContent = value; });
  }

  /* ---------- calendar: only the days the sitting is served can be picked ---------- */
  function days() {
    var view = state.month;
    var box = $("rv-days");
    box.textContent = "";
    $("rv-month").textContent = fmt(view, { month: "long", year: "numeric" });
    var blanks = (view.getDay() + 6) % 7; // week starts on Monday
    for (var i = 0; i < blanks; i++) box.appendChild(document.createElement("span"));

    var total = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    for (var n = 1; n <= total; n++) {
      (function (date) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = date.getDate();
        b.disabled = !served(date);
        b.setAttribute("aria-label", longDate(date));
        b.setAttribute("aria-pressed", String(state.date !== null && +date === +state.date));
        b.addEventListener("click", function () {
          state.date = date;
          clearErrors();
          box.querySelectorAll("button").forEach(function (c) { c.setAttribute("aria-pressed", String(c === b)); });
          update();
        });
        box.appendChild(b);
      })(new Date(view.getFullYear(), view.getMonth(), n));
    }
    $("rv-prev").disabled = view <= firstMonth;
    $("rv-next").disabled = view >= lastMonth;
  }

  /* ---------- summary + letter ---------- */
  function update() {
    var s = sitting();

    var total = s ? "\u20B9" + (state.guests * Number(s.dataset.price)).toLocaleString("en-IN") : "";
    put("data-sum", "total", total);
    put("data-sum", "rate", s ? "\u20B9" + Number(s.dataset.price).toLocaleString("en-IN") + " per guest \u00D7 " + state.guests + " \u00B7 indicative" : "");
    put("data-out", "total", total);

    put("data-out", "table", s ? "a " + s.dataset.label.toLowerCase() + " table" : "a table");
    put("data-out", "guests", guestsText());
    put("data-out", "date", state.date ? longDate(state.date) : "");
    put("data-out", "time", s ? "from " + s.dataset.time : "");
    put("data-out", "name", form.elements.name.value.trim());
    put("data-out", "phone", form.elements.phone.value);
    put("data-out", "email", form.elements.email.value.trim());
    form.querySelectorAll("[data-email]").forEach(function (el) { el.hidden = !form.elements.email.value.trim(); });
    put("data-out", "sitting", s ? s.dataset.label : "");
    put("data-out", "hours", s ? s.dataset.time : "");

    form.querySelector(".tb-line").textContent =
      (s ? s.dataset.label : "") + " \u00B7 " + (state.date ? longDate(state.date) : "") + " \u00B7 " + guestsText() + " \u00B7 " + total;

    $("tb-count").textContent = state.guests;
    form.querySelector('[data-step="-1"]').disabled = state.guests <= 1;
    form.querySelector('[data-step="1"]').disabled = state.guests >= MAX_GUESTS;
  }

  /* ---------- validation: each field shows its own message ---------- */
  function fieldError(name, message) {
    $("tb-err-" + name).textContent = message;
    form.elements[name].setAttribute("aria-invalid", String(message !== ""));
    form.elements[name].setAttribute("aria-describedby", "tb-err-" + name);
  }
  function clearErrors() {
    $("rv-error").hidden = true;
    fieldError("name", "");
    fieldError("phone", "");
    fieldError("email", "");
  }
  function valid(step) {
    var message = "";
    if (step === 0 && !sitting()) message = "Choose brunch or sundowners to continue.";
    if (step === 1 && !state.date) message = "Pick a day to continue.";
    if (message) {
      $("rv-error").textContent = message;
      $("rv-error").hidden = false;
      return false;
    }
    if (step === 2) {
      var noName = form.elements.name.value.trim().length < 2;
      var noPhone = !/^\d{10,15}$/.test(form.elements.phone.value.replace(/\D/g, ""));
      var email = form.elements.email.value.trim();
      var badEmail = email !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
      if (noName) fieldError("name", "Enter your name.");
      if (noPhone) fieldError("phone", "Enter a 10-digit phone number.");
      if (badEmail) fieldError("email", "Check the email address, or leave it empty.");
      if (noName || noPhone || badEmail) {
        form.elements[noName ? "name" : noPhone ? "phone" : "email"].focus();
        return false;
      }
    }
    return true;
  }

  /* ---------- steps ---------- */
  function show(step, moveFocus) {
    state.step = step;
    steps.forEach(function (el, i) { el.hidden = i !== step; });
    dots.forEach(function (el, i) {
      el.classList.toggle("done", i < step);
      if (i === step) el.setAttribute("aria-current", "step");
      else el.removeAttribute("aria-current");
    });
    $("rv-back").hidden = step === 0;
    $("rv-go").hidden = false;
    $("rv-go").querySelector("span").textContent = step === LAST ? "Proceed to Pay" : "Next";
    /* leaving the last step cancels a pending letter and brings the summary back */
    clearTimeout(payTimer);
    $("rv-go").disabled = false;
    $("rv-summary").hidden = false;
    $("rv-letter").hidden = true;
    $("tb-h3").textContent = "Booking summary";
    $("rv-letter").classList.remove("sealed");
    $("rv-status").textContent = "";
    clearErrors();
    update();

    if (!moveFocus) return;
    steps[step].querySelector("h3").focus({ preventScroll: true });
    /* line the box up under the header so the whole step is on screen */
    var header = document.querySelector(".site-header").offsetHeight;
    var y = form.getBoundingClientRect().top + window.pageYOffset - header - 8;
    if (window.__lenis) window.__lenis.scrollTo(y);
    else window.scrollTo({ top: y, behavior: "smooth" });
  }

  /* ---------- events ---------- */
  function turn(by) {
    state.month = new Date(state.month.getFullYear(), state.month.getMonth() + by, 1);
    days();
  }
  $("rv-prev").addEventListener("click", function () { turn(-1); });
  $("rv-next").addEventListener("click", function () { turn(1); });
  $("rv-back").addEventListener("click", function () { show(state.step - 1, true); });
  form.querySelectorAll("[data-step]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.guests = Math.min(MAX_GUESTS, Math.max(1, state.guests + Number(b.dataset.step)));
      update();
    });
  });
  form.addEventListener("input", function (e) {
    var t = e.target;
    if (t.name === "phone") t.value = t.value.replace(/[^\d+ ]/g, "").replace(/(?!^)\+/g, "");
    if (t.name === "name" || t.name === "phone" || t.name === "email") fieldError(t.name, "");
    update();
  });
  form.addEventListener("change", function (e) {
    if (e.target.name !== "sitting") return;
    if (state.date && !served(state.date)) state.date = null;
    clearErrors();
    days();
    update();
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!valid(state.step)) return;
    if (state.step < LAST) {
      show(state.step + 1, true);
      return;
    }
    $("rv-go").disabled = true;
    $("rv-go").querySelector("span").textContent = "Please wait\u2026";
    payTimer = setTimeout(function () {
      $("rv-summary").hidden = true;
      $("rv-letter").hidden = false;
      $("rv-letter").classList.add("sealed");
      $("tb-h3").textContent = "Your letter";
      $("tb-h3").focus({ preventScroll: true });
      $("rv-go").hidden = true;
      $("rv-status").textContent =
        "Your letter is sealed. Online payment is not available yet, so you have not been charged and no table is booked.";
    }, 3000);
  });

  days();
  show(0, false);
})();
