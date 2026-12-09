/* Stay page: date-range calendar + live "letter" request.
   Nothing is sent anywhere and no booking is made; the visitor can only seal a draft
   and download it as a text file. */
(function () {
  "use strict";

  var form = document.getElementById("stay-form");
  if (!form) return;

  var $ = function (id) { return document.getElementById(id); };
  var IDLE = "Reservations are not open on this website yet. Nothing is sent or booked.";

  var today = new Date();
  today.setHours(0, 0, 0, 0);

  var state = {
    month: new Date(today.getFullYear(), today.getMonth(), 1),
    from: null,
    to: null,
    sealed: false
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
  function nights() {
    return state.from && state.to ? Math.round((state.to - state.from) / 86400000) : 0;
  }
  function guestsText() {
    var a = Number(form.elements.adults.value);
    var c = Number(form.elements.children.value);
    return plural(a, "adult", "adults") + (c ? " and " + plural(c, "child", "children") : "");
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
    unseal();
    update();
    if (state.from && state.to) togglePop(false);   // closes once both dates are chosen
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

    paint();
  }

  /* ---------- summary + letter ---------- */
  function update() {
    $("sb-from").textContent = shortDate(state.from);
    $("sb-to").textContent = shortDate(state.to);
    $("sb-nights").textContent = plural(nights(), "night", "nights");
    $("sb-hint").textContent = !state.from
      ? "Choose your check-in date"
      : !state.to
        ? "Now choose your check-out date"
        : "Your dates are set";

    out("from", state.from ? longDate(state.from) : "a day to be chosen");
    out("to", state.to ? longDate(state.to) : "a day to be chosen");
    out("nights", nights() ? plural(nights(), "night", "nights") : "a few nights");
    out("guests", guestsText());
    out("name", form.elements.name.value.trim() || "your name");

    paint();
  }

  function unseal() {
    state.sealed = false;
    $("sb-letter").classList.remove("sealed");
    $("sb-download").hidden = true;
    $("sb-error").hidden = true;
    $("sb-status").textContent = IDLE;
  }
  /* click the dates to open / close the calendar */
  var pickedEl = $("sb-picked"), pop = $("sb-pop");
  function togglePop(open) {
    pop.hidden = !open;
    pickedEl.setAttribute("aria-expanded", String(open));
  }
  pickedEl.addEventListener("click", function () { togglePop(pop.hidden); });
  pickedEl.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); togglePop(pop.hidden); }
  });
    var phoneIn = form.elements.phone;
  phoneIn.addEventListener("input", function () {
    phoneIn.value = phoneIn.value.replace(/\D/g, "").slice(0, 10);
  });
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
  $("sb-clear").addEventListener("click", function () {
    state.from = null;
    state.to = null;
    unseal();
    update();
  });
  form.addEventListener("input", function () { unseal(); update(); });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    unseal();
    var f = form.elements;
    var error = "";
    if (!state.from) error = "Please choose a check-in date.";
    else if (!state.to) error = "Please choose a check-out date.";
    else if (f.name.value.trim().length < 2) error = "Please enter your name.";
    else if (!/^\d{10}$/.test(f.phone.value)) error = "Please enter a 10-digit phone number.";
    else if (f.email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim())) error = "That email address does not look right.";

    if (error) {
      $("sb-error").textContent = error;
      $("sb-error").hidden = false;
      return;
    }

    state.sealed = true;
    $("sb-letter").classList.add("sealed");
    $("sb-download").hidden = false;
    $("sb-status").textContent =
      "Your letter is sealed as a draft. It has not been sent and no booking has been confirmed.";
          /* phones: after sealing, glide slowly down to the letter (user can still scroll) */
    if (window.matchMedia("(max-width: 700px)").matches) {
      setTimeout(function () {
        var y = $("sb-letter").getBoundingClientRect().top + window.pageYOffset - 90;
        var s = window.pageYOffset, d = y - s, t0 = null, DUR = 1600, raf;
        function stopGlide() { cancelAnimationFrame(raf); }
        window.addEventListener("wheel", stopGlide, { once: true, passive: true });
        window.addEventListener("touchstart", stopGlide, { once: true, passive: true });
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

  $("sb-download").addEventListener("click", function () {
    if (!state.sealed) return;
    var f = form.elements;
    var lines = [
      "Stay request — TOL Living",
      "",
      "Name: " + f.name.value.trim(),
      "Phone: " + f.phone.value.trim(),
      "Email: " + (f.email.value.trim() || "not given"),
      "Check-in: " + longDate(state.from),
      "Check-out: " + longDate(state.to),
      "Nights: " + nights(),
      "Guests: " + guestsText(),
      "",
      "Draft only. Not sent, not booked."
    ];
    var url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }));
    var a = document.createElement("a");
    a.href = url;
    a.download = "tol-living-stay-request.txt";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  /* + / - steppers */
  form.querySelectorAll(".sb-stepper").forEach(function (box) {
    var input = box.querySelector("input");
    var outEl = box.querySelector("output");
    var min = Number(box.dataset.min), max = Number(box.dataset.max);
    var btns = box.querySelectorAll("button");
    function sync() {
      var v = Number(input.value);
      outEl.textContent = v;
      btns[0].disabled = v <= min;
      btns[1].disabled = v >= max;
    }
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        var v = Math.min(max, Math.max(min, Number(input.value) + Number(b.dataset.step)));
        input.value = v;
        sync();
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    });
    sync();
  });

  calendar();
  unseal();
  update();
})();