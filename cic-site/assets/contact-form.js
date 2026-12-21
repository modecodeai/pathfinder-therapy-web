(function () {
  const form = document.getElementById("pathfinderContactForm");
  const status = document.getElementById("formStatus");
  if (!form || !status) return;

  const pageSource = form.querySelector('input[name="pageSource"]');
  const button = form.querySelector('button[type="submit"]');

  function updatePageSource() {
    if (pageSource) pageSource.value = window.location.pathname || "/";
  }

  function setStatus(message, type) {
    status.textContent = message;
    status.className = `form-status ${type || ""}`.trim();
  }

  updatePageSource();

  const enquiryType = form.querySelector('select[name="enquiryType"]');
  if (enquiryType) {
    const hint = document.getElementById("partnership-hint");
    const heading = document.getElementById("contact-heading");
    const partnership = "Partnership / funding enquiry";
    function showTopic() {
      if (!hint || !heading) return;
      hint.hidden = enquiryType.value !== partnership;
      heading.textContent = hint.hidden ? "Send an enquiry" : "Ask about a partnership";
    }
    if (hint && !enquiryType.value && new URLSearchParams(location.search).get("topic") === "partnership") {
      enquiryType.value = partnership;
    }
    showTopic();
    enquiryType.addEventListener("change", showTopic);
    form.addEventListener("reset", () => queueMicrotask(showTopic));
    document.querySelectorAll('a[href="#contact-form"][data-enquiry]').forEach((link) => {
      link.addEventListener("click", () => {
        enquiryType.value = link.dataset.enquiry;
        showTopic();
      });
    });
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (form.getAttribute("aria-busy") === "true") return;
    setStatus("", "");

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const data = new FormData(form);
    const payload = Object.fromEntries(data.entries());

    if (payload.website) {
      setStatus("Thank you. Your enquiry has been received.", "success");
      form.reset();
      updatePageSource();
      return;
    }

    payload.turnstileToken = data.get("cf-turnstile-response");
    delete payload["cf-turnstile-response"];

    if (!payload.turnstileToken) {
      setStatus("Please complete the verification check before sending.", "error");
      return;
    }

    const originalButtonContent = button ? button.innerHTML : "";
    if (button) {
      button.disabled = true;
      button.textContent = "Sending…";
    }
    form.setAttribute("aria-busy", "true");

    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json().catch(function () {
        return {};
      });

      if (!response.ok || !result.ok) {
        throw new Error("The form could not be sent.");
      }

      setStatus(
        "Thank you. Your enquiry has been sent to Pathfinder. We will respond as soon as practicable.",
        "success"
      );
      form.reset();
      updatePageSource();
      if (window.turnstile) window.turnstile.reset();
    } catch {
      setStatus(
        "We couldn’t confirm your enquiry was sent. Check your connection and try again, or call 01282 964788.",
        "error"
      );
      if (window.turnstile) window.turnstile.reset();
    } finally {
      form.removeAttribute("aria-busy");
      if (button) {
        button.disabled = false;
        button.innerHTML = originalButtonContent;
      }
    }
  });
})();
