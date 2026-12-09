/* Booking form validation rules (exposed as window.TOL.validateRequest) */
(function () {
  "use strict";

  window.TOL = window.TOL || {};

  // Today's date in the visitor's local time, as YYYY-MM-DD
  function localDate() {
    var now = new Date();
    var m = String(now.getMonth() + 1).padStart(2, "0");
    var d = String(now.getDate()).padStart(2, "0");
    return now.getFullYear() + "-" + m + "-" + d;
  }

  // kind: "stay" | "dining" | "contact". Returns an error message or null.
  function validateRequest(kind, data, today) {
    if (kind === "contact") return null;

    var guests = Number(data.get("guests"));
    if (!Number.isInteger(guests) || guests < 1) return "Please enter at least one guest.";

    var date = String(data.get(kind === "stay" ? "checkIn" : "date") || "");
    if (!date || date < today) return "Please choose a date today or later.";

    if (kind === "stay") {
      var checkOut = String(data.get("checkOut") || "");
      if (!checkOut || checkOut <= date) return "Check-out must be after check-in.";
    }
    return null;
  }

  window.TOL.localDate = localDate;
  window.TOL.validateRequest = validateRequest;
})();
