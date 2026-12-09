/* Stay / Dining / Contact form handling.
   Delivery is intentionally disconnected: nothing is sent and no booking is confirmed. */
(function () {
  "use strict";

  var form = document.getElementById("postcard-form");
  if (!form) return;

  var kind = form.getAttribute("data-kind");
  var status = document.getElementById("form-status");
  var checkIn = document.getElementById("checkIn");
  var checkOut = document.getElementById("checkOut");

  function setStatus(message) {
    status.textContent = message;
    status.hidden = !message;
  }

  // Check-out cannot be earlier than check-in
  if (checkIn && checkOut) {
    checkIn.addEventListener("change", function () {
      checkOut.min = checkIn.value || "";
    });
  }

  // Any edit clears the previous message
  form.addEventListener("input", function () { setStatus(""); });
  form.addEventListener("change", function () { setStatus(""); });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var error = window.TOL.validateRequest(kind, new FormData(form), window.TOL.localDate());
    setStatus(
      error ||
        (kind === "contact"
          ? "Your enquiry has not been sent. Contact details are still being added; please return once enquiries are available."
          : "Your request has not been sent. Reservations are not open on this website yet. No booking has been confirmed.")
    );
  });
})();
